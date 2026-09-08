export const profile = {
  name: "Kyle Chiem",
  handle: "kyle.chiem",
  prompt: "kc@root",
  title: "Software Engineer",
  headline: "CS & Math Junior @ Penn State · Scalable Systems & Applied ML",
  location: "University Park, PA",
  summary:
    "CS & Math junior at Penn State focusing on scalable full-stack development, distributed systems, and applied machine learning. I’m passionate about tackling complex architectural challenges, designing cohesive, high-performance systems, and watching NBA basketball.",
  phone: "(267) 312-5131",
  email: "kyle.chiem@outlook.com",
  socials: {
    linkedin: "https://linkedin.com/in/kyle-chiem",
    github: "https://github.com/CruidGals",
    email: "mailto:kyle.chiem@outlook.com",
  },
  education: {
    school: "The Pennsylvania State University — Schreyer Honors College",
    degree: "B.S. Computer Science and Math, College of Engineering",
    dates: "Aug. 2024 — May 2028",
    location: "University Park, PA",
    gpa: "4.00 / 4.00",
    coursework: [
      "Data Structures & Algorithms",
      "Systems Programming",
      "Object-Oriented Programming",
      "Digital Design",
    ],
  },
} as const;

export type WorkExperience = {
  company: string;
  role: string;
  dates: string;
  location: string;
  bullets: string[];
  tags: string[];
};

export const workExperience: WorkExperience[] = [
  {
    company: "Amazon Web Services",
    role: "Incoming Software Engineer Intern — S3 Object API",
    dates: "Fall 2026",
    location: "Seattle, WA",
    tags: ["AWS", "Amazon S3", "Object APIs", "Distributed Systems"],
    bullets: [
      "Incoming intern on the Amazon S3 Object API team, working on the interfaces behind scalable object storage.",
    ],
  },
  {
    company: "Adobe",
    role: "Software Engineer Intern",
    dates: "May 2026 — Aug. 2026",
    location: "San Jose, CA",
    tags: ["React", "TypeScript", "Next.js", "AWS", "Caching"],
    bullets: [
      "Co-engineered a scalable, AI-powered learning platform using React, TypeScript, and Next.js for high-traffic user surfaces, empowering creators to accelerate artistic workflows through live CMS integration and interactive activity flows.",
      "Engineered 15+ UI primitives in a Claude Code-accelerated SDD/TDD pipeline, authoring 100+ Jest/Playwright tests.",
      "Architected a resilient TTL/LRU in-memory cache featuring write-through invalidation and strict failure isolation, utilizing progressive feature flags to significantly reduce database load across 30+ call sites with zero user disruption.",
      "Designed a cross-instance cache invalidation pipeline utilizing DynamoDB Streams, SNS, and SQS to synchronize distributed server state, enforcing strict payload size limits and implementing Dead-Letter Queue (DLQ) safeguards.",
    ],
  },
  {
    company: "HackPSU Tech Team",
    role: "Software Engineer",
    dates: "Aug. 2025 — Present",
    location: "University Park, PA",
    tags: ["NestJS", "REST", "Swagger", "RBAC"],
    bullets: [
      "Engineer a REST API-driven workspace platform to facilitate internal administrative tooling and optimize discovery workflows, scaling to reliably support a baseline of 1,000+ concurrent participants during hackathon operations.",
      "Standardized API development via Swagger and RBAC, using DTO-based validation to ensure 99% schema accuracy.",
      "Engineered a NestJS reservation API with asynchronous conflict detection, cutting workspace discovery to 10 seconds.",
    ],
  },
  {
    company: "The Pennsylvania State University",
    role: "Research Intern — Robotics & Deep Learning",
    dates: "Feb. 2025 — Sep. 2025",
    location: "University Park, PA",
    tags: ["PyTorch", "Isaac Lab", "RL", "Blender"],
    bullets: [
      "Spearheaded an end-to-end deep reinforcement learning (PyTorch) pipeline for humanoid robot locomotion, modeling the physical robot in Blender and crafting custom Isaac Lab training environments to optimize movement stability.",
      "Leveraged imitation learning, pretraining with proprietary motion capture data to reduce simulation steps by 50%.",
      "Scaled training volume across 4000+ parallel simulations to improve final model convergence and locomotion stability.",
    ],
  },
  {
    company: "LPAC — Laboratory for Perception, Action, and Cognition",
    role: "Undergraduate Research Assistant",
    dates: "Feb. 2025 — Aug. 2025",
    location: "University Park, PA",
    tags: ["PyTorch", "Transformers", "Optuna", "Motion Capture"],
    bullets: [
      "Procured over 1.3 million frames of human motion capture data using Vicon Motion Capture tools.",
      "Contributed to a PyTorch transformer that achieved state-of-the-art foot pressure prediction and a 15.95 mm mean error benchmark in video-based center-of-mass estimation.",
      "Optimized the neural network through hyperparameter tuning with Optuna, improving prediction performance by 13%.",
    ],
  },
  {
    company: "Nittany AI Alliance Student Chapter",
    role: "Machine Learning Apprentice",
    dates: "Jan. 2025 — May 2025",
    location: "University Park, PA",
    tags: ["NLP", "RAG", "PyTorch", "Computer Vision"],
    bullets: [
      "Built a natural language processing RAG chatbot using Sentence Transformers and the TinyLlama LLM for domain-specific information retrieval over financial textbooks.",
      "Trained a CNN on more than 100,000 preprocessed chest X-ray images, detecting pneumonia with 92% accuracy.",
    ],
  },
  {
    company: "Springhaven Country Club",
    role: "Trainer / Busser",
    dates: "Jun. 2024 — Aug. 2024",
    location: "Wallingford, PA",
    tags: ["Training", "Teamwork", "Operations"],
    bullets: [
      "Led individual training sessions for prospective team members after one month on the job.",
      "Coordinated with servers, runners, and bussers to keep restaurant operations running smoothly.",
    ],
  },
  {
    company: "Temple University",
    role: "Research Assistant",
    dates: "Jun. 2023 — Aug. 2023",
    location: "Philadelphia, PA",
    tags: ["PyTorch", "Graph Neural Networks", "Google Colab"],
    bullets: [
      "Developed graph neural network models under Dr. Hongchang Gao, improving node connection accuracy by 10%.",
      "Used PyTorch to build, train, and test models on real-world graph datasets in Google Colab.",
    ],
  },
];

