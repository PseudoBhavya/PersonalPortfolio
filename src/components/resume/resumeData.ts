export interface ResumeSkillRow {
  category: string;
  items: string;
}

export interface ResumeProjectEntry {
  name: string;
  tagline: string;
  stackLine: string;
  liveUrl?: string;
  githubUrl?: string;
  bullets: string[];
}

export interface ResumeCourseworkEntry {
  title: string;
  bullets?: string[];
}

export interface ExactResumeData {
  header: {
    name: string;
    roleLine: string;
    location: string;
    phone: string;
    email: string;
    github: string;
    githubUrl: string;
    portfolio: string;
    portfolioUrl: string;
  };
  summary: string;
  skills: ResumeSkillRow[];
  projects: ResumeProjectEntry[];
  coursework: ResumeCourseworkEntry[];
  certifications: string[];
  education: {
    degree: string;
    institution: string;
  };
  leadership: string[];
}

export const BHAVYA_EXACT_RESUME: ExactResumeData = {
  header: {
    name: 'BHAVYA PANDEY',
    roleLine: 'Full Stack Developer | React.js & Next.js | AI Integration',
    location: 'Pune, Maharashtra',
    phone: '+91 8319549581',
    email: 'bhavyapandey446@gmail.com',
    github: 'github.com/PseudoBhavya',
    githubUrl: 'https://github.com/PseudoBhavya',
    portfolio: 'portfolio-2026-brown-two.vercel.app',
    portfolioUrl: 'https://portfolio-2026-brown-two.vercel.app',
  },
  summary:
    'Full Stack Developer (BCA, 3rd Year) specializing in React.js, Next.js, and AI-integrated web applications. Built and shipped three production-deployed full-stack projects, one Android app, and a multi-platform Python algorithm-visualization platform, covering frontend architecture, REST API design, database modelling, and Gemini AI integration. Comfortable owning a feature end-to-end — from React component to backend API to database. Currently deepening skills in image processing and computer vision, and learning cyber security fundamentals.',
  skills: [
    {
      category: 'Frontend',
      items:
        'React.js, Next.js, JavaScript, TypeScript, HTML, CSS, Tailwind CSS, Framer Motion, Context API, Responsive Design',
    },
    {
      category: 'Backend',
      items:
        'Node.js, Express.js, Spring Boot, Flask, REST APIs, Authentication & Authorization, Role-Based Access Control',
    },
    {
      category: 'Mobile & Desktop',
      items: 'Flutter, Dart, PyQt6',
    },
    {
      category: 'Programming Languages',
      items: 'Java, Python, C++, Kotlin',
    },
    {
      category: 'Databases',
      items: 'MySQL, PostgreSQL, SQL, JSON',
    },
    {
      category: 'AI & Automation',
      items: 'Gemini API, Prompt Engineering, Multi-Agent Workflows, UiPath Automation',
    },
    {
      category: 'Image Processing & CV',
      items:
        'Image Representation & Colour Models, Sampling & Quantization, Histogram Equalization, Brightness/Contrast & Bit-Plane Slicing, Affine & Perspective Transformations, Smoothing & Sharpening Filters (Mean, Median, Gaussian), Point/Line/Edge Detection, Thresholding, Morphological Operations, Image Denoising, PCA of Images',
    },
    {
      category: 'Cyber Security',
      items: 'Currently learning — foundational concepts and secure development practices',
    },
    {
      category: 'Python & Data',
      items:
        'Streamlit, Pandas, Regex, File I/O (CSV, JSON, XML, TXT, Pickle), Algorithm Analysis & Benchmarking, Unit Testing, Object-Oriented Design',
    },
    {
      category: 'Tools & Practices',
      items: 'Git, GitHub, Vercel, Postman (API Testing), Android Studio, Agile Collaboration',
    },
  ],
  projects: [
    {
      name: 'DevDebug AI',
      tagline: 'AI-Powered Career Optimization Platform',
      stackLine: 'Next.js, TypeScript, Tailwind CSS, Context API, Gemini AI API, Vercel',
      liveUrl: 'https://dev-debug-ai.vercel.app/',
      githubUrl: 'https://github.com/PseudoBhavya/dev-debug-ai',
      bullets: [
        'Solo-architected a full-stack SaaS platform that scans resumes and portfolios, returning an ATS-style compatibility score with section-by-section AI feedback',
        'Designed an ATS + Gemini AI hybrid scoring engine combining rule-based keyword and format checks with LLM-generated qualitative feedback, so scores stay consistent while advice stays specific',
        'Validated the scoring logic manually against multiple real resume samples before launch',
        'Built a responsive Next.js frontend with a reusable component library and Context API for cross-page state',
        "Added a developer dashboard that tracks each user's score history over repeated scans, showing improvement over time",
        'Deployed on Vercel; manually tested all resume-analysis endpoints in Postman prior to release',
      ],
    },
    {
      name: 'GravitasAI',
      tagline: 'Multi-Agent AI Productivity Platform',
      stackLine: 'React.js, Node.js, Express.js, Gemini API, REST APIs, JavaScript',
      liveUrl: 'https://github.com/PseudoBhavya/GravitasAI',
      githubUrl: 'https://github.com/PseudoBhavya/GravitasAI',
      bullets: [
        'Built at a National-Level Hackathon (CIT Coimbatore) in a 24-hour build window, shipping a working demo by the deadline',
        'Designed three cooperating Gemini-powered agents — an email classifier/summarizer, a workload-analysis agent, and a task-prioritization agent — coordinated through a shared REST API layer',
        'Implemented the React frontend with Context API state management',
        'Built the Node.js/Express REST endpoints connecting each agent to the UI',
      ],
    },
    {
      name: 'DilSeTadka',
      tagline: 'Restaurant & Hotel Booking Platform',
      stackLine: 'React.js, Spring Boot, Java, MySQL, REST APIs, Context API',
      liveUrl: 'https://github.com/PseudoBhavya/Dil_Sai_Tadka',
      githubUrl: 'https://github.com/PseudoBhavya/Dil_Sai_Tadka',
      bullets: [
        'Built a full-stack booking platform with two distinct React frontends (a customer-facing booking flow and an admin management dashboard) sharing one Spring Boot backend',
        'Designed role-based access control (RBAC) and authentication in Spring Boot to separate customer and admin capabilities',
        'Built REST APIs on a normalized MySQL schema for bookings, rooms/tables, and users; manually tested every endpoint in Postman before frontend integration',
        'Implemented multi-step booking forms and dynamic availability views in React, using Context API for shared booking state across components',
      ],
    },
    {
      name: 'Sorted',
      tagline: 'Interactive Algorithm Visualization & Analysis Platform',
      stackLine: 'Python, Streamlit, Flask, PyQt6, Pandas, Regex, Web Audio API, SVG',
      githubUrl: 'https://github.com/PseudoBhavya/sorted',
      bullets: [
        'End-semester capstone for BCA Advanced Python: an algorithm workbench powered by a pure-Python execution-trace engine that records genuine runtime events — pointer movements, comparisons, swaps, DP table updates, edge relaxations and recursive call frames',
        "Implemented 11 algorithms across four paradigms: Quick (Hoare and Lomuto), Merge, Heap, Insertion, Selection and Bubble Sort; Binary and Linear Search; Dijkstra's and A* pathfinding; and 0/1 Knapsack dynamic programming",
        'Built a synchronized source-code tracker, a "Why this step?" invariant card, and a timeline with scrubber, step-back/forward and 0.25x–4x playback speed, plus Web Audio cues that map pitch to element values',
        'Added multi-tab views — simulation canvas, 2D matrix, bitfield/binary memory, and a call-stack and recursion tree',
        'Shipped one codebase on three platforms using an abstract-base-class OOP design: a Streamlit web IDE, a Flask REST API (/execute, /compare, /validate, /algorithms, /datasets, /health), and a native PyQt6 desktop app with custom QPainter graphics',
        'Developed a Pandas benchmarking arena that counts comparisons, swaps and assignments, computes mean/median/min/max/std across trials and speedup versus Bubble Sort, with CSV/JSON export',
        'Added dataset generators (uniform, nearly sorted, reversed, few-unique), CSV/JSON/XML/TXT/Pickle file I/O, regex input validation, custom exception hierarchy, and a 16-test automated suite',
      ],
    },
    {
      name: 'CubeSnap',
      tagline: "Rubik's Cube Solver (Android)",
      stackLine: 'Flutter, Dart, Kociemba Algorithm, JSON',
      githubUrl: 'https://github.com/PseudoBhavya/cubesnap',
      bullets: [
        "Implemented the Kociemba two-phase algorithm in Dart to compute near-optimal Rubik's Cube solutions from a user-input cube state",
        'Built scramble generation and a speedcuber timer into the Android app',
      ],
    },
  ],
  coursework: [
    {
      title: 'Image Analytics & Computer Vision — Units 1 & 2',
      bullets: [
        'Digital image fundamentals: image sensing and acquisition, representation and colour models, sampling and quantization, pixel relationships, contours and histograms, resizing',
        'Intensity and geometric work: histogram plotting and equalization (comparing histograms before and after enhancement), bit-plane slicing, translation, rotation, scaling, affine and perspective transforms',
        'Filtering and analysis: mean, median and Gaussian smoothing, sharpening, point/line/edge detection, thresholding, basic morphological operations, PCA-based image denoising',
      ],
    },
    {
      title: 'Advanced Python Programming — capstone delivered as the Sorted platform above',
    },
  ],
  certifications: [
    'UiPath Academy — Excel Automation with the Modern Experience in Studio (v2024.10)',
    'UiPath Academy — Control Flow in Studio (v2024.10)',
  ],
  education: {
    degree: 'Bachelor of Computer Applications (BCA) — 3rd Year',
    institution: 'CHRIST University, Pune Lavasa Campus',
  },
  leadership: [
    'Class Representative; Core Member, Varsity Esports Club; Department Football & Volleyball Representative',
    'National-Level Hackathon Participant, CIT Coimbatore — built and demoed GravitasAI in a 24-hour build window',
  ],
};
