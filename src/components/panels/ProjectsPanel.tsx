
'use client';

import React, { useState, useMemo } from 'react';
import { ExternalLink } from 'lucide-react';
import { GithubIcon } from '../icons/GithubIcon';
import CircularGallery, { CircularGalleryItem } from '../CircularGallery';
import { getProjectCardSvg } from '@/lib/projectCardTexture';
import { getProjectScreenshotSvg } from '@/lib/projectScreenshotTexture';

interface ProjectsPanelProps {
  onClose: () => void;
}

export interface ProjectData {
  id: string;
  index: string;
  title: string;
  tagline: string;
  badge: string;
  badgeColor: 'emerald' | 'amber' | 'blue' | 'purple' | 'cyan' | 'rose';
  summary: string;
  stack: string[];
  githubUrl: string;
  liveUrl?: string;
  imageUrl?: string;
  screenshotUrl?: string;
}

const PROJECTS_DATA: ProjectData[] = [
  {
    id: 'devdebug-ai',
    index: '01',
    title: 'DevDebug AI',
    tagline: 'AI-Powered Career & Portfolio Optimization SaaS',
    badge: 'AI SAAS PLATFORM',
    badgeColor: 'rose',
    summary:
      'A full-stack SaaS platform that scans resumes and portfolios, returning an ATS-style compatibility score with section-by-section AI feedback. Solo-architected, deployed, and validated against real resume samples.',
    stack: ['NEXT.JS', 'TYPESCRIPT', 'GEMINI API', 'CONTEXT API', 'TAILWIND CSS'],
    githubUrl: 'https://github.com/PseudoBhavya/dev-debug-ai',
    liveUrl: 'https://portfolio-2026-brown-two.vercel.app',
  },
  {
    id: 'gravitas-ai',
    index: '02',
    title: 'GravitasAI',
    tagline: 'Multi-Agent Autonomous AI Productivity Engine',
    badge: 'AUTONOMOUS AI ENGINE',
    badgeColor: 'amber',
    summary:
      'Tri-agent Gemini AI system that autonomously in-takes communication feeds, assesses cognitive workload, and schedules prioritized action queues in real time.',
    stack: ['REACT.JS', 'NODE.JS', 'EXPRESS.JS', 'GEMINI API', 'REST APIS'],
    githubUrl: 'https://github.com/PseudoBhavya/gravitas-ai',
    liveUrl: 'https://portfolio-2026-brown-two.vercel.app',
  },
  {
    id: 'dilse-tadka',
    index: '03',
    title: 'DilSeTadka',
    tagline: 'Full Stack Restaurant & Hotel Booking Platform',
    badge: 'ENTERPRISE FULL STACK',
    badgeColor: 'blue',
    summary:
      'Enterprise booking and table allocation platform with dual customer and admin interfaces backed by Spring Boot and normalized MySQL with zero race conditions.',
    stack: ['REACT.JS', 'SPRING BOOT', 'JAVA', 'MYSQL', 'RBAC AUTH'],
    githubUrl: 'https://github.com/PseudoBhavya/dilsetadka',
    liveUrl: 'https://portfolio-2026-brown-two.vercel.app',
  },
  {
    id: 'sorted',
    index: '04',
    title: 'Sorted',
    tagline: 'Interactive Algorithm Visualization & Analysis Platform',
    badge: 'ALGORITHM LAB',
    badgeColor: 'purple',
    summary:
      'Computational workbench visualizing 11 sorting, searching, graph traversal, and dynamic programming algorithms with Web Audio frequency synthesis.',
    stack: ['PYTHON', 'STREAMLIT', 'FLASK', 'PYQT6', 'WEB AUDIO'],
    githubUrl: 'https://github.com/PseudoBhavya/sorted',
  },
  {
    id: 'cubesnap',
    index: '05',
    title: 'CubeSnap',
    tagline: "Android Rubik's Cube Solver & Speedcuber Suite",
    badge: 'SPEEDCUBING MOBILE',
    badgeColor: 'cyan',
    summary:
      "Cross-platform mobile utility solving any 3x3 Rubik's Cube in under 22 moves using the two-phase Kociemba algorithm with WCA scramble generator.",
    stack: ['FLUTTER', 'DART', 'KOCIEMBA', 'MOBILE CV'],
    githubUrl: 'https://github.com/PseudoBhavya/cubesnap',
  },
  {
    id: 'next-project',
    index: '06',
    title: 'Next Project',
    tagline: 'Upcoming Engineering System',
    badge: 'IN DEVELOPMENT',
    badgeColor: 'emerald',
    summary:
      'Upcoming engineering project currently in active research & development. Full source architecture and system specifications releasing soon.',
    stack: ['NEXT.JS', 'TYPESCRIPT', 'THREE.JS', 'PYTORCH'],
    githubUrl: 'https://github.com/PseudoBhavya',
  },
];

