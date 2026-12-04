export type ResumeVariantId = 'concise' | 'normal';

export interface ResumeExperienceEntry {
  organization: string;
  role: string;
  period: string;
  location: string;
  bullets: string[];
}

export interface ResumeProjectEntry {
  name: string;
  subtitle: string;
  stack: string[];
  liveLabel?: string;
  githubUrl?: string;
  liveUrl?: string;
  bullets: string[];
}

export interface ResumeSkillGroup {
  category: string;
  items: string[];
}

export interface ResumeEducationEntry {
  degree: string;
  institution: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface ResumeDocumentData {
  id: ResumeVariantId;
  badgeLabel: string;
  subtitle: string;
  /** Update these PDF paths anytime to point to refreshed files in /public/ */
  pdfUrl: string;
  pdfFileName: string;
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
  coreStackTags: string[];
  skillGroups: ResumeSkillGroup[];
  experience: ResumeExperienceEntry[];
  projects: ResumeProjectEntry[];
  education: ResumeEducationEntry;
  certifications: string[];
  leadership: string[];
}

const SHARED_HEADER = {
  name: 'Bhavya Pandey',
  roleLine: 'Full Stack Developer  |  React.js & Next.js  |  AI Integration',
  location: 'Pune, Maharashtra',
  phone: '+91 8319549581',
  email: 'bhavyapandey446@gmail.com',
  github: 'github.com/PseudoBhavya',
  githubUrl: 'https://github.com/PseudoBhavya',
  portfolio: 'bhavyapandey.antideploy.app',
  portfolioUrl: 'https://bhavyapandey.antideploy.app',
};

export const RESUME_VARIANTS: Record<ResumeVariantId, ResumeDocumentData> = {
  concise: {
    id: 'concise',
    badgeLabel: '01 // CONCISE RESUME',
    subtitle: '60-second executive snapshot: core skills, top builds, and key experience.',
    pdfUrl: '/Bhavya_Pandey_Resume.pdf',
    pdfFileName: 'Bhavya_Pandey_Resume_Concise.pdf',
    header: SHARED_HEADER,
    summary:
      'Full Stack Developer (BCA, 3rd Year) specializing in React.js, Next.js, TypeScript, and AI-integrated web applications. Built and shipped multiple production full-stack platforms, owning features end-to-end from UI architecture and REST APIs to relational databases and Gemini AI workflows.',
    coreStackTags: [
      'Next.js',
      'TypeScript',
      'React',
      'Gemini API',
      'PostgreSQL',
      'AWS',
      'Node.js',
      'Spring Boot',
      'Tailwind CSS',
      'MySQL',
      'Python',
      'Git',
    ],
    skillGroups: [
      {
        category: 'Frontend',
        items: ['React.js', 'Next.js', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Framer Motion'],
      },
      {
        category: 'Backend & AI',
        items: ['Node.js', 'Express.js', 'Spring Boot', 'REST APIs', 'Gemini API', 'Multi-Agent Workflows'],
      },
      {
        category: 'Data & Cloud',
        items: ['PostgreSQL', 'MySQL', 'SQL', 'AWS', 'Git & GitHub', 'Vercel', 'Postman'],
      },
    ],
    experience: [
      {
        organization: 'Indian Institute of Robotics',
        role: 'Full Stack & ML Intern',
        period: '2025',
        location: 'Remote / Pune',
        bullets: [
          'Built web dashboards and Python ML data scripts powering internal robotics tooling workflows.',
        ],
      },
      {
        organization: 'Suvidha Foundation',
        role: 'ML & Engineering Intern',
        period: '2024',
        location: 'Remote',
        bullets: [
          'Developed text classification pipelines and responsive contributor web portals.',
        ],
      },
      {
        organization: 'Labmentix',
        role: 'Full Stack Intern',
        period: '2024',
        location: 'Remote',
        bullets: [
          'Shipped responsive Next.js and React interfaces wired cleanly to modular REST API endpoints.',
        ],
      },
    ],
    projects: [
      {
        name: 'DevDebug AI',
        subtitle: 'AI-Powered Career Optimization Platform',
        stack: ['Next.js', 'TypeScript', 'Gemini API', 'Tailwind CSS'],
        githubUrl: 'https://github.com/PseudoBhavya/dev-debug-ai',
        bullets: [
          'Solo-architected a full-stack SaaS platform combining deterministic ATS checks with Gemini AI section-by-section feedback and user score history.',
        ],
      },
      {
        name: 'GravitasAI',
        subtitle: 'Multi-Agent AI Productivity Platform',
        stack: ['React', 'Node.js', 'Express.js', 'Gemini API'],
        githubUrl: 'https://github.com/PseudoBhavya',
        bullets: [
          'Engineered three cooperating Gemini agents (classifier, workload analyzer, task prioritizer) in a 24-hour National Hackathon sprint.',
        ],
      },
      {
        name: 'SpicyValley',
        subtitle: 'Restaurant & Table Ordering Platform',
        stack: ['Spring Boot', 'React', 'MySQL', 'RBAC'],
        githubUrl: 'https://github.com/PseudoBhavya',
        bullets: [
          'Built customer booking/ordering flows and admin management backed by normalized MySQL schemas and role-based access control.',
        ],
      },
      {
        name: 'Accredian Clone',
        subtitle: 'Course Discovery & Referral Web App',
        stack: ['React', 'Node.js', 'Tailwind CSS', 'REST APIs'],
        githubUrl: 'https://github.com/PseudoBhavya',
        bullets: [
          'Implemented responsive curriculum browsing, cohort filtering, and referral capture APIs.',
        ],
      },
    ],
    education: {
      degree: 'Bachelor of Computer Applications (BCA) — 3rd Year',
      institution: 'CHRIST University, Pune Lavasa Campus',
      location: 'Pune, Maharashtra',
      period: '2023 – 2026',
      highlights: [
        'Class Representative • Varsity Esports Club Core Member • Department Football & Volleyball',
      ],
    },
    certifications: [
      'UiPath Academy — Excel Automation with Modern Studio (v2024.10) & Control Flow (v2024.10)',
    ],
    leadership: [
      'National-Level Hackathon Finalist Cohort, CIT Coimbatore (built GravitasAI in 24 hours)',
    ],
  },

  normal: {
    id: 'normal',
    badgeLabel: '02 // NORMAL RESUME',
    subtitle: 'Complete detailed CV: full internships, projects, education, and technical breakdown.',
    pdfUrl: '/Bhavya_Pandey_Resume_Detailed.pdf',
    pdfFileName: 'Bhavya_Pandey_Resume_Detailed.pdf',
    header: SHARED_HEADER,
    summary:
      'Full Stack Developer (BCA, 3rd Year) specializing in React.js, Next.js, and AI-integrated web applications. Built and shipped production-deployed full-stack platforms, a native Android solver app, and a multi-platform Python algorithm-visualization workbench covering frontend architecture, REST API design, relational database modelling, and Gemini AI integration. Comfortable owning a feature end-to-end — from React component to backend API to database — while deepening image processing, computer vision, and secure development practices.',
    coreStackTags: [
      'Next.js',
      'TypeScript',
      'React',
      'Gemini API',
      'PostgreSQL',
      'AWS',
      'Node.js',
      'Spring Boot',
      'MySQL',
      'Python',
      'Flutter',
      'Docker',
    ],
    skillGroups: [
      {
        category: 'Frontend',
        items: ['React.js', 'Next.js', 'TypeScript', 'JavaScript', 'HTML5', 'CSS3', 'Tailwind CSS', 'Framer Motion', 'Context API'],
      },
      {
        category: 'Backend & APIs',
        items: ['Node.js', 'Express.js', 'Spring Boot', 'Flask', 'REST APIs', 'Authentication & Authorization', 'RBAC'],
      },
      {
        category: 'Databases & Cloud',
        items: ['PostgreSQL', 'MySQL', 'SQL', 'JSON', 'AWS', 'Vercel', 'Postman', 'Git & GitHub'],
      },
      {
        category: 'Mobile, Python & AI',
        items: ['Flutter', 'Dart', 'Kotlin', 'PyQt6', 'Streamlit', 'Pandas', 'Gemini API', 'Multi-Agent Workflows', 'UiPath Studio', 'OpenCV'],
      },
    ],
    experience: [
      {
        organization: 'Indian Institute of Robotics',
        role: 'Full Stack & ML Intern',
        period: '2025',
        location: 'Pune / Hybrid',
        bullets: [
          'Built internal telemetry web dashboards and Python ML preprocessing scripts to streamline engineering evaluation runs.',
          'Structured data extraction pipelines feeding clean JSON/CSV reports into responsive UI views.',
        ],
      },
      {
        organization: 'Suvidha Foundation',
        role: 'ML & Engineering Intern',
        period: '2024',
        location: 'Remote',
        bullets: [
          'Developed automated text-classification workflows and validation utilities alongside frontend portal updates.',
          'Collaborated across distributed contributors with modular pull requests and reproducible test datasets.',
        ],
      },
      {
        organization: 'Labmentix',
        role: 'Full Stack Intern',
        period: '2024',
        location: 'Remote',
        bullets: [
          'Engineered responsive Next.js and React application views connected to REST API endpoints.',
          'Improved form validation, API error recovery states, and shared state management across multi-step user journeys.',
        ],
      },
    ],
    projects: [
      {
        name: 'DevDebug AI',
        subtitle: 'AI-Powered Career Optimization Platform',
        stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Context API', 'Gemini API', 'Vercel'],
        githubUrl: 'https://github.com/PseudoBhavya/dev-debug-ai',
        bullets: [
          'Solo-architected a full-stack SaaS platform scanning resumes and portfolios for ATS-style compatibility scoring and section-by-section AI feedback.',
          'Designed an ATS + Gemini AI hybrid scoring engine pairing deterministic keyword checks with qualitative LLM diagnostics so scores remain consistent.',
          'Built a developer dashboard tracking score history over repeated scans; manually tested all endpoints in Postman prior to release.',
        ],
      },
      {
        name: 'GravitasAI',
        subtitle: 'Multi-Agent AI Productivity Platform',
        stack: ['React.js', 'Node.js', 'Express.js', 'Gemini API', 'REST APIs'],
        githubUrl: 'https://github.com/PseudoBhavya',
        bullets: [
          'Built at a National-Level Hackathon (CIT Coimbatore) inside a 24-hour build sprint, delivering a live working demo by deadline.',
          'Designed three cooperating Gemini-powered agents — email classifier/summarizer, workload-analysis agent, and task prioritizer — over shared Express REST APIs.',
        ],
      },
      {
        name: 'DilSeTadka / SpicyValley',
        subtitle: 'Restaurant & Hotel Booking Platform',
        stack: ['React.js', 'Spring Boot', 'Java', 'MySQL', 'RBAC', 'REST APIs'],
        githubUrl: 'https://github.com/PseudoBhavya',
        bullets: [
          'Engineered dual React frontends (customer booking/menu flow and admin management dashboard) backed by one unified Spring Boot API.',
          'Implemented role-based access control (RBAC) and normalized MySQL schemas for rooms, tables, bookings, and users.',
        ],
      },
      {
        name: 'Sorted',
        subtitle: 'Interactive Algorithm Visualization & Benchmarking Workbench',
        stack: ['Python', 'Streamlit', 'Flask', 'PyQt6', 'Pandas', 'Web Audio API'],
        githubUrl: 'https://github.com/PseudoBhavya',
        bullets: [
          'Shipped one pure-Python execution-trace core across three surfaces (Streamlit web IDE, Flask REST API, PyQt6 desktop app) covering 11 sorting, search, graph, and DP algorithms.',
          'Developed a Pandas benchmarking suite comparing operation counts, wall timings, and CSV/JSON exports with a 16-test suite.',
        ],
      },
      {
        name: 'Accredian Clone',
        subtitle: 'Course Discovery & Referral Platform',
        stack: ['React', 'Node.js', 'Tailwind CSS', 'REST APIs'],
        githubUrl: 'https://github.com/PseudoBhavya',
        bullets: [
          'Created interactive program discovery, dynamic category filtering, and modal referral submission workflows.',
        ],
      },
      {
        name: 'CubeSnap',
        subtitle: "Rubik's Cube Solver (Android)",
        stack: ['Flutter', 'Dart', 'Kociemba Algorithm', 'OpenCV', 'JSON'],
        githubUrl: 'https://github.com/PseudoBhavya/cubesnap',
        bullets: [
          'Implemented the Kociemba two-phase solver in Dart computing sub-22-move solutions with scramble generation and speedcuber timer.',
        ],
      },
    ],
    education: {
      degree: 'Bachelor of Computer Applications (BCA) — 3rd Year',
      institution: 'CHRIST University, Pune Lavasa Campus',
      location: 'Pune, Maharashtra',
      period: '2023 – 2026',
      highlights: [
        'Coursework: Image Analytics & Computer Vision (histogram equalization, spatial/frequency filtering, edge detection, PCA), Advanced Python, RDBMS, Operating Systems, Cloud Architecture (AWS).',
      ],
    },
    certifications: [
      'UiPath Academy — Excel Automation with the Modern Experience in Studio (v2024.10)',
      'UiPath Academy — Control Flow in Studio (v2024.10)',
    ],
    leadership: [
      'Class Representative (60+ CS cohort), Core Member — Varsity Esports Club, Department Football & Volleyball Representative',
      'National-Level Hackathon Participant, CIT Coimbatore — shipped and demoed GravitasAI in 24 hours',
    ],
  },
};
