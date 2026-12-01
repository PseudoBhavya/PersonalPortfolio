'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  Monitor,
  Laptop,
  Headphones,
  Keyboard,
  Boxes,
  Compass,
  Sparkles,
  Gamepad2,
  BookOpen,
} from 'lucide-react';

import { ProjectsPanel } from './panels/ProjectsPanel';
import { TechStackPanel } from './panels/TechStackPanel';
import { RubiksCubeModal } from './panels/RubiksCubeModal';
import { AboutPanel } from './panels/AboutPanel';
import { NotebookTypingPanel } from './panels/NotebookTypingPanel';
import { JourneyPanel } from './panels/JourneyPanel';
import { AmbientSoundPanel } from './panels/AmbientSoundPanel';
import { ContactPanel } from './panels/ContactPanel';
import { DeskLivePhoneScreen } from './contact/DeskLivePhoneScreen';

interface DeskWorkspaceProps {
  onBack: () => void;
}

export interface DeskHotspot {
  id: string;
  index: string;
  targetPanelId: string;
  name: string;
  category: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  icon: React.ComponentType<{ className?: string }>;
  left: number; // percentage
  top: number; // percentage
  width: number; // percentage
  height: number; // percentage
  dotPos: { left: number; top: number }; // percentage inside hotspot
  tooltipSide?: 'top' | 'bottom' | 'center';
}

export const DESK_HOTSPOTS: DeskHotspot[] = [
  // 1. Studio Display (Top Monitor) -> ProjectsPanel
  {
    id: 'projects',
    index: '01',
    targetPanelId: 'projects', // renders ProjectsPanel
    name: 'Studio Display',
    category: 'Work',
    title: 'Projects',
    subtitle: 'Full-stack apps and AI tools',
    description: 'Web apps and tools I built using Next.js, React, Gemini API, Spring Boot, and Python.',
    tags: ['Next.js', 'React', 'Gemini API'],
    icon: Monitor,
    left: 24.2,
    top: 0.0,
    width: 55.5,
    height: 13.7,
    dotPos: { left: 50, top: 60 },
    tooltipSide: 'bottom',
  },
  // 2. MacBook Pro (Laptop) -> Profile & Chat
  {
    id: 'profile',
    index: '02',
    targetPanelId: 'laptop', // renders AboutPanel
    name: 'MacBook Pro',
    category: 'Profile',
    title: 'Bhavya Pandey',
    subtitle: 'Interactive chat',
    description: 'Ask questions about my background, skills, and projects.',
    tags: ['Bio', 'Chat'],
    icon: Laptop,
    left: 0.0,
    top: 10.5,
    width: 35.0,
    height: 64.1,
    dotPos: { left: 45, top: 48 },
    tooltipSide: 'center',
  },
  // 3. Headphones on Stand -> Ambient Sound Wheel
  {
    id: 'headphones',
    index: '03',
    targetPanelId: 'ambient-sound', // renders AmbientSoundPanel
    name: 'Headphones',
    category: 'Sound',
    title: 'Music selector',
    subtitle: 'Pick a background track',
    description: 'Select Ambient, House, Techno, Jazz, Lo-Fi, or Synthwave audio.',
    tags: ['Ambient', 'House', 'Lo-Fi'],
    icon: Headphones,
    left: 63.3,
    top: 14.0,
    width: 13.7,
    height: 32.6,
    dotPos: { left: 50, top: 48 },
    tooltipSide: 'top',
  },
  // 4. Mechanical Keyboard -> Tech Stack Basketball Game
  {
    id: 'keyboard',
    index: '04',
    targetPanelId: 'basketball', // renders TechStackPanel
    name: 'Keyboard',
    category: 'Stack',
    title: 'Tech Stack Basketball',
    subtitle: 'Physics hoop game',
    description: 'Drag and shoot the basketball to flip through frontend, backend, database, AI, and cloud stacks.',
    tags: ['Three.js', 'Cannon.js'],
    icon: Keyboard,
    left: 37.5,
    top: 58.5,
    width: 29.5,
    height: 17.5,
    dotPos: { left: 50, top: 50 },
    tooltipSide: 'top',
  },
  // 5. Rubik's Cube -> 3D Speedcube Solver
  {
    id: 'rubiks-cube',
    index: '05',
    targetPanelId: 'rubiks-cube', // renders RubiksCubeModal
    name: "Rubik's Cube",
    category: 'Puzzle',
    title: '3D Speedcube',
    subtitle: 'Interactive cube with Kociemba solver',
    description: 'Turn layers in 3D, scramble the cube, and run the two-phase solver.',
    tags: ['Three.js', 'Kociemba'],
    icon: Boxes,
    left: 46.5,
    top: 25.6,
    width: 6.8,
    height: 13.8,
    dotPos: { left: 50, top: 50 },
    tooltipSide: 'top',
  },
  // 6. Desk Globe -> Journey Timeline
  {
    id: 'globe',
    index: '07',
    targetPanelId: 'globe', // renders JourneyPanel
    name: 'Desk Globe',
    category: 'Timeline',
    title: 'Journey',
    subtitle: 'Hackathons, campus roles, and athletics',
    description: 'Key events across my computer science degree, CIT Coimbatore hackathon, esports, and track.',
    tags: ['CIT Hackathon', 'Class Rep', 'Esports', 'Athletics'],
    icon: Compass,
    left: 81.5,
    top: 6.3,
    width: 16.0,
    height: 31.9,
    dotPos: { left: 50, top: 48 },
    tooltipSide: 'bottom',
  },
  // 8. PS5 Controller -> Tech Stack Game
  {
    id: 'controller',
    index: '08',
    targetPanelId: 'basketball', // renders TechStackPanel
    name: 'PS5 Controller',
    category: 'Stack',
    title: 'Tech Stack Basketball',
    subtitle: 'Physics hoop game',
    description: 'Shoot basketballs into the hoop to flip through my tech stack.',
    tags: ['Three.js', 'Cannon.js'],
    icon: Gamepad2,
    left: 52.7,
    top: 40.3,
    width: 12.1,
    height: 14.0,
    dotPos: { left: 50, top: 50 },
    tooltipSide: 'top',
  },
  // 9. Spiral Notebook -> Developer Typing Challenge
  {
    id: 'notebook',
    index: '09',
    targetPanelId: 'notebook', // renders NotebookTypingPanel
    name: 'Notebook',
    category: 'Typing',
    title: 'Typing Test and Contact',
    subtitle: 'Speed test and quick links',
    description: 'Type code snippets on a mechanical keyboard sound engine.',
    tags: ['Typing', 'Contact'],
    icon: BookOpen,
    left: 80.9,
    top: 43.8,
    width: 17.2,
    height: 28.7,
    dotPos: { left: 50, top: 50 },
    tooltipSide: 'top',
  },
];

