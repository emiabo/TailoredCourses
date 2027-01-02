window.COURSE = {
  "key": "Inside Minecraft Java Edition",
  "title": "Inside Minecraft Java Edition",
  "home": "../../index.html",
  "outcome": "After this course I can diagnose performance problems and crashes in modded Minecraft: Java Edition, and read a mod's code well enough to debug it.",
  "motivation": "Diagnose crashes and performance problems in modded games and understand how a 3D simulation works.",
  "depth": "working",
  "created": "2026-12-28",
  "versions": {"fabric": "Minecraft 26.3, Fabulously Optimized 15.0.0", "neoforge": "Minecraft 1.21.1"},
  "setup": "Prism Launcher on Windows 11 or macOS.",
  "edges": {
    "known": [
      {
        "text": "You’ve written small programs and can follow functions, arrays and objects. The Java examples build on familiar JavaScript patterns.",
        "modules": ["java-for-others"]
      },
      {
        "text": "You know how a subclass can override a method it inherits.",
        "modules": ["classes-interfaces", "inheritance-vs-ecs"]
      },
      {
        "text": "You’ve used a dependency manifest such as package.json and have a rough idea of what bytecode is.",
        "modules": ["jvm", "builds", "how-mods-load"]
      },
      {
        "text": "You’ve played Minecraft and know that the world can keep ticking even when the frame rate drops.",
        "modules": ["client-server-tick", "rendering", "profiling"]
      }
    ],
    "shaky": ["Garbage collection pauses"],
    "new": ["Interfaces", "References and null", "Exceptions and stack traces", "Mixin"]
  },
  "parts": ["Java foundations", "How Minecraft is built", "Modding", "Diagnosis"],
  "order": [
    "classes-interfaces",
    "java-for-others",
    "jvm",
    "stack-traces",
    "builds",
    "client-server-tick",
    "registries-blocks",
    "entities",
    "levels-chunks",
    "networking",
    "rendering",
    "data-driven",
    "how-mods-load",
    "fabric",
    "neoforge",
    "profiling",
    "crashes-conflicts",
    "sodium",
    "create"
  ],
  "modules": [
    {
      "id": "classes-interfaces",
      "num": "1",
      "part": 0,
      "row": 0,
      "file": "01-classes-interfaces.html",
      "title": "Classes, interfaces, and dynamic dispatch",
      "goal": "Read Minecraft's class hierarchies and know which method actually runs.",
      "after": []
    },
    {
      "id": "java-for-others",
      "num": "2",
      "part": 0,
      "row": 0,
      "file": "02-java-for-others.html",
      "title": "Java for people who know another language",
      "goal": "Read everyday Java: types, references, null, generics, lambdas, annotations.",
      "after": ["classes-interfaces"]
    },
    {
      "id": "jvm",
      "num": "3",
      "part": 0,
      "row": 0,
      "file": "03-jvm.html",
      "title": "The JVM",
      "goal": "Explain how Java code runs, and why garbage collection can freeze a game.",
      "after": ["java-for-others"]
    },
    {
      "id": "stack-traces",
      "num": "4",
      "part": 0,
      "row": 0,
      "file": "04-stack-traces.html",
      "title": "Reading a stack trace",
      "goal": "Find the root cause and the responsible code in a Java crash.",
      "after": ["jvm"]
    },
    {
      "id": "builds",
      "num": "5",
      "part": 0,
      "row": 0,
      "file": "05-builds.html",
      "title": "Builds and dependencies",
      "goal": "Know what Gradle does for a mod and what's inside the jar it produces.",
      "after": ["stack-traces"]
    },
    {
      "id": "client-server-tick",
      "num": "6",
      "part": 1,
      "row": 0,
      "file": "06-client-server-tick.html",
      "title": "Client, server, and the tick",
      "goal": "Tell which side and which loop a problem lives in.",
      "after": ["builds"]
    },
    {
      "id": "game-loops",
      "num": "6🔁",
      "part": 1,
      "row": 1,
      "side": true,
      "rejoins": "registries-blocks",
      "file": "side-game-loops.html",
      "title": "Game loops and fixed timesteps",
      "goal": "Compare Minecraft's loop with how other engines schedule simulation and rendering.",
      "after": ["client-server-tick"]
    },
    {
      "id": "registries-blocks",
      "num": "7",
      "part": 1,
      "row": 0,
      "file": "07-registries-blocks.html",
      "title": "Registries, blocks, items, and block states",
      "goal": "Explain how game content is defined once and stored cheaply in the world.",
      "after": ["client-server-tick"]
    },
    {
      "id": "entities",
      "num": "8",
      "part": 1,
      "row": 0,
      "file": "08-entities.html",
      "title": "Entities, players, and inventories",
      "goal": "Follow how mobs think, move, and sync, and how inventories work across sides.",
      "after": ["registries-blocks"]
    },
    {
      "id": "inheritance-vs-ecs",
      "num": "8🧬",
      "part": 1,
      "row": 1,
      "side": true,
      "rejoins": "levels-chunks",
      "file": "side-inheritance-vs-ecs.html",
      "title": "Inheritance vs. entity-component systems",
      "goal": "Compare Minecraft's class hierarchy with data-oriented engine designs.",
      "after": ["entities"]
    },
    {
      "id": "levels-chunks",
      "num": "9",
      "part": 1,
      "row": 0,
      "file": "09-levels-chunks.html",
      "title": "Levels and chunks",
      "goal": "Explain how the world is generated, loaded, ticked, and saved.",
      "after": ["entities"]
    },
    {
      "id": "networking",
      "num": "10",
      "part": 1,
      "row": 0,
      "file": "10-networking.html",
      "title": "Networking and sync",
      "goal": "Know what crosses the connection and which side is in charge of what.",
      "after": ["levels-chunks"]
    },
    {
      "id": "rendering",
      "num": "11",
      "part": 1,
      "row": 0,
      "file": "11-rendering.html",
      "title": "Rendering",
      "goal": "Trace a frame from world data to pixels and name where FPS goes.",
      "after": ["networking"]
    },
    {
      "id": "voxel-meshing",
      "num": "11🧊",
      "part": 1,
      "row": 1,
      "side": true,
      "rejoins": "data-driven",
      "file": "side-voxel-meshing.html",
      "title": "Voxel meshing and spatial partitioning",
      "goal": "See how block worlds become drawable geometry, and how engines skip what you can't see.",
      "after": ["rendering"]
    },
    {
      "id": "java-performance",
      "num": "11☕",
      "part": 1,
      "row": 2,
      "side": true,
      "rejoins": "data-driven",
      "file": "side-java-performance.html",
      "title": "Is Java why Minecraft was slow?",
      "goal": "Separate what Java costs from what engine design, old Java setups, and old hardware cost, and see why the fixes still live in mods.",
      "after": ["rendering"]
    },
    {
      "id": "shader-pack-anatomy",
      "num": "11🔬",
      "part": 1,
      "row": 3,
      "side": true,
      "file": "side-shader-pack-anatomy.html",
      "title": "Anatomy of an Iris shader pack",
      "goal": "Trace a frame through the programs and buffers of a real shader pack.",
      "after": ["rendering"],
      "sections": [
        "Where Iris steps in",
        "Just enough 3D",
        "Just enough GLSL",
        "Programs, passes and buffers",
        "Shadows from the sun’s point of view",
        "A frame through Miniature"
      ],
      "exercise": "Unpack Miniature, change one constant and reload it in game."
    },
    {
      "id": "shader-packs-compared",
      "num": "11⚖️",
      "part": 1,
      "row": 3,
      "side": true,
      "file": "side-shader-packs-compared.html",
      "title": "Three shader packs compared",
      "goal": "Recognize how larger packs are layered, and why some features depend on your graphics API.",
      "after": ["shader-pack-anatomy"],
      "sections": [
        "Mellow: a chain of effects",
        "Glimmer: physically based lighting",
        "How Complementary is organized",
        "Why macOS misses features",
        "What Vulkan changes for GLSL"
      ],
      "exercise": "Compare the three packs from one viewpoint and match each difference to a pass."
    },
    {
      "id": "write-a-shader-pack",
      "num": "11✏️",
      "part": 1,
      "row": 3,
      "side": true,
      "rejoins": "data-driven",
      "file": "side-write-a-shader-pack.html",
      "title": "Write your own shader pack",
      "goal": "Write a small GLSL pack, run it in Iris and find its errors.",
      "after": ["shader-packs-compared"],
      "sections": [
        "The smallest pack that runs",
        "Tinting the scene",
        "Fog from the depth buffer",
        "Adding a setting",
        "Reading compile errors",
        "Proving it runs"
      ],
      "exercise": "Write the pack, then add an effect of your own."
    },
    {
      "id": "data-driven",
      "num": "12",
      "part": 1,
      "row": 0,
      "file": "12-data-driven.html",
      "title": "Data-driven content",
      "goal": "Read and debug datapacks, tags, and the codecs that load them.",
      "after": ["rendering"]
    },
    {
      "id": "how-mods-load",
      "num": "13",
      "part": 2,
      "row": 0,
      "file": "13-how-mods-load.html",
      "title": "How mods get in",
      "goal": "Explain mod loading and Mixin, and decode obfuscated names in old crash reports.",
      "after": ["data-driven"]
    },
    {
      "id": "fabric",
      "num": "14a",
      "part": 2,
      "row": 0,
      "file": "14a-fabric.html",
      "title": "Fabric on 26.3",
      "goal": "Read a Fabric mod's structure and set up a dev environment.",
      "after": ["how-mods-load"]
    },
    {
      "id": "forge-history",
      "num": "13🔨",
      "part": 2,
      "row": 2,
      "side": true,
      "rejoins": "neoforge",
      "file": "side-forge-history.html",
      "title": "Forge's history and the NeoForge split",
      "goal": "Know why Forge and NeoForge look the way they do.",
      "after": ["how-mods-load"]
    },
    {
      "id": "neoforge",
      "num": "14b",
      "part": 2,
      "row": 1,
      "file": "14b-neoforge.html",
      "title": "NeoForge on 1.21.1",
      "goal": "Read a NeoForge mod's structure and set up a dev environment.",
      "after": ["how-mods-load"]
    },
    {
      "id": "profiling",
      "num": "15",
      "part": 3,
      "row": 0,
      "file": "15-profiling.html",
      "title": "Profiling performance",
      "goal": "Measure lag, read a profile, and name the usual culprits.",
      "after": ["fabric", "neoforge"]
    },
    {
      "id": "crashes-conflicts",
      "num": "16",
      "part": 3,
      "row": 0,
      "file": "16-crashes-conflicts.html",
      "title": "Crashes and mod conflicts",
      "goal": "Triage a crash to a cause and a responsible mod.",
      "after": ["profiling"]
    },
    {
      "id": "sodium",
      "num": "17a",
      "part": 3,
      "row": 0,
      "file": "17a-sodium.html",
      "title": "Design study: Sodium",
      "goal": "Read how a rendering mod replaces part of the game.",
      "after": ["crashes-conflicts"]
    },
    {
      "id": "create",
      "num": "17b",
      "part": 3,
      "row": 1,
      "file": "17b-create.html",
      "title": "Design study: Create",
      "goal": "Read how a content mod adds machines, and where their cost comes from.",
      "after": ["crashes-conflicts"]
    }
  ]
};
