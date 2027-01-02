window.COURSE = {
  "key": "How 3D Scenes Become Images",
  "title": "How 3D Scenes Become Images",
  "home": "../../index.html",
  "outcome": "After this course I can recreate part of a photograph as a physically based Blender scene, explain each step that turns it into pixels, and predict what a game’s graphics setting will cost and change on screen before I touch it.",
  "motivation": "Start using Blender by recreating a real corner of a room, and understand what the computer does well enough to reason about modern game graphics.",
  "depth": "working",
  "created": "2026-12-29",
  "versions": {"blender": "5.3", "python": "3.10 or later", "gpu": "Radeon RX 9070 (RDNA 4)"},
  "setup": "Blender 5.3 for Part 1. uv with Python for the short math programs. Part 2 has optional measurements for readers with a gaming PC.",
  "conventions": [
    "Blender's world: right-handed, Z up, meters. Vectors are columns; a transform M applied to a point p is written M p, and M2 M1 p applies M1 first.",
    "Axis colors in figures: --x red, --y green, --z blue from course.css, as in Blender's viewport.",
    "The running example is one desk: a tumbler (matte painted body, polished steel ring, satin plastic lid, straw and handle), a small wooden pallet coaster, an orange notepad and a two-color light bar on the wall. Light comes from a large cool window above the frame, a warm table lamp on the opposite side and the light bar.",
    "Display equations use MathML. Short inline math uses plain text and Unicode.",
    "Renders in figures/ come from scene/desk.py. Printed program output comes from a real run.",
    "Part 2 separates what a developer has documented from what is inferred from the image or from similar engines."
  ],
  "edges": {
    "known": [
      {
        "text": "You know the common graphics settings by name, such as shadows, ambient occlusion and anti-aliasing, and roughly which ones cost the most.",
        "modules": ["shadows-reflections-volumetrics", "aa-upscaling", "settings-menu"]
      },
      {
        "text": "You know that a game’s frame rate can be limited by either the processor or the graphics card.",
        "modules": ["gpu", "frame-time"]
      },
      {
        "text": "You can plot a point on x and y axes and turn it 90° around the origin.",
        "modules": ["transforms", "camera"]
      },
      {
        "text": "You remember sine, cosine and the Pythagorean theorem from school. Where they matter, the module works through the numbers.",
        "modules": ["transforms", "shading"]
      },
      {
        "text": "You can read and run short Python programs.",
        "modules": ["transforms", "shading", "rendering"]
      },
      {
        "text": "You can open Blender, orbit the view and find a menu. You don’t need to have finished a project in it.",
        "modules": ["planning", "modeling"]
      }
    ],
    "shaky": [
      "Frame time in milliseconds",
      "Order of transforms",
      "What polished metal reflects",
      "Stretching when a surface is flattened"
    ],
    "new": [
      "Matrices",
      "Dot products",
      "Normals",
      "Physically based materials",
      "Path tracing",
      "Baked lighting",
      "GPU layout"
    ]
  },
  "parts": ["Part 1: Building and rendering a scene", "Interlude: Inside the GPU", "Part 2: Games and their settings"],
  "order": [
    "planning",
    "transforms",
    "camera",
    "modeling",
    "uvs",
    "textures",
    "shading",
    "materials",
    "lighting",
    "rendering",
    "baked-lighting",
    "animation",
    "compositing",
    "gpu",
    "frame-time",
    "game-frame",
    "geometry-textures",
    "shadows-reflections-volumetrics",
    "ray-path-tracing",
    "aa-upscaling",
    "settings-menu"
  ],
  "modules": [
    {
      "id": "planning",
      "num": "1",
      "part": 0,
      "row": 0,
      "file": "01-planning-a-scene.html",
      "title": "Planning a scene from a photograph",
      "goal": "Break a photo into objects, materials and lights, and judge what will be quick or slow to build.",
      "after": [],
      "sections": [
        "Reading the photo",
        "What’s quick and what’s slow to make",
        "From scene to pixels",
        "Blocking out with simple shapes"
      ],
      "exercise": "Block out the desk, tumbler and coaster in Blender with primitives at real-world size."
    },
    {
      "id": "transforms",
      "num": "2",
      "part": 0,
      "row": 0,
      "file": "02-transforms.html",
      "title": "Layout: placing objects in space",
      "goal": "Predict where a chain of moves, rotations and scales puts an object.",
      "after": ["planning"],
      "sections": [
        "Points and vectors",
        "Move, rotate and scale",
        "Why order matters",
        "Matrices",
        "Parents and local space"
      ],
      "widget": "Reorder translate, rotate and scale on a 2D shape and see the result and the combined matrix.",
      "exercise": "Write 2D and 3D transforms in Python, then compare with matrix_world in Blender's Python console."
    },
    {
      "id": "camera",
      "num": "3",
      "part": 0,
      "row": 0,
      "file": "03-camera.html",
      "title": "The camera: from 3D to a flat image",
      "goal": "Project a 3D point to a pixel and match a virtual camera to a photograph.",
      "after": ["transforms"],
      "sections": [
        "Camera space",
        "Perspective is a division",
        "Focal length and field of view",
        "Matching a cropped photo",
        "What depth is kept"
      ],
      "widget": "Move the camera and change focal length; show the projection of the tumbler from the side and as an image.",
      "exercise": "Project the desk's corners in Python, then match Blender's camera to the photo."
    },
    {
      "id": "modeling",
      "num": "4",
      "part": 0,
      "row": 0,
      "file": "04-modeling.html",
      "title": "Modeling: meshes and topology",
      "goal": "Read a mesh as data and build the tumbler and coaster with clean topology.",
      "after": ["camera"],
      "sections": [
        "Vertices, edges and faces",
        "Which way a face points",
        "What makes topology good",
        "Spinning a profile into a tumbler",
        "Bevels and subdivision",
        "Where sculpting fits"
      ],
      "exercise": "Build the tumbler from a profile curve and the coaster from boxes."
    },
    {
      "id": "uvs",
      "num": "5",
      "part": 0,
      "row": 0,
      "file": "05-uv-editing.html",
      "title": "UV editing: flattening a surface",
      "goal": "Unwrap an object and predict where a texture will stretch or need a seam.",
      "after": ["modeling"],
      "sections": ["A second set of coordinates", "Unrolling the tumbler", "Seams and stretching", "Texel density"],
      "widget": "Change the taper of a cup and compare a rectangular unwrap with the true flattened cone.",
      "exercise": "Unwrap the tumbler and check it with a UV grid."
    },
    {
      "id": "textures",
      "num": "6",
      "part": 0,
      "row": 0,
      "file": "06-textures.html",
      "title": "Textures: images as surface data",
      "goal": "Choose and read the maps that describe a surface, and explain how the renderer samples them.",
      "after": ["uvs"],
      "sections": [
        "Painted, photographed or computed",
        "Color maps and data maps",
        "Normal maps",
        "Reading a texture between pixels",
        "Mipmaps and anisotropic filtering"
      ],
      "exercise": "Make the paint gradient and wood grain; break a color space on purpose and see what changes."
    },
    {
      "id": "shading",
      "num": "7",
      "part": 0,
      "row": 0,
      "file": "07-shading.html",
      "title": "Shading: how light meets a surface",
      "goal": "Calculate how bright a point on a matte surface is.",
      "after": ["textures"],
      "sections": [
        "What a shader is",
        "The dot product",
        "Diffuse light",
        "Falloff with distance",
        "A small shader in Python"
      ],
      "widget": "Drag a light around a surface; show both unit vectors, the angle and the dot product.",
      "exercise": "Shade a sphere in Python and save the image."
    },
    {
      "id": "materials",
      "num": "8",
      "part": 0,
      "row": 0,
      "file": "08-materials.html",
      "title": "Materials: physically based rendering",
      "goal": "Describe paint, steel, plastic and wood with a few physical parameters.",
      "after": ["shading"],
      "sections": [
        "Two things light can do",
        "Roughness and microfacets",
        "Reflection at a grazing angle",
        "Metal and non-metal",
        "Four materials on the desk"
      ],
      "widget": "Change roughness and view angle; show the highlight's spread and the Fresnel reflectance curve.",
      "exercise": "Build the tumbler's materials with Principled BSDF and compare with the photo."
    },
    {
      "id": "node-graphs",
      "num": "8🔗",
      "part": 0,
      "row": 1,
      "side": true,
      "rejoins": "lighting",
      "file": "side-node-graphs.html",
      "title": "Node graphs",
      "goal": "Read a node graph in Blender’s shader, geometry and compositor editors as the program it stands for, and recognize the same idea in game engines.",
      "after": ["materials"],
      "sections": [
        "A graph is a program",
        "Reading the desk’s materials",
        "Values that change from point to point",
        "Geometry Nodes",
        "The world, the compositor and node groups",
        "Nodes in other programs"
      ],
      "widget": "The matte shader from Module 7 as a node graph on a sphere. Click a node to preview its output on the sphere, and a point on the sphere to see the value on every wire.",
      "exercise": "Preview each stage of the paint and wood materials, rebuild the matte shader from nodes and match it with a Diffuse BSDF, and generate the coaster's slats with Geometry Nodes.",
      "notes": "Modules 1 (Geometry Nodes workspace), 6 (procedural textures) and 7 (node editor as a shader program) point here. Modules 5, 11 and 13 also use nodes."
    },
    {
      "id": "lighting",
      "num": "9",
      "part": 0,
      "row": 0,
      "file": "09-lighting.html",
      "title": "Lighting the desk",
      "goal": "Recreate a real lighting setup and explain what each light contributes.",
      "after": ["materials"],
      "sections": [
        "Finding the lights in the photo",
        "Size and softness",
        "Color temperature and strength",
        "Giving steel something to reflect",
        "Light that bounces"
      ],
      "exercise": "Render each light alone, then balance them."
    },
    {
      "id": "rendering",
      "num": "10",
      "part": 0,
      "row": 0,
      "file": "10-rendering.html",
      "title": "Rendering: rasterization and path tracing",
      "goal": "Explain how EEVEE and Cycles find the color of a pixel, and why they cost what they cost.",
      "after": ["lighting"],
      "sections": [
        "Two ways to ask what’s visible",
        "Rasterization and the depth buffer",
        "Shadow maps",
        "Following rays",
        "Finding hits quickly",
        "Noise, samples and denoising"
      ],
      "widget": "Estimate a pixel by random sampling; show the noise shrink with the square root of the sample count.",
      "exercise": "Render the scene in both engines at several sample counts and time them."
    },
    {
      "id": "clear-cup",
      "num": "10🥤",
      "part": 0,
      "row": 1,
      "side": true,
      "rejoins": "baked-lighting",
      "file": "side-clear-cup.html",
      "title": "The clear cup",
      "goal": "Explain why a transparent drink is much harder to render than a painted tumbler.",
      "after": ["rendering"],
      "sections": [
        "Bending light",
        "Where plastic, water and air meet",
        "Bubbles and printed details",
        "Why games fake it"
      ],
      "exercise": "Add a cup of water and compare refractive indices."
    },
    {
      "id": "lenses",
      "num": "10📷",
      "part": 0,
      "row": 2,
      "side": true,
      "rejoins": "baked-lighting",
      "file": "side-lenses.html",
      "title": "Lenses, depth of field and bokeh",
      "goal": "Predict how aperture, focus and focal length blur a scene, in Blender and in games.",
      "after": ["rendering"],
      "sections": [
        "Why a pinhole has no blur",
        "The circle of confusion",
        "The shape of bokeh",
        "How games approximate it",
        "Motion blur"
      ],
      "widget": "Change f-number, focus distance and focal length; show blur size against distance.",
      "exercise": "Match the background blur of the photo."
    },
    {
      "id": "baked-lighting",
      "num": "11",
      "part": 0,
      "row": 0,
      "file": "11-baked-lighting.html",
      "title": "Baked lighting",
      "goal": "Explain what baking stores, what it saves and what it gives up.",
      "after": ["rendering"],
      "sections": [
        "Doing the work ahead of time",
        "Lightmaps",
        "Light probes",
        "What baking can’t store",
        "Baking the desk"
      ],
      "exercise": "Bake the desk's light into a texture, then move the tumbler and see what goes wrong."
    },
    {
      "id": "animation",
      "num": "12",
      "part": 0,
      "row": 0,
      "file": "12-animation.html",
      "title": "Animation: changing a scene over time",
      "goal": "Explain how keyframes, curves and skeletons become vertex positions in every frame.",
      "after": ["baked-lighting"],
      "sections": [
        "Keyframes and curves",
        "Rotations and quaternions",
        "Skeletons",
        "Skinning",
        "What a frame of animation costs"
      ],
      "widget": "Compare linear and eased interpolation between two keyframes.",
      "exercise": "Animate the camera and swing the tumbler's handle side into view."
    },
    {
      "id": "physics",
      "num": "12🏀",
      "part": 0,
      "row": 1,
      "side": true,
      "rejoins": "compositing",
      "file": "side-physics-simulation.html",
      "title": "Physics simulation",
      "goal": "Tell simulation apart from rendering and know where to start learning it.",
      "after": ["animation"],
      "sections": ["Two different questions", "A falling ball in 2D", "Where to learn more"],
      "notes": "Short stub, to be expanded or split into its own course."
    },
    {
      "id": "compositing",
      "num": "13",
      "part": 0,
      "row": 0,
      "file": "13-compositing.html",
      "title": "Compositing and the finished image",
      "goal": "Turn a render’s raw light values into a finished picture and compare it with the photo.",
      "after": ["animation"],
      "sections": [
        "Light values and display values",
        "Exposure and tone mapping",
        "SDR and HDR output",
        "Comparing with the photo",
        "What to make next"
      ],
      "exercise": "Finish the desk render and list the three biggest differences from the photo."
    },
    {
      "id": "gpu",
      "num": "14",
      "part": 1,
      "row": 0,
      "file": "14-inside-a-gpu.html",
      "title": "Inside a GPU: the Radeon RX 9070",
      "goal": "Explain why a graphics card suits rendering, using the layout of a real one.",
      "after": ["compositing"],
      "sections": [
        "Thousands of similar jobs",
        "Compute units and wavefronts",
        "Hardware built for one job",
        "Ray accelerators",
        "Caches, VRAM and bandwidth",
        "A frame’s path through the card"
      ],
      "widget": "Step a branching shader across a 32-lane wavefront and see idle lanes."
    },
    {
      "id": "frame-time",
      "num": "15",
      "part": 2,
      "row": 0,
      "file": "15-frame-time.html",
      "title": "Frame time and bottlenecks",
      "goal": "Work out in milliseconds what limits a game and what a setting could save.",
      "after": ["gpu"],
      "sections": [
        "Milliseconds, then frames per second",
        "Processor and graphics card in parallel",
        "Why 25% CPU use can still be the limit",
        "VSync, refresh rate and adaptive sync",
        "Averages and stutter"
      ],
      "widget": "Set CPU and GPU frame time and a display cap; show the resulting FPS and which one limits it.",
      "exercise": "Convert before-and-after FPS to milliseconds and predict the effect in another game."
    },
    {
      "id": "game-frame",
      "num": "16",
      "part": 2,
      "row": 0,
      "file": "16-a-game-frame.html",
      "title": "A game frame, pass by pass",
      "goal": "Name the passes that build a frame in a modern game and what each one stores.",
      "after": ["frame-time"],
      "sections": [
        "What the engine draws first",
        "Skipping what you can’t see",
        "Deferred rendering",
        "Lighting and transparent objects",
        "Post-processing and the interface",
        "Unreal, REDengine and Northlight"
      ],
      "notes": "Walk through Cyberpunk 2077 using published frame analyses. Mark documented vs inferred."
    },
    {
      "id": "geometry-textures",
      "num": "17",
      "part": 2,
      "row": 0,
      "file": "17-geometry-and-textures.html",
      "title": "Geometry and texture settings",
      "goal": "Predict what model, distance and texture settings change, and when VRAM runs out.",
      "after": ["game-frame"],
      "sections": [
        "Level of detail",
        "Nanite and mesh shaders",
        "Texture streaming",
        "Anisotropic filtering",
        "When VRAM runs out"
      ]
    },
    {
      "id": "shadows-reflections-volumetrics",
      "num": "18",
      "part": 2,
      "row": 0,
      "file": "18-shadows-reflections-volumetrics.html",
      "title": "Shadows, reflections and volumetrics",
      "goal": "Recognize each effect’s artifacts and predict what lowering it saves.",
      "after": ["geometry-textures"],
      "sections": [
        "Shadow resolution and distance",
        "Ambient occlusion",
        "Screen-space reflections",
        "Fog, clouds and light shafts",
        "Hair and particles"
      ]
    },
    {
      "id": "ray-path-tracing",
      "num": "19",
      "part": 2,
      "row": 0,
      "file": "19-ray-and-path-tracing.html",
      "title": "Ray and path tracing in games",
      "goal": "Explain how a game path traces in real time and where the cost goes.",
      "after": ["shadows-reflections-volumetrics"],
      "sections": [
        "One effect at a time",
        "Everything at once",
        "A few rays per pixel",
        "Reusing samples",
        "Denoising",
        "Why some games now require it"
      ]
    },
    {
      "id": "aa-upscaling",
      "num": "20",
      "part": 2,
      "row": 0,
      "file": "20-anti-aliasing-and-upscaling.html",
      "title": "Anti-aliasing, upscaling and frame generation",
      "goal": "Choose an anti-aliasing and upscaling mode from what it does to detail, motion and latency.",
      "after": ["ray-path-tracing"],
      "sections": [
        "Jagged edges and shimmer",
        "Methods that work on one frame",
        "Methods that use past frames",
        "Upscaling",
        "Frame generation and latency"
      ],
      "widget": "Move a thin line across a pixel grid with 1, 4 and accumulated samples per pixel."
    },
    {
      "id": "settings-menu",
      "num": "21",
      "part": 2,
      "row": 0,
      "file": "21-reading-a-settings-menu.html",
      "title": "Reading a settings menu",
      "goal": "Predict the cost and visual change of each option, then check the prediction.",
      "after": ["aa-upscaling"],
      "sections": [
        "Cyberpunk’s menu, option by option",
        "Three questions to ask about any setting",
        "A cutting order for 4K",
        "Checking a prediction"
      ],
      "exercise": "Predict three settings' cost in milliseconds, then measure them."
    }
  ]
};
