'use client';

import React, { useState, useMemo } from 'react';
import CurvedLensCarousel, { LensSlide } from '../CurvedLensCarousel';

interface ProjectsPanelProps {
  onClose?: () => void;
}

export interface ProjectData {
  id: string;
  index: string;
  title: string;
  kicker: string;
  tagline: string;
  caption: string;
  image: string;
  stack: string[];
  githubUrl?: string;
  liveUrl?: string;
}

export const PROJECTS_DATA: ProjectData[] = [
  {
    id: 'devdebug-ai',
    index: '01',
    title: 'DevDebug AI',
    kicker: 'Web app',
    tagline: 'Resume and portfolio review tool',
    caption:
      'I built this app with Next.js and Gemini. You upload a resume or link and get section-by-section scoring with suggested edits.',
    image: '/images/projects/devdebug-ai.png',
    stack: ['Next.js', 'TypeScript', 'Gemini API', 'Tailwind CSS'],
    githubUrl: 'https://github.com/PseudoBhavya/dev-debug-ai',
    liveUrl: 'https://portfolio-2026-brown-two.vercel.app',
  },
  {
    id: 'gravitas-ai',
    index: '02',
    title: 'GravitasAI',
    kicker: 'CIT Hackathon',
    tagline: 'Task prioritization assistant',
    caption:
      'Built in 24 hours at the CIT Coimbatore hackathon where I placed top 5 nationally. It reads incoming messages with Gemini and orders daily tasks.',
    image: '/images/projects/gravitas-ai.png',
    stack: ['React', 'Node.js', 'Express.js', 'Gemini API'],
    githubUrl: 'https://github.com/PseudoBhavya/gravitas-ai',
    liveUrl: 'https://portfolio-2026-brown-two.vercel.app',
  },
  {
    id: 'dilse-tadka',
    index: '03',
    title: 'DilSeTadka',
    kicker: 'Full stack app',
    tagline: 'Restaurant reservation platform',
    caption:
      'I built a booking platform with React, Spring Boot, and MySQL so guests can reserve tables online while staff manage seating.',
    image: '/images/projects/dilse-tadka.png',
    stack: ['React', 'Spring Boot', 'Java', 'MySQL'],
    githubUrl: 'https://github.com/PseudoBhavya/dilsetadka',
    liveUrl: 'https://portfolio-2026-brown-two.vercel.app',
  },
  {
    id: 'sorted',
    index: '04',
    title: 'Sorted',
    kicker: 'Python tool',
    tagline: 'Algorithm visualizer',
    caption:
      'An interactive visualizer for 11 sorting, graph, and pathfinding algorithms with tones mapped to array values.',
    image: '/images/projects/sorted.png',
    stack: ['Python', 'Streamlit', 'Flask', 'Web Audio'],
    githubUrl: 'https://github.com/PseudoBhavya/sorted',
  },
  {
    id: 'nexus-bridge',
    index: '05',
    title: 'NexusBridge',
    kicker: 'Full stack app',
    tagline: 'Customer feedback tracker',
    caption:
      'A review intake dashboard I wrote in Next.js, FastAPI, and PostgreSQL that collects customer notes and scores sentiment trends.',
    image: '/images/projects/nexus-bridge.png',
    stack: ['Next.js', 'FastAPI', 'PostgreSQL', 'Docker'],
    githubUrl: 'https://github.com/PseudoBhavya',
  },
  {
    id: 'cubesnap',
    index: '06',
    title: 'CubeSnap',
    kicker: 'Mobile app',
    tagline: "Rubik's cube solver",
    caption:
      'A Flutter app that reads cube faces through OpenCV and returns a solution under 22 moves using the Kociemba solver.',
    image: '/images/projects/cubesnap.png',
    stack: ['Flutter', 'Dart', 'Kociemba', 'OpenCV'],
    githubUrl: 'https://github.com/PseudoBhavya/cubesnap',
  },
];

export const ProjectsPanel: React.FC<ProjectsPanelProps> = () => {
  const [, setActiveIndex] = useState(0);

  const slides: LensSlide[] = useMemo(() => {
    return PROJECTS_DATA.map((proj) => ({
      title: proj.title,
      kicker: proj.kicker,
      caption: proj.caption,
      image: proj.image,
      alt: proj.title,
      githubUrl: proj.githubUrl,
      liveUrl: proj.liveUrl,
      stack: proj.stack,
    }));
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center select-none pointer-events-auto bg-[#0a0a0a] overflow-hidden">
      <CurvedLensCarousel
        slides={slides}
        bend={0.55}
        background="#0a0a0a"
        ink="#ffffff"
        height="100%"
        label="Projects"
        onChange={(idx) => setActiveIndex(idx)}
      />
    </div>
  );
};
