"""Shade a matte sphere under one point light and save shaded_sphere.png."""
import numpy as np
from PIL import Image

SIZE = 480
albedo = np.array([0.56, 0.30, 0.28])       # fraction of red, green, blue reflected
light_color = np.array([1.0, 0.72, 0.48])   # warm lamp
light_pos = np.array([-2.0, 1.5, 2.0])
intensity = 20.0

# One (x, y) per pixel, from -1.2 to 1.2, with y pointing up.
x, y = np.meshgrid(np.linspace(-1.2, 1.2, SIZE), np.linspace(1.2, -1.2, SIZE))
inside = x**2 + y**2 <= 1
z = np.sqrt(np.clip(1 - x**2 - y**2, 0, None))

# On a sphere of radius 1 at the origin, the normal equals the point itself.
point = np.stack([x, y, z], axis=-1)
normal = point

to_light = light_pos - point
distance = np.linalg.norm(to_light, axis=-1, keepdims=True)
l = to_light / distance                     # unit vector toward the light

n_dot_l = np.sum(normal * l, axis=-1, keepdims=True)
irradiance = intensity * np.maximum(0, n_dot_l) / distance**2
linear = albedo / np.pi * light_color * irradiance

linear[~inside] = 0.01                      # dark grey background


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055)


image = (srgb(linear) * 255).round().astype(np.uint8)
Image.fromarray(image).save("shaded_sphere.png")

for name, col, row in [("lit side", 160, 160), ("centre", 240, 240), ("dark side", 380, 340)]:
    print(f"{name:9}  n·l = {n_dot_l[row, col, 0]:+.2f}  distance = {distance[row, col, 0]:.2f}"
          f"  linear = {linear[row, col].round(3)}  stored = {image[row, col]}")
