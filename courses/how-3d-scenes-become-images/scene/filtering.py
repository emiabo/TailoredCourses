# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "pillow"]
# ///
"""Draw one receding tiled floor with three kinds of texture filtering.

Run with:  uv run filtering.py
"""
import os

import numpy as np
from PIL import Image

W, H, TEX = 420, 300, 256
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "figures")

# Linear-light texture: a tile grid with thin dark joints.
y, x = np.mgrid[0:TEX, 0:TEX]
joint = (x % 64 < 6) | (y % 64 < 6)
checker = ((x // 64 + y // 64) % 2).astype(float)
base = np.where(joint[..., None], (0.02, 0.018, 0.018), checker[..., None] * (0.35, 0.16, 0.12) + (0.16, 0.08, 0.06))

mips = [base]
while mips[-1].shape[0] > 1:
    m = mips[-1]
    mips.append((m[::2, ::2] + m[1::2, ::2] + m[::2, 1::2] + m[1::2, 1::2]) / 4)


def bilinear(level, u, v):
    m = mips[level]
    n = m.shape[0]
    s, t = u * n - 0.5, v * n - 0.5
    i, j = np.floor(s).astype(int), np.floor(t).astype(int)
    a, b = (s - i)[..., None], (t - j)[..., None]
    get = lambda p, q: m[q % n, p % n]
    return (get(i, j) * (1 - a) + get(i + 1, j) * a) * (1 - b) + (get(i, j + 1) * (1 - a) + get(i + 1, j + 1) * a) * b


def trilinear(u, v, lod):
    lod = np.clip(lod, 0, len(mips) - 1)
    out = np.zeros(u.shape + (3,))
    for level in range(len(mips)):
        weight = np.clip(1 - np.abs(lod - level), 0, 1)
        out += bilinear(level, u, v) * weight[..., None]
    return out


# The camera sits 1 unit above the floor and looks at the horizon near the top edge.
px, py = np.meshgrid(np.arange(W) + 0.5, np.arange(H) + 0.5)
focal, horizon = W * 0.9, 20
drop = np.maximum(py - horizon, 0.5)
depth = focal / drop
u, v = (px - W / 2) / focal * depth, depth
along_x = depth / focal * TEX             # texels covered by one pixel sideways
along_y = depth * depth / focal * TEX     # texels covered by one pixel in depth

nearest = mips[0][(v * TEX).astype(int) % TEX, (u * TEX).astype(int) % TEX]
mipped = trilinear(u, v, np.log2(np.maximum(np.maximum(along_x, along_y), 1)))

taps = 16
ratio = np.clip(along_y / np.maximum(along_x, 1), 1, taps)
lod = np.log2(np.maximum(along_y / ratio, 1))
aniso = sum(trilinear(u, v + ((k + 0.5) / taps - 0.5) * along_y / TEX, lod) for k in range(taps)) / taps

for name, image in (("filter-none", nearest), ("filter-mipmaps", mipped), ("filter-anisotropic", aniso)):
    srgb = np.where(image <= 0.0031308, image * 12.92, 1.055 * np.maximum(image, 1e-9) ** (1 / 2.4) - 0.055)
    srgb[py < horizon] = 0.12
    Image.fromarray((np.clip(srgb, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, name + ".webp"), quality=90)