export type Project = {
  name: string;
  dates: string;
  stack: string[];
  github?: string;
  bullets: string[];
};

export const projects: Project[] = [
  {
    name: "ML Library From Scratch",
    dates: "Jan. 2026 — Present",
    stack: ["Python", "NumPy", "ML Principles"],
    github: "https://github.com/CruidGals/ml-library-scratch",
    bullets: [
      "Engineered a modular machine learning framework from scratch using NumPy and Python, implementing core algorithms like PCA, Decision Trees, and Logistic Regression to deepen understanding of statistical learning theory.",
      "Built machine learning modules (Convolutional, MaxPool, Linear, ReLU) integrating with Adam optimizer, custom backpropagation, L2 regularization, and weight decay, achieving 98.01% accuracy on MNIST.",
      "Optimized LeNet architecture CPU training with im2col and GEMM, achieving a 5.1× computational speedup.",
    ],
  },
  {
    name: "Surviv — HooHacks Spring ’26 Winner",
    dates: "Mar. 2026 — Present",
    stack: ["Swift", "Mesh Networking", "PyTorch"],
    github: "https://github.com/CruidGals/surviv",
    bullets: [
      "Engineered a decentralized peer-to-peer mesh network with message deduplication, enabling off-grid safety alerts.",
      "Trained a lightweight CNN for low-power, on-device threat detection, achieving 80.9% accuracy and 94.6% recall.",
      "Incorporated A* pathfinding over dynamic graphs built from street data, routing users toward safe zones while avoiding threats.",
    ],
  },
  {
    name: "Rubik’s Cube Simulator",
    dates: "Oct. 2025 — Present",
    stack: ["TypeScript", "Vue.js", "Three.js", "GSAP"],
    github: "https://github.com/CruidGals/rubiks-cube-agent",
    bullets: [
      "Architected a 3D puzzle engine with Vue.js and Three.js, mapping reactive vectors directly to dynamic meshes.",
      "Implemented mutex-based locking within the GSAP pipeline to prevent race conditions from concurrent user inputs.",
      "Built a Rubik’s Cube group-theory state manager, tracking over 43 quintillion permutations with O(1) validation.",
    ],
  },
  {
    name: "Tetris AI",
    dates: "May 2025 — Oct. 2025",
    stack: ["Python", "PyTorch", "TensorBoard", "NumPy"],
    github: "https://github.com/CruidGals/tetris-dqn",
    bullets: [
      "Architected and trained a deep RL network with PyTorch to master Tetris, clearing 800+ lines per game on average.",
      "Vectorized matrix operations using NumPy, achieving over 3× speedup and reducing 100+ lines of code.",
      "Implemented prioritized experience replay using segment trees to improve sample efficiency and stabilize training.",
    ],
  },
  {
    name: "NES Emulator",
    dates: "Oct. 2024 — Nov. 2024",
    stack: ["C++20", "SFML", "6502 Assembly"],
    github: "https://github.com/CruidGals/nes_emulator",
    bullets: [
      "Built a cycle-accurate Nintendo Entertainment System emulator using C++ and SFML.",
      "Emulated the MOS 6502 CPU with more than 50 instructions, the PPU, and their corresponding memory mappings.",
      "Implemented hardware-specific registers and component wiring through in-depth circuit research.",
      "Deepened my understanding of performance-critical programs and low-level systems architecture.",
    ],
  },
  {
    name: "MacroMate — 2nd Place at HackPSU",
    dates: "Oct. 2024 — Nov. 2024",
    stack: ["Flutter", "FastAPI", "SQLAlchemy", "OpenAI API"],
    github: "https://github.com/dumrich/MacroMate",
    bullets: [
      "Developed a nutrition planning app using Flutter and the OpenAI API to generate recommendations from users’ biometrics and weight goals.",
      "Created a scalable FastAPI backend with SQLAlchemy to manage more than 75 pages of daily scraped Penn State dining data, using Pydantic DTOs for contract validation and type safety.",
      "Led a five-person team in designing and delivering the full-stack pipeline within 24 hours.",
    ],
  },
  {
    name: "SHHS Activities",
    dates: "Jan. 2024 — Jun. 2024",
    stack: ["Kotlin", "SQL", "Firebase"],
    github: "https://github.com/CruidGals/SHHSActivities",
    bullets: [
      "Engineered a full-stack Kotlin app for high school club discovery, engagement, and announcements.",
      "Integrated Firebase as a scalable backend capable of storing more than 100 clubs and 1,000 users.",
      "Programmed more than 20 SQL queries to support robust retrieval and customizable user queries.",
    ],
  },
];

export const skills = {
  languages: [
    { name: "Python", level: 92 },
    { name: "TypeScript", level: 90 },
    { name: "JavaScript", level: 88 },
    { name: "Java", level: 78 },
    { name: "C++", level: 74 },
    { name: "C", level: 70 },
    { name: "SQL", level: 80 },
    { name: "Kotlin", level: 62 },
    { name: "Flutter", level: 60 },
  ],
  technologies: [
    { name: "React / Next.js", level: 90 },
    { name: "Node.js / NestJS", level: 84 },
    { name: "FastAPI", level: 80 },
    { name: "PyTorch", level: 86 },
    { name: "AWS", level: 78 },
    { name: "PostgreSQL", level: 76 },
    { name: "Firebase", level: 68 },
    { name: "Git", level: 92 },
    { name: "SQLAlchemy", level: 72 },
  ],
  concepts: [
    "Backend System Design",
    "Reinforcement Learning",
    "Scalable Infrastructure",
    "API Integration",
    "Full-Stack Development",
    "Problem Solving",
    "Analytical Reasoning",
    "SDD / TDD",
    "Distributed Caching",
  ],
} as const;
