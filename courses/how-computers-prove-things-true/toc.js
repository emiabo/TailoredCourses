window.COURSE = {
  "key": "How computers prove things true",
  "title": "How computers prove things true",
  "home": "../../index.html",
  "depth": "survey",
  "created": "2026-12-31",
  "outcome": "After this course I can explain how functional programming, type systems, memory safety and mathematical proofs help establish that code behaves as intended, follow a basic proof in Lean, and evaluate which language design choices make programming easier or harder for AI agents.",
  "motivation": "Judge claims about machine-checked mathematics and software written by agents.",
  "edges": {
    "known": [
      {
        "text": "You can follow JavaScript loops, arrays and objects and know what a class does in Java.",
        "modules": [
          "functions",
          "rust",
          "agents"
        ]
      },
      {
        "text": "You know a runtime can reclaim memory automatically.",
        "modules": [
          "memory"
        ]
      },
      {
        "text": "You can substitute numbers into an algebraic expression and plot points on two axes.",
        "modules": [
          "proofs",
          "lean",
          "riemann"
        ]
      }
    ],
    "shaky": [
      "Callbacks",
      "Generics",
      "References"
    ],
    "new": [
      "Pointers",
      "Pure functions",
      "Induction",
      "Formal proofs"
    ]
  },
  "parts": [
    "Programming with guarantees",
    "Proving things mathematically",
    "Programming with agents"
  ],
  "order": [
    "functions",
    "memory",
    "rust",
    "proofs",
    "lean",
    "agents"
  ],
  "modules": [
    {
      "num": "1",
      "id": "functions",
      "title": "From objects to functions",
      "goal": "Decide when a pure function makes an app easier to change.",
      "sections": [
        "Objects, methods and changing state",
        "Functions as values",
        "Map, filter and reduce",
        "Pure functions, immutability and side effects",
        "A first look at lambda calculus",
        "Where functional programming earns its keep"
      ],
      "exercise": "Step through a loop and pipeline. Rewrite a JavaScript function.",
      "part": 0,
      "row": 0,
      "file": "01-functions.html",
      "after": []
    },
    {
      "num": "2",
      "id": "memory",
      "title": "Managing memory",
      "goal": "Trace a dangling pointer and explain what garbage collection buys.",
      "sections": [
        "Where variables and objects live",
        "References, addresses and pointers",
        "Allocating and releasing memory",
        "What goes wrong in C and C++",
        "Garbage collection and its costs",
        "Why different languages make different compromises"
      ],
      "exercise": "Interactively allocate, alias, free and reuse memory.",
      "part": 0,
      "row": 0,
      "file": "02-memory.html",
      "after": [
        "functions"
      ]
    },
    {
      "num": "3",
      "id": "rust",
      "title": "How Rust prevents mistakes",
      "goal": "Predict when safe Rust will reject a change.",
      "sections": [
        "Generics and types that express alternatives",
        "Ownership and moving values",
        "Borrowing and lifetimes",
        "Representing absence and failure with Option and Result",
        "Sharing data between threads",
        "What Rust costs and what it leaves unchecked"
      ],
      "exercise": "Interactive borrowing trace and Rust Playground edits.",
      "part": 0,
      "row": 0,
      "file": "03-rust.html",
      "after": [
        "memory"
      ]
    },
    {
      "num": "S1",
      "id": "blood",
      "title": "Blood",
      "goal": "Evaluate Blood’s tradeoffs for agents.",
      "sections": [
        "Which problems Blood inherits from Rust",
        "Borrowing without explicit lifetime annotations",
        "Declaring dependencies and possible failures",
        "Refinement types and restricted values",
        "Structured concurrency and deterministic testing",
        "What the performance claims establish"
      ],
      "exercise": "Read a small example.",
      "part": 0,
      "row": 1,
      "side": true,
      "file": "side-blood.html",
      "after": [
        "rust"
      ]
    },
    {
      "num": "4",
      "id": "proofs",
      "title": "How mathematical proofs work",
      "goal": "Build a proof from definitions and apply induction to code.",
      "sections": [
        "Why a million successful tests can still be insufficient",
        "Definitions, axioms, theorems and conjectures",
        "Logic, implication and counterexamples",
        "Direct proof and proof by contradiction",
        "Mathematical induction",
        "Proving that an algorithm works"
      ],
      "exercise": "Interactive pairing and growing arrangements.",
      "part": 1,
      "row": 0,
      "file": "04-proofs.html",
      "after": [
        "rust"
      ]
    },
    {
      "num": "5",
      "id": "lean",
      "title": "Mathematics in Lean",
      "goal": "Read a proof and track what remains to show.",
      "sections": [
        "Lean as a pure functional programming language",
        "Recursion and pattern matching",
        "How propositions become types",
        "Writing a theorem in Lean",
        "Following a proof one step at a time",
        "What the kernel checks and what we still have to trust"
      ],
      "exercise": "Interactive proof states and optional online Lean edit.",
      "part": 1,
      "row": 0,
      "file": "05-lean.html",
      "after": [
        "proofs"
      ]
    },
    {
      "num": "S2",
      "id": "rattle",
      "title": "Rattle",
      "goal": "Trace a guarantee from specification to machine instructions.",
      "sections": [
        "Specifying what a program should do",
        "Connecting Rust-style systems programming to formal proofs",
        "Following a source program down to machine instructions",
        "Verifying the compiler itself",
        "Hardware, operating systems and remaining assumptions",
        "Practical prospects for software engineers and mathematicians"
      ],
      "exercise": "Identify remaining assumptions.",
      "part": 1,
      "row": 1,
      "side": true,
      "file": "side-rattle.html",
      "after": [
        "lean"
      ]
    },
    {
      "num": "6",
      "id": "agents",
      "title": "Programming languages for agents",
      "goal": "Judge language features against evidence from agent tasks.",
      "sections": [
        "How agents generate and revise programs",
        "Local reasoning and the cost of missing context",
        "Explicit types, inference and ambiguous intent",
        "Expressive power versus predictable ways to write code",
        "Standard libraries and dependency choices",
        "What current evidence says about agent performance across languages"
      ],
      "exercise": "Compare features on one task.",
      "part": 2,
      "row": 0,
      "file": "06-agents.html",
      "after": [
        "lean"
      ]
    },
    {
      "num": "S3",
      "id": "riemann",
      "title": "The Riemann hypothesis",
      "goal": "Explain the problem, the reported advance and the role of machine checking.",
      "sections": [
        "The surprisingly irregular distribution of prime numbers",
        "Complex numbers and the zeta function",
        "What the Riemann hypothesis actually claims",
        "Why previous approaches fell short",
        "How the recent proof was constructed and checked",
        "Implications for mathematics, computing and AI research"
      ],
      "exercise": "Explore prime count approximations and zeros interactively.",
      "part": 2,
      "row": 1,
      "side": true,
      "file": "side-riemann.html",
      "after": [
        "agents"
      ]
    }
  ]
};