export const ProjectsPanel: React.FC<ProjectsPanelProps> = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isCardOpen, setIsCardOpen] = useState(false);

  const activeProject = PROJECTS_DATA[activeIndex] || PROJECTS_DATA[0];

  // Map projects to CircularGalleryItems with unexpanded spec cards & expanded website screenshots
  const galleryItems: CircularGalleryItem[] = useMemo(() => {
    return PROJECTS_DATA.map((proj) => ({
      image:
        proj.imageUrl ||
        getProjectCardSvg({
          id: proj.id,
          index: proj.index,
          title: proj.title,
          badge: proj.badge,
          badgeColor: proj.badgeColor,
          tagline: proj.tagline,
          summary: proj.summary,
          stack: proj.stack,
        }),
      openImage:
        proj.screenshotUrl ||
        getProjectScreenshotSvg({
          id: proj.id,
          title: proj.title,
          tagline: proj.tagline,
          badge: proj.badge,
          badgeColor: proj.badgeColor,
        }),
      text: proj.title,
    }));
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center select-none pointer-events-auto bg-transparent overflow-hidden">
      {/* Pure Circular Gallery Component - No background box, no borders, centered */}
      <div className="w-full h-[620px] max-h-[82vh] relative">
        <CircularGallery
          items={galleryItems}
          bend={3}
          textColor="#ffffff"
          font="700 22px 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
          borderRadius={0.05}
          scrollEase={0.05}
          onItemClick={(item, index) => {
            setActiveIndex(index);
          }}
          onActiveChange={(index) => {
            setActiveIndex(index);
          }}
          onOpenChange={(isOpen, index) => {
            setIsCardOpen(isOpen);
            setActiveIndex(index);
          }}
          itemSize={1}
          itemAspect={0.78}
          gap={0.26}
          wave={1}
          fadeEdges={0.12}
          shadow={0.25}
          scrollSpeed={2}
          autoScroll={0}
          snap
          grayscale={false}
          showTitles
          openOnClick
          intro={false}
        />
      </div>

      {/* Small floating action buttons on bottom-right when zoomed into a project */}
      {isCardOpen && (
        <div className="fixed bottom-8 right-8 z-50 flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-200">
          {/* GitHub Icon Button */}
          {activeProject.githubUrl && (
            <a
              href={activeProject.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-xl bg-black/90 hover:bg-black border border-white/20 hover:border-white/50 text-white flex items-center justify-center transition-all cursor-pointer shadow-lg active:scale-95"
              title="View on GitHub"
            >
              <GithubIcon className="w-5 h-5 text-white" />
            </a>
          )}

          {/* Live Demo Icon Button */}
          {activeProject.liveUrl && (
            <a
              href={activeProject.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-xl bg-white hover:bg-zinc-200 text-black border border-white/40 flex items-center justify-center transition-all cursor-pointer shadow-lg active:scale-95"
              title="Launch Live Demo"
            >
              <ExternalLink className="w-5 h-5 text-black" />
            </a>
          )}
        </div>
      )}
    </div>
  );
};
