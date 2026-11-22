export interface TechStackCategory {
  id: string;
  index: string;
  title: string;
  skills: string[];
  rawText: string;
  rotation: number;
}

export const TECH_STACK_CATEGORIES: TechStackCategory[] = [
  {
    id: 'frontend',
    index: '01',
    title: 'Frontend',
    skills: [
      'React.js',
      'Next.js',
      'JavaScript',
      'TypeScript',
      'HTML',
      'CSS',
      'Tailwind CSS',
      'Framer Motion',
      'Context API',
      'Responsive Design',
    ],
    rawText:
      'React.js, Next.js, JavaScript, TypeScript, HTML, CSS, Tailwind CSS, Framer Motion, Context API, Responsive Design',
    rotation: -0.8,
  },
  {
    id: 'backend',
    index: '02',
    title: 'Backend',
    skills: [
      'Node.js',
      'Express.js',
      'Spring Boot',
      'Flask',
      'REST APIs',
      'Authentication & Authorization',
    ],
    rawText:
      'Node.js, Express.js, Spring Boot, Flask, REST APIs, Authentication & Authorization',
    rotation: 1.1,
  },
  {
    id: 'mobile-desktop',
    index: '03',
    title: 'Mobile & Desktop',
    skills: ['Flutter', 'Dart', 'PyQt6'],
    rawText: 'Flutter, Dart, PyQt6',
    rotation: -1.2,
  },
  {
    id: 'languages',
    index: '04',
    title: 'Programming Languages',
    skills: ['Java', 'Python', 'C++', 'Kotlin'],
    rawText: 'Java, Python, C++, Kotlin',
    rotation: 0.7,
  },
  {
    id: 'databases',
    index: '05',
    title: 'Databases',
    skills: ['MySQL', 'PostgreSQL', 'SQL', 'JSON'],
    rawText: 'MySQL, PostgreSQL, SQL, JSON',
    rotation: -1.3,
  },
  {
    id: 'ai-automation',
    index: '06',
    title: 'AI & Automation',
    skills: [
      'Gemini API',
      'Prompt Engineering',
      'Multi-Agent Workflows',
      'UiPath Automation',
    ],
    rawText:
      'Gemini API, Prompt Engineering, Multi-Agent Workflows, UiPath Automation',
    rotation: 0.9,
  },
  {
    id: 'image-processing',
    index: '07',
    title: 'Image Processing & CV',
    skills: [
      'Histogram Equalization',
      'Spatial Filtering',
      'Edge Detection',
      'Thresholding',
      'Morphological Operations',
      'Geometric Transformations',
      'PCA & Denoising',
    ],
    rawText:
      'Histogram Equalization, Spatial Filtering, Edge Detection, Thresholding, Morphological Operations, Geometric Transformations, PCA & Denoising',
    rotation: -0.6,
  },
  {
    id: 'cyber-security',
    index: '08',
    title: 'Cyber Security',
    skills: [
      'Currently learning — foundational concepts and secure development',
    ],
    rawText:
      'Currently learning — foundational concepts and secure development',
    rotation: 1.3,
  },
  {
    id: 'python-data',
    index: '09',
    title: 'Python & Data',
    skills: [
      'Streamlit',
      'Pandas',
      'Algorithm Analysis & Benchmarking',
      'Regex',
      'Unit Testing',
    ],
    rawText:
      'Streamlit, Pandas, Algorithm Analysis & Benchmarking, Regex, Unit Testing',
    rotation: -1.0,
  },
  {
    id: 'tools-practices',
    index: '10',
    title: 'Tools & Practices',
    skills: [
      'Git',
      'GitHub',
      'Vercel',
      'Postman (API Testing)',
      'Android Studio',
      'Agile Collaboration',
    ],
    rawText:
      'Git, GitHub, Vercel, Postman (API Testing), Android Studio, Agile Collaboration',
    rotation: 0.8,
  },
];