const DESK_IMAGE = '/images/DeskBgUpdated.png';

export const DeskWorkspace: React.FC<DeskWorkspaceProps> = ({ onBack }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const deskRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  // Hotspot & Panel State
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedPanel, setSelectedPanel] = useState<string | null>(null);
  const [clickedHotspotId, setClickedHotspotId] = useState<string | null>(null);
  const [deskSize, setDeskSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  // Subtle 2.5D cursor parallax on the desk container (desk photo + projected phone screen tilt together)
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 130, damping: 24, mass: 0.55 });
  const rotateY = useSpring(rawRotateY, { stiffness: 130, damping: 24, mass: 0.55 });

  useEffect(() => {
    const el = deskRef.current;
    if (!el) return;
    const syncSize = () => {
      setDeskSize({ w: el.clientWidth, h: el.clientHeight });
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    window.addEventListener('resize', syncSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncSize);
    };
  }, []);

  useEffect(() => {
    if (selectedPanel || prefersReducedMotion) {
      rawRotateX.set(0);
      rawRotateY.set(0);
    }
  }, [selectedPanel, prefersReducedMotion, rawRotateX, rawRotateY]);

  const handleDeskMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (selectedPanel || prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawRotateY.set(nx * 1.8);
    rawRotateX.set(-ny * 1.35);
  };

  const handleDeskMouseLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const playTactileClick = () => {
    try {
      const audio = new Audio('/assets/sounds/click-soft.mp3');
      audio.volume = 0.45;
      audio.play().catch(() => {});
    } catch {}
  };

  // URL Hash/Query listener for direct panel deep linking
  useEffect(() => {
    const checkTargetPanel = () => {
      const search = window.location.search;
      const match = search.match(/panel=([a-z-]+)/);
      if (match) {
        const id = match[1];
        if (id === 'keyboard' || id === 'basketball') setSelectedPanel('basketball');
        else if (id === 'rubiks-cube' || id === 'rubiks') setSelectedPanel('rubiks-cube');
        else if (id === 'projects' || id === 'monitor' || id === 'left-monitor') setSelectedPanel('projects');
        else if (id === 'laptop' || id === 'profile' || id === 'about' || id === 'macbook') setSelectedPanel('laptop');
        else if (id === 'notebook' || id === 'typing' || id === 'challenge') setSelectedPanel('notebook');
        else if (id === 'smartphone' || id === 'contact' || id === 'phone') setSelectedPanel('smartphone');
        else if (id === 'headphones' || id === 'audio' || id === 'sound') setSelectedPanel('ambient-sound');
        else if (id === 'globe' || id === 'journey') setSelectedPanel('globe');
      }
    };
    checkTargetPanel();
    window.addEventListener('popstate', checkTargetPanel);
    return () => window.removeEventListener('popstate', checkTargetPanel);
  }, []);

  // Keyboard navigation: Escape key closes active panel (unless typing inside form field)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') {
          (document.activeElement as HTMLElement | null)?.blur();
          return;
        }
        setSelectedPanel(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleHotspotClick = (hotspot: DeskHotspot) => {
    playTactileClick();
    setClickedHotspotId(hotspot.id);
    setTimeout(() => {
      setSelectedPanel(hotspot.targetPanelId);
      setClickedHotspotId(null);
    }, 120);
  };

  const handleClosePanel = () => {
    setSelectedPanel(null);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleDeskMouseMove}
      onMouseLeave={handleDeskMouseLeave}
      style={{ perspective: '1600px' }}
      className="relative h-screen w-screen overflow-hidden bg-black select-none"
    >
      {/* Top Navigation Bar: Plain Back Text Link with Arrow */}
      {selectedPanel !== 'notebook' &&
        selectedPanel !== 'smartphone' &&
        selectedPanel !== 'globe' && (
          <div className="absolute top-6 inset-x-6 sm:inset-x-8 z-[60] flex items-center justify-between pointer-events-none">
            <button
              type="button"
              onClick={selectedPanel ? handleClosePanel : onBack}
              className="pointer-events-auto group inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors duration-150 cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
              <span>Back</span>
            </button>
          </div>
        )}

      {/* =========================================================================
          FULLSCREEN DESK BACKGROUND & PRECISELY ALIGNED INTERACTIVE OBJECTS
          Locked aspect ratio math matches CSS object-cover without stretching or borders
          ========================================================================= */}
      <motion.div
        ref={deskRef}
        className="absolute left-1/2 top-1/2 overflow-hidden select-none will-change-transform"
        style={{
          width: 'max(100vw, calc(100vh * 2752 / 1536))',
          height: 'max(100vh, calc(100vw * 1536 / 2752))',
          x: '-50%',
          y: '-50%',
          rotateX,
          rotateY,
          scale: prefersReducedMotion || selectedPanel ? 1 : 1.032,
        }}
      >
        {/* Fullscreen Base Desk Image */}
        <Image
          src={DESK_IMAGE}
          alt="Interactive Desk Workspace Diorama"
          fill
          priority
          unoptimized
          className="object-cover w-full h-full select-none pointer-events-none"
          draggable={false}
        />

        {/* Live Perspective-Mapped iPhone Dynamic Island & Lock Screen Overlay */}
        <DeskLivePhoneScreen deskWidth={deskSize.w} deskHeight={deskSize.h} />

        {/* Clean Interactive Hotspots with Ambient Glow & Pure Name Typography */}
        {DESK_HOTSPOTS.map((hotspot) => {
          const isHovered = hoveredId === hotspot.id && !selectedPanel;
          const isClicked = clickedHotspotId === hotspot.id;

          return (
            <motion.div
              key={hotspot.id}
              id={`hotspot-${hotspot.id}`}
              role="button"
              tabIndex={0}
              aria-label={hotspot.name}
              whileTap={{ scale: 0.96 }}
              onClick={() => handleHotspotClick(hotspot)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleHotspotClick(hotspot);
                }
              }}
              onMouseEnter={() => !selectedPanel && setHoveredId(hotspot.id)}
              onMouseLeave={() => setHoveredId((curr) => (curr === hotspot.id ? null : curr))}
              style={{
                position: 'absolute',
                left: `${hotspot.left}%`,
                top: `${hotspot.top}%`,
                width: `${hotspot.width}%`,
                height: `${hotspot.height}%`,
                zIndex: isHovered ? 45 : 30,
                cursor: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cpolygon points='12,4 20,12 12,20 4,12' fill='none' stroke='%23000000' stroke-width='3'/%3E%3Cpolygon points='12,4 20,12 12,20 4,12' fill='none' stroke='%23ffffff' stroke-width='1.5'/%3E%3Ccircle cx='12' cy='12' r='2' fill='%23ffffff'/%3E%3C/svg%3E") 12 12, pointer`,
              }}
              className="group select-none flex items-center justify-center outline-none pointer-events-auto"
            >
              {/* Resting State: Minimalist 6px Precision Diamond Marker */}
              <div
                className={`absolute pointer-events-none transition-all duration-200 ease-out ${
                  isHovered ? 'opacity-0 scale-150' : 'opacity-80 group-hover:opacity-100 scale-100'
                }`}
                style={{
                  left: `${hotspot.dotPos.left}%`,
                  top: `${hotspot.dotPos.top}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <div className="relative flex items-center justify-center">
                  <span className="w-2 h-2 rotate-45 border border-white/80 bg-black/50 shadow-[0_0_8px_rgba(0,0,0,0.9)]" />
                </div>
              </div>

              {/* Hover Effect 1: Soft Optical Spotlight Centered on Object */}
              <AnimatePresence>
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{
                      left: `${hotspot.dotPos.left}%`,
                      top: `${hotspot.dotPos.top}%`,
                      width: 'min(125%, 300px)',
                      height: 'min(125%, 300px)',
                      background:
                        'radial-gradient(circle at center, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.03) 45%, transparent 72%)',
                      filter: 'blur(6px)',
                    }}
                  />
                )}
              </AnimatePresence>

              {/* Click Effect: Expanding Clean White Shockwave Pulse Ring */}
              {isClicked && (
                <motion.span
                  initial={{ scale: 0.85, opacity: 1 }}
                  animate={{ scale: 2.2, opacity: 0 }}
                  transition={{ duration: 0.32, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-2xl border-2 border-white pointer-events-none shadow-[0_0_30px_rgba(255,255,255,0.9)]"
                />
              )}

              {/* Hover Effect 2: Compact Boxless Object Name Typography */}
              <AnimatePresence>
                {isHovered && !selectedPanel && (
                  <motion.div
                    initial={{
                      opacity: 0,
                      y: hotspot.tooltipSide === 'bottom' ? -6 : 6,
                      scale: 0.96,
                    }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{
                      opacity: 0,
                      y: hotspot.tooltipSide === 'bottom' ? -4 : 4,
                      scale: 0.96,
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className={`absolute z-50 pointer-events-none select-none whitespace-nowrap ${
                      hotspot.left + hotspot.width > 85
                        ? 'right-20 sm:right-24'
                        : 'left-1/2 -translate-x-1/2'
                    } ${
                      hotspot.tooltipSide === 'center'
                        ? 'top-1/2 -translate-y-1/2'
                        : hotspot.tooltipSide === 'bottom'
                        ? 'top-[calc(100%+10px)]'
                        : 'bottom-[calc(100%+10px)]'
                    }`}
                  >
                    <span
                      className="block font-sans text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-white"
                      style={{
                        textShadow: '0 2px 14px rgba(0, 0, 0, 0.98), 0 1px 3px rgba(0, 0, 0, 0.95)',
                      }}
                    >
                      {hotspot.name}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Backdrop overlay when a panel is open */}
      <AnimatePresence>
        {selectedPanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClosePanel}
            className={`fixed inset-0 z-[45] cursor-pointer ${
              selectedPanel === 'ambient-sound' ? 'bg-black/90' : 'bg-[#0a0a0a]'
            }`}
          />
        )}
      </AnimatePresence>

      {/* Floating Panel View Modals */}
      <AnimatePresence>
        {selectedPanel && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.16, ease: 'easeOut' } }}
            transition={{
              type: 'spring',
              stiffness: 350,
              damping: 30,
            }}
            onClick={(e) => e.stopPropagation()}
            className={`fixed z-50 overflow-hidden flex flex-col ${
              selectedPanel === 'ambient-sound'
                ? 'inset-0 w-full h-full bg-black/90 border-0 shadow-none p-0 flex items-center justify-center'
                : 'inset-0 w-full h-full bg-[#0a0a0a] border-0 shadow-none p-0 overflow-hidden'
            }`}
          >
            {/* Active Panel Content */}
            <div className="flex-1 h-full w-full overflow-hidden flex items-center justify-center">
              {/* Studio Display -> Projects */}
              {selectedPanel === 'projects' && <ProjectsPanel onClose={handleClosePanel} />}
              {/* Laptop MacBook Pro -> Blue Character & Chat (AboutPanel) */}
              {selectedPanel === 'laptop' && <AboutPanel onClose={handleClosePanel} />}
              {/* Spiral Notebook -> Minimalist Developer Typing Challenge & Contact */}
              {selectedPanel === 'notebook' && <NotebookTypingPanel onClose={handleClosePanel} />}
              {/* Headphones -> Ambient Sound Slider Wheel (Just the slider with music labels) */}
              {selectedPanel === 'ambient-sound' && <AmbientSoundPanel onClose={handleClosePanel} />}
              {/* Keyboard -> Basketball Tech Stack */}
              {selectedPanel === 'basketball' && <TechStackPanel onClose={handleClosePanel} />}
              {/* Rubik's Cube -> 3D Speedcube Puzzle Game */}
              {selectedPanel === 'rubiks-cube' && <RubiksCubeModal onClose={handleClosePanel} />}
              {/* Smartphone -> Contact & Socials */}
              {selectedPanel === 'smartphone' && <ContactPanel onClose={handleClosePanel} />}
              {/* Desk Globe -> Journey Timeline */}
              {selectedPanel === 'globe' && <JourneyPanel onClose={handleClosePanel} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DeskWorkspace;
