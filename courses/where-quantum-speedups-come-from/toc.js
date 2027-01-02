window.COURSE = {
  "key": "Where Quantum Speedups Come From",
  "title": "Where Quantum Speedups Come From",
  "home": "../../index.html",
  "outcome": "After this course I can follow the circuits and math behind the Bell and W entangled states and behind Deutsch–Jozsa, Grover’s search and the period-finding core of Shor’s algorithm, and explain where each advantage comes from, how large it is, and why most problems get none.",
  "motivation": "Read quantum computing claims as a software engineer: know what the math is doing, and separate real speedups from marketing.",
  "depth": "working",
  "created": "2026-12-29",
  "versions": {"qiskit": "2.6.3", "python": "3.10 or later"},
  "setup": "uv and Python 3.10 or later. All circuits run on Qiskit's local simulator; no quantum hardware account is needed.",
  "conventions": [
    "Kets are written |0⟩ with U+27E9. Display math, vectors and matrices use MathML; short inline expressions use plain text and Unicode.",
    "Exact amplitudes are written 1/√2, with ≈ 0.71 given where a decimal helps.",
    "Up to module 4, multi-bit strings read left to right as bit 0, bit 1, … Module 5 introduces Qiskit's order, and from then on bitstrings put qubit 0 on the right, as Qiskit prints them. Diagrams always label qubits.",
    "Positive and negative amplitudes in figures use --pos and --neg from course.css.",
    "Code targets Qiskit 2.6: QuantumCircuit, qiskit.quantum_info.Statevector, qiskit.primitives.StatevectorSampler. Circuits are drawn with draw('text'). Every printed output comes from a real run."
  ],
  "edges": {
    "known": [
      {
        "text": "You can count in binary and know that n bits can hold 2ⁿ different values.",
        "modules": ["counting-steps", "combining-qubits"]
      },
      {
        "text": "You can see why looking up a name in a sorted list is faster than in a shuffled one, even if you couldn’t yet say how much faster.",
        "modules": ["counting-steps", "grover"]
      },
      {
        "text": "You remember high school algebra and trigonometry: squares, square roots, and sine and cosine on a circle of radius 1.",
        "modules": ["states-as-vectors", "grover", "complex-phase"]
      },
      {
        "text": "You know basic probability: the chances of all outcomes add up to 1, and independent chances multiply. Module 2 and Module 5 include a refresher.",
        "modules": ["states-as-vectors", "combining-qubits"]
      },
      {"text": "You know what AND, OR, XOR and NOT do to bits.", "modules": ["reversible-logic"]},
      {
        "text": "You can read and run short Python programs.",
        "modules": ["counting-steps", "gates-as-matrices", "one-qubit-qiskit"]
      }
    ],
    "shaky": ["Vector length (Pythagoras)", "Probability distributions and independence"],
    "new": [
      "Big O notation",
      "Vectors and matrices",
      "Tensor products",
      "Reversible logic",
      "Complex numbers",
      "Qiskit"
    ]
  },
  "parts": ["The math and the classical baseline", "Qubits and entanglement in Qiskit", "Algorithms and speedups"],
  "order": [
    "counting-steps",
    "states-as-vectors",
    "gates-as-matrices",
    "reversible-logic",
    "combining-qubits",
    "one-qubit-qiskit",
    "bell-states",
    "w-ghz-states",
    "not-parallelism",
    "deutsch-jozsa",
    "grover",
    "complex-phase",
    "period-finding",
    "where-speedups"
  ],
  "modules": [
    {
      "id": "counting-steps",
      "num": "1",
      "part": 0,
      "row": 0,
      "file": "01-counting-steps.html",
      "title": "Counting steps",
      "goal": "Compare algorithms by how their cost grows with the size of the input.",
      "after": [],
      "sections": [
        "Counting operations instead of seconds",
        "O(N), O(log N), O(√N) and O(2ⁿ)",
        "Why input size is measured in bits",
        "Counting queries to a black box"
      ],
      "widget": "Slider for N (or n bits) plotting step counts for log N, √N, N and 2ⁿ on one chart, with a log-scale toggle.",
      "exercise": "Time linear and binary search in plain Python as the list doubles, and compare the growth with the predictions."
    },
    {
      "id": "states-as-vectors",
      "num": "2",
      "part": 0,
      "row": 0,
      "file": "02-states-as-vectors.html",
      "title": "States as vectors",
      "goal": "Write a qubit’s state as a vector and read measurement probabilities from it.",
      "after": ["counting-steps"],
      "sections": [
        "Vectors as lists of numbers",
        "Length and the Pythagorean theorem",
        "Unit vectors and basis vectors",
        "Ket notation",
        "Amplitudes and probabilities",
        "Dot products"
      ],
      "widget": "Drag an arrow around the unit circle; show its two amplitudes, their squares as probability bars, and the sum of squares.",
      "notes": "Answers the 0.71 question: 1/√2 squared is 1/2. Allows negative amplitudes (arrow in lower half) and shows probabilities don't change sign. Probability refresher: distributions sum to 1."
    },
    {
      "id": "gates-as-matrices",
      "num": "3",
      "part": 0,
      "row": 0,
      "file": "03-gates-as-matrices.html",
      "title": "Gates as matrices",
      "goal": "Apply a gate to a state, and chain gates, by multiplying matrices.",
      "after": ["states-as-vectors"],
      "sections": [
        "A matrix is a function on vectors",
        "Multiplying a matrix by a vector",
        "Chaining gates and why order matters",
        "Gates that keep length: unitary matrices",
        "X and H written out"
      ],
      "exercise": "Set up a uv project with numpy; apply X and H, compose HH and HX vs XH, and check that lengths are preserved."
    },
    {
      "id": "reversible-logic",
      "num": "4",
      "part": 0,
      "row": 0,
      "file": "04-reversible-logic.html",
      "title": "Classical logic, made reversible",
      "goal": "Explain why AND can’t be a quantum gate and how quantum circuits compute functions anyway.",
      "after": ["gates-as-matrices"],
      "sections": [
        "Truth tables as matrices",
        "Why AND throws information away",
        "CNOT is a reversible XOR",
        "The Toffoli gate",
        "Writing f(x) into a spare bit",
        "Cleaning up afterwards"
      ],
      "exercise": "Write permutation matrices for NOT, CNOT and Toffoli in numpy and verify each is its own inverse; build a reversible half adder from a truth table."
    },
    {
      "id": "combining-qubits",
      "num": "5",
      "part": 0,
      "row": 0,
      "file": "05-combining-qubits.html",
      "title": "Combining qubits",
      "goal": "Build multi-qubit states with tensor products and read Qiskit’s bit order.",
      "after": ["reversible-logic"],
      "sections": [
        "Tensor products",
        "Joint probabilities and independence",
        "2ⁿ amplitudes for n qubits",
        "Gates on one qubit of many",
        "Qiskit’s right-to-left order"
      ],
      "notes": "Explain why exported code (for example from circuit puzzle games) passes qubits[::-1] to qc.unitary. From here on bitstrings use Qiskit order.",
      "exercise": "Use numpy.kron to build two- and three-qubit states and the matrix for H on one qubit of two; compare with Qiskit's Statevector once module 6 is done."
    },
    {
      "id": "one-qubit-qiskit",
      "num": "6",
      "part": 1,
      "row": 0,
      "file": "06-one-qubit-in-qiskit.html",
      "title": "One qubit in Qiskit",
      "goal": "Run circuits in Qiskit and predict their measurement statistics.",
      "after": ["combining-qubits"],
      "sections": [
        "Setting up Qiskit with uv",
        "Statevectors and sampled measurements",
        "Negative amplitudes and the Z gate",
        "Interference: H twice does nothing"
      ],
      "widget": "Step through H, Z, H on |0⟩ and watch amplitudes (colored by sign) combine and cancel, with probability bars.",
      "exercise": "Build H, HH and HZH circuits; inspect Statevector and sample 1000 shots with StatevectorSampler; explain the counts."
    },
    {
      "id": "bell-states",
      "num": "7",
      "part": 1,
      "row": 0,
      "file": "07-bell-states.html",
      "title": "Bell states",
      "goal": "Build a Bell state and explain what entanglement does and doesn’t mean.",
      "after": ["one-qubit-qiskit"],
      "sections": [
        "The Bell circuit, step by step",
        "States that don’t split into separate qubits",
        "Correlated measurements",
        "The four Bell states",
        "Why entanglement can’t send messages"
      ],
      "notes": "Walk through a puzzle-game level where the goal is |00⟩ → (|00⟩+|11⟩)/√2 with H, X and CNOT available, including why the order of H and CNOT matters and what X does if used. Show the exported Qiskit code with its explicit CNOT unitary.",
      "exercise": "Reproduce the Bell circuit and all four Bell states in Qiskit; sample and compare counts; show that measuring one qubit alone gives 50/50."
    },
    {
      "id": "w-ghz-states",
      "num": "8",
      "part": 1,
      "row": 0,
      "file": "08-w-and-ghz-states.html",
      "title": "W and GHZ states",
      "goal": "Read a W-state circuit and compare the two kinds of three-qubit entanglement.",
      "after": ["bell-states"],
      "sections": [
        "GHZ: Bell with three qubits",
        "Controlled-H and Toffoli in an exported circuit",
        "Measuring one qubit of GHZ vs W",
        "Fixing the weights with a rotation"
      ],
      "notes": "The exported puzzle circuit (h, x, controlled-H, x, then x-x-Toffoli-x-x sandwich) yields amplitudes 1/√2, 1/2, 1/2 on the three one-hot states, i.e. probabilities 1/2, 1/4, 1/4, not the textbook 1/3 each. H gates alone can only produce halves and quarters; an RY rotation by 2·arccos(1/√3) fixes it.",
      "exercise": "Run the exported W circuit and confirm the 1/2, 1/4, 1/4 split; build an equal-weight W state with ry and controlled gates; measure one qubit and inspect what remains for GHZ and W."
    },
    {
      "id": "noise-error-correction",
      "num": "8🛡️",
      "part": 1,
      "row": 1,
      "side": true,
      "rejoins": "not-parallelism",
      "file": "side-noise-and-error-correction.html",
      "title": "Noise and error correction",
      "goal": "Explain why real qubits make errors and how error correction trades many physical qubits for one reliable one.",
      "after": ["w-ghz-states"],
      "sections": [
        "Decoherence and gate errors",
        "The three-qubit bit-flip code",
        "Logical and physical qubits",
        "Why scaling up is hard"
      ],
      "exercise": "Simulate the bit-flip code in Qiskit by inserting an X error on one qubit and decoding with CNOTs and a Toffoli."
    },
    {
      "id": "not-parallelism",
      "num": "9",
      "part": 1,
      "row": 0,
      "file": "09-not-every-answer-at-once.html",
      "title": "Why “trying every answer at once” is wrong",
      "goal": "Explain the recipe every quantum algorithm follows: superpose, compute, interfere, measure.",
      "after": ["w-ghz-states"],
      "sections": ["Measurement returns one sample", "Parallelism without interference gets you nothing", "The recipe"],
      "exercise": "Compute f(x) into a spare qubit over a superposition of all inputs and sample; observe that you get one random (x, f(x)) pair per shot."
    },
    {
      "id": "deutsch-jozsa",
      "num": "10",
      "part": 2,
      "row": 0,
      "file": "10-deutsch-jozsa.html",
      "title": "Deutsch–Jozsa",
      "goal": "Follow a one-query quantum solution and judge how much it really beats classical methods.",
      "after": ["not-parallelism"],
      "sections": [
        "Oracles",
        "Phase kickback",
        "The circuit",
        "Bernstein–Vazirani",
        "What a randomized classical algorithm can do"
      ],
      "exercise": "Implement Deutsch–Jozsa for 3–4 input qubits with constant and balanced oracles; then Bernstein–Vazirani with a hidden string."
    },
    {
      "id": "grover",
      "num": "11",
      "part": 2,
      "row": 0,
      "file": "11-grover.html",
      "title": "Grover’s search",
      "goal": "Explain the √N speedup as a rotation and why it can’t be beaten.",
      "after": ["deutsch-jozsa"],
      "sections": ["A two-dimensional picture", "One iteration is a rotation", "Overshooting", "Why √N is the limit"],
      "widget": "Choose N (number of items); step Grover iterations; show the amplitude bar chart and the state as an angle in the 2D plane, with success probability.",
      "exercise": "Implement Grover on 3 qubits with a marked item; sample after 1, 2 and 3 iterations and compare with the predicted probabilities."
    },
    {
      "id": "complex-phase",
      "num": "12",
      "part": 2,
      "row": 0,
      "file": "12-complex-numbers.html",
      "title": "Complex numbers and phase",
      "goal": "Multiply complex numbers by adding their angles, and read a phase on the unit circle.",
      "after": ["grover"],
      "sections": ["i and the complex plane", "Magnitude", "e^(iθ) as a rotation", "Roots of unity"],
      "widget": "Drag a point on the unit circle to set a phase; show cos θ + i sin θ, and the powers of the point stepping around the circle."
    },
    {
      "id": "period-finding",
      "num": "13",
      "part": 2,
      "row": 0,
      "file": "13-period-finding.html",
      "title": "Period finding: the core of Shor’s algorithm",
      "goal": "Explain where Shor’s exponential speedup comes from.",
      "after": ["complex-phase"],
      "sections": [
        "Turning factoring into period finding",
        "The quantum Fourier transform as a frequency detector",
        "Interference of roots of unity",
        "Comparing with the best classical methods"
      ],
      "notes": "Stop short of a full treatment of modular exponentiation circuits and continued fractions; aim at reading the Wikipedia article on Shor's algorithm afterwards.",
      "exercise": "Write the classical half of Shor's algorithm in Python for N = 15 (brute-force the period, then use gcd); run a QFT on a periodic state in Qiskit and read the peaks."
    },
    {
      "id": "where-speedups",
      "num": "14",
      "part": 2,
      "row": 0,
      "file": "14-where-speedups-come-from.html",
      "title": "Where speedups come from",
      "goal": "Judge a claim of quantum advantage.",
      "after": ["period-finding"],
      "sections": [
        "Hidden structure: exponential speedups",
        "Unstructured search: √N",
        "No known speedup for NP-complete problems",
        "The cost of loading input and reading results",
        "A checklist for news claims"
      ]
    }
  ]
};
