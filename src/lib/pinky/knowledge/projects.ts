export interface VerifiedProjectKnowledge {
  id: string;
  name: string;
  tagline: string;
  status: 'implemented' | 'partial-with-planned';
  problemStatement: string;
  stack: string[];
  implementedFeatures: string[];
  plannedFeatures?: string[];
  bhavyaContribution: string;
  githubUrl?: string;
  liveUrl?: string;
}

export const PINKY_PROJECTS_KNOWLEDGE: VerifiedProjectKnowledge[] = [
  {
    id: 'devdebug-ai',
    name: 'DevDebug AI',
    tagline: 'AI-Powered Career & Portfolio Optimization Platform',
    status: 'implemented',
    problemStatement:
      'Developers often get generic or inconsistent feedback on their resumes and portfolios; DevDebug AI scores ATS readiness deterministically and pairs it with targeted LLM diagnostics.',
    stack: ['Next.js (App Router)', 'TypeScript', 'Tailwind CSS', 'Context API', 'Gemini AI API', 'Vercel', 'pdf-parse', 'jsPDF'],
    implementedFeatures: [
      'Resume and portfolio link analysis producing an ATS-style compatibility score and section-by-section feedback.',
      'Hybrid ATS + Gemini AI scoring engine combining deterministic keyword and formatting rules with qualitative Gemini suggestions.',
      'Developer dashboard tracking score history over repeated scans.',
      'Responsive Next.js frontend with reusable components and Context API cross-page state, deployed on Vercel with Postman-tested endpoints.',
    ],
    bhavyaContribution:
      'Solo-architected and built end-to-end: UI, Next.js architecture, hybrid ATS + Gemini scoring flow, manual validation against resume samples, and Vercel deployment.',
    githubUrl: 'https://github.com/PseudoBhavya/dev-debug-ai',
    liveUrl: 'https://dev-debug-ai.vercel.app/',
  },
  {
    id: 'gravitas-ai',
    name: 'GravitasAI',
    tagline: 'Multi-Agent AI Productivity Platform',
    status: 'implemented',
    problemStatement:
      'Overwhelmed users struggle to triage incoming emails, assess workload, and prioritize tasks manually; GravitasAI coordinates specialized AI agents to automate daily prioritization.',
    stack: ['React.js', 'Tailwind CSS', 'Context API', 'Node.js', 'Express.js', 'PostgreSQL', 'Gemini API', 'REST APIs', 'Google OAuth', 'JavaScript'],
    implementedFeatures: [
      'Multi-agent architecture with three cooperating Gemini agents: Gatekeeper (email classifier/summarizer), Architect (workload-analysis agent), and Guardian (task-prioritization agent).',
      'Google OAuth integration connecting Gmail, Google Calendar, and Google Contacts.',
      'Shared Node.js/Express REST API layer coordinating structured JSON outputs between agents.',
      'Built in a 24-hour National-Level Hackathon sprint at CIT Coimbatore.',
    ],
    bhavyaContribution:
      'Built the React frontend with Context API state management and connected the cooperating Gemini agents via Node.js/Express REST endpoints under the 24-hour hackathon deadline.',
    githubUrl: 'https://github.com/PseudoBhavya/GravitasAI',
  },
  {
    id: 'dilse-tadka',
    name: 'DilSeTadka',
    tagline: 'Full Stack Restaurant & Lodging Booking Platform',
    status: 'partial-with-planned',
    problemStatement:
      'Customers and restaurant/lodging administrators need separate booking and management interfaces backed by reliable relational data and role permissions.',
    stack: ['React.js', 'Context API', 'Spring Boot', 'Java', 'MySQL', 'PostgreSQL (Neon)', 'REST APIs', 'JWT / RBAC Auth'],
    implementedFeatures: [
      'Two distinct React frontends (customer booking/ordering flow and admin management dashboard) sharing one Spring Boot backend.',
      'Role-based access control (RBAC) and JWT authentication separating customer and admin capabilities.',
      'REST APIs over a normalized relational schema (MySQL / PostgreSQL) for bookings, rooms/tables, and users, verified via Postman.',
      'Multi-step booking forms and dynamic availability views using Context API.',
    ],
    plannedFeatures: [
      'Groq LLM assistant and Zomato/Swiggy partner API integrations are planned future extensions (not yet implemented).',
    ],
    bhavyaContribution:
      'Built the dual React frontends, Context API shared booking state, Spring Boot REST endpoints, RBAC authentication, and database modelling.',
    githubUrl: 'https://github.com/PseudoBhavya/Dil_Sai_Tadka',
  },
  {
    id: 'cubesnap',
    name: 'CubeSnap',
    tagline: "Rubik's Cube Solver Mobile App (Android)",
    status: 'implemented',
    problemStatement:
      'Speedcubers and learners want a fast mobile solver to recover cube state and practice with realistic scrambles and a competition timer.',
    stack: ['Flutter', 'Dart', 'Kociemba Two-Phase Algorithm', 'Mobile CV / OpenCV', 'JSON'],
    implementedFeatures: [
      'Two-phase Kociemba solver in Dart finding near-optimal 3x3 cube solutions in roughly 20–22 moves.',
      'Scramble generation and integrated speedcuber timer.',
      'Interactive 3D facelet state input and validation (note: Firebase/cloud sync is not claimed in verified repo docs).',
    ],
    bhavyaContribution:
      'Implemented the Kociemba two-phase solver in Dart, state validation, scramble generator, and speedcuber timer.',
    githubUrl: 'https://github.com/PseudoBhavya/cubesnap',
  },
  {
    id: 'sorted',
    name: 'Sorted',
    tagline: 'Interactive Algorithm Visualization & Benchmarking Platform',
    status: 'implemented',
    problemStatement:
      'Learning algorithms from static diagrams hides pointer moves and invariant changes; Sorted traces live Python execution across GUI, web IDE, and REST surfaces.',
    stack: ['Python', 'Streamlit', 'Flask REST API', 'PyQt6', 'Pandas', 'Regex', 'Web Audio API', 'SVG'],
    implementedFeatures: [
      'Pure-Python execution-trace engine recording pointer moves, comparisons, swaps, DP table updates, edge relaxations, and recursion frames.',
      "11 algorithms: Quick (Hoare/Lomuto), Merge, Heap, Insertion, Selection, Bubble Sort; Binary & Linear Search; Dijkstra's & A* pathfinding; 0/1 Knapsack DP.",
      'Synchronized source-code highlighter, invariant card, 0.25x–4x scrubber timeline, and Web Audio pitch cues.',
      'One OOP core shipped across Streamlit, Flask (/execute, /compare, /validate, /algorithms, /datasets, /health), and native PyQt6 QPainter desktop GUI, plus Pandas benchmarking & 16 automated tests.',
      'Academic vision & image processing study modules (currently in progress alongside coursework) live separately in coursework, not claimed inside Sorted.',
    ],
    bhavyaContribution:
      'End-semester Advanced Python capstone designed and built end-to-end across all three platforms.',
    githubUrl: 'https://github.com/PseudoBhavya/sorted',
  },
  {
    id: 'nexus-bridge',
    name: 'NexusBridge',
    tagline: 'Customer Feedback Intake Dashboard',
    status: 'implemented',
    problemStatement: 'Centralize product feedback intake and triage in a Dockerized dashboard.',
    stack: ['Next.js', 'FastAPI', 'PostgreSQL', 'Docker', 'Python'],
    implementedFeatures: ['Customer feedback intake and API workflow in Next.js, FastAPI, PostgreSQL, and Docker.'],
    bhavyaContribution: 'Full-stack build.',
    githubUrl: 'https://github.com/PseudoBhavya',
  },
];
