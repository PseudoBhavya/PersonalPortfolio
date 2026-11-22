'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

import { ProjectsPanel } from './panels/ProjectsPanel';
import { TechStackPanel } from './panels/TechStackPanel';
import { RubiksCubeModal } from './panels/RubiksCubeModal';
import { AboutPanel } from './panels/AboutPanel';
import { EducationPanel } from './panels/EducationPanel';
import { JourneyPanel } from './panels/JourneyPanel';
import { AmbientSoundPanel } from './panels/AmbientSoundPanel';
import { ContactPanel } from './panels/ContactPanel';

interface DeskWorkspaceProps {
  onBack: () => void;
}

export interface DeskObject {
  id: string;
  name: string;
  label: string;
  left: number;
  top: number;
  width: number;
  height: number;
  borderRadius?: string;
  tooltipPosition?: 'top' | 'bottom';
  panelSide: 'left' | 'right' | 'center';
}

export const DESK_OBJECTS: DeskObject[] = [
  {
    id: 'laptop',
    name: 'Laptop',
    label: 'My Projects',
    left: 0.0,
    top: 9.8,
    width: 35.3,
    height: 72.5,
    borderRadius: '20px',
    tooltipPosition: 'top',
    panelSide: 'right',
  },
  {
    id: 'rubiks-cube',
    name: "Rubik's Cube",
    label: 'Play With Me',
    left: 45.0,
    top: 25.5,
    width: 9.2,
    height: 15.5,
    borderRadius: '14px',
    tooltipPosition: 'top',
    panelSide: 'center',
  },
  {
    id: 'keyboard',
    name: 'Mechanical Keyboard',
    label: 'My Tech Stack',
    left: 36.0,
    top: 51.2,
    width: 31.5,
    height: 19.0,
    borderRadius: '12px',
    tooltipPosition: 'top',
    panelSide: 'right',
  },
  {
    id: 'notebook',
    name: 'Teal Notebook & Pen',
    label: 'About Me',
    left: 80.5,
    top: 44.5,
    width: 17.5,
    height: 35.5,
    borderRadius: '16px',
    tooltipPosition: 'top',
    panelSide: 'left',
  },
  {
    id: 'books',
    name: 'Stack of Books',
    label: 'Education & Certs',
    left: 64.0,
    top: 36.0,
    width: 15.0,
    height: 14.0,
    borderRadius: '12px',
    tooltipPosition: 'top',
    panelSide: 'left',
  },
  {
    id: 'globe',
    name: 'Desk Globe',
    label: 'My Journey',
    left: 80.5,
    top: 5.0,
    width: 18.0,
    height: 35.5,
    borderRadius: '50%',
    tooltipPosition: 'bottom',
    panelSide: 'left',
  },
  {
    id: 'headphones',
    name: 'Headphones',
    label: 'Ambient Sound',
    left: 62.0,
    top: 13.5,
    width: 16.2,
    height: 38.5,
    borderRadius: '28px',
    tooltipPosition: 'top',
    panelSide: 'left',
  },
  {
    id: 'smartphone',
    name: 'Smartphone',
    label: 'Socials & Contact',
    left: 82.0,
    top: 76.0,
    width: 15.0,
    height: 18.0,
    borderRadius: '12px',
    tooltipPosition: 'top',
    panelSide: 'left',
  },
];

const DESK_IMAGE = '/desk-bg.jpg';

export const DeskWorkspace: React.FC<DeskWorkspaceProps> = ({ onBack }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const search = window.location.search;
      const match = search.match(/panel=([a-z-]+)/);
      if (match) {
        const id = match[1] === 'book' ? 'notebook' : match[1];
        if (DESK_OBJECTS.some((o) => o.id === id)) {
          setSelectedId(id);
        }
      } else if (window.location.hash) {
        const rawHash = window.location.hash.replace('#', '');
        const hashId = rawHash === 'book' ? 'notebook' : rawHash;
        if (DESK_OBJECTS.some((o) => o.id === hashId)) {
          setSelectedId(hashId);
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const selectedObject = DESK_OBJECTS.find((o) => o.id === selectedId) || null;

  // Keyboard navigation: Escape key closes active panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectObject = (id: string) => {
    setSelectedId(id);
  };

  const handleClosePanel = () => {
    setSelectedId(null);
  };

  const renderActivePanel = () => {
    if (!selectedId) return null;
    switch (selectedId) {
      case 'laptop':
        return <ProjectsPanel onClose={handleClosePanel} />;
      case 'keyboard':
        return <TechStackPanel onClose={handleClosePanel} />;
      case 'rubiks-cube':
        return <RubiksCubeModal onClose={handleClosePanel} />;
      case 'notebook':
        return <AboutPanel onClose={handleClosePanel} />;
      case 'books':
        return <EducationPanel onClose={handleClosePanel} />;
      case 'globe':
        return <JourneyPanel onClose={handleClosePanel} />;
      case 'headphones':
        return <AmbientSoundPanel onClose={handleClosePanel} />;
      case 'smartphone':
        return <ContactPanel onClose={handleClosePanel} />;
      default:
        return null;
    }
  };

  // Calculate transform origin for click-to-zoom camera physics
  const zoomOriginX = selectedObject ? selectedObject.left + selectedObject.width / 2 : 50;
  const zoomOriginY = selectedObject ? selectedObject.top + selectedObject.height / 2 : 50;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black select-none flex items-center justify-center p-4 sm:p-6 md:p-8">
      {/* Subtle Ambient Radial Backlight behind the desk */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.03) 0%, rgba(0, 0, 0, 0.98) 75%)',
        }}
      />

      {/* Top Navigation Bar: Minimalist Back & Reset */}
      <div className="absolute top-6 inset-x-8 z-[60] flex items-center justify-between pointer-events-none">
        <motion.button
          onClick={selectedId ? handleClosePanel : onBack}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1 }}
          className="pointer-events-auto flex items-center gap-2.5 px-4 py-2 rounded-xl bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-700 hover:border-zinc-500 text-xs font-mono font-bold uppercase tracking-[0.18em] text-zinc-300 hover:text-white transition-all duration-200 cursor-pointer group shadow-2xl backdrop-blur-md active:scale-95"
          aria-label={selectedId ? 'Back to Desk' : 'Back to Hero'}
        >
          <ArrowLeft className="w-4 h-4 text-[#F2A33A] transition-transform duration-200 group-hover:-translate-x-1" />
          <span>{selectedId ? 'Back to Desk' : 'Back to Home'}</span>
        </motion.button>

        {selectedId && (
          <motion.button
            onClick={handleClosePanel}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto px-3 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400 hover:text-zinc-200 transition-colors shadow-lg"
          >
            Press ESC to close
          </motion.button>
        )}
      </div>

      {/* Reframed Minimalist Desk Canvas (Borderless, soft feathered edges) */}
      <motion.div
        className="relative overflow-hidden flex-shrink-0"
        style={{
          width: 'min(92vw, calc(82vh * 2752 / 1536))',
          height: 'min(82vh, calc(92vw * 1536 / 2752))',
          transformOrigin: `${zoomOriginX}% ${zoomOriginY}%`,
          WebkitMaskImage:
            'radial-gradient(ellipse at center, black 72%, transparent 100%)',
          maskImage:
            'radial-gradient(ellipse at center, black 72%, transparent 100%)',
        }}
        animate={{
          scale: selectedId ? 1.08 : 1.0,
        }}
        transition={{
          duration: 0.7,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {/* Base Desk Image: Clean and natural, never dimmed on hover to prevent cutouts */}
        <div
          className="absolute inset-0 transition-[filter] duration-300 ease-out"
          style={{
            filter: selectedId
              ? 'brightness(0.68) contrast(1.05)'
              : 'brightness(1.0)',
          }}
        >
          <Image
            src={DESK_IMAGE}
            alt="Desk Workspace"
            fill
            priority
            unoptimized
            sizes="(max-width: 1200px) 92vw, 1400px"
            className="object-cover select-none pointer-events-none"
            draggable={false}
          />
        </div>

        {/* Interactive Hotspots Layer */}
        {DESK_OBJECTS.map((obj) => {
          const isHovered = hoveredId === obj.id && !selectedId;
          const isSelected = selectedId === obj.id;

          return (
            <div
              key={obj.id}
              onClick={() => handleSelectObject(obj.id)}
              onMouseEnter={() => !selectedId && setHoveredId(obj.id)}
              onMouseLeave={() => setHoveredId((current) => (current === obj.id ? null : current))}
              style={{
                position: 'absolute',
                left: `${obj.left}%`,
                top: `${obj.top}%`,
                width: `${obj.width}%`,
                height: `${obj.height}%`,
                zIndex: isSelected ? 35 : isHovered ? 25 : 10,
              }}
              className="cursor-pointer group select-none"
            >
              {/* Organic Soft Spotlight Glow behind the Object (No hard rectangular boxes) */}
              <motion.div
                initial={false}
                animate={{
                  opacity: isSelected ? 0.7 : isHovered ? 0.45 : 0,
                  scale: isSelected ? 1.08 : isHovered ? 1.04 : 0.96,
                }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="absolute inset-[-10%] pointer-events-none rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(255, 255, 255, 0.12) 0%, transparent 70%)',
                  filter: 'blur(16px)',
                }}
              />

              {/* Minimalist Editorial Floating Label (No AI boxes/pill borders) */}
              <AnimatePresence>
                {isHovered && !selectedId && (
                  <motion.div
                    initial={{
                      opacity: 0,
                      y: obj.tooltipPosition === 'bottom' ? -4 : 4,
                    }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{
                      opacity: 0,
                      y: obj.tooltipPosition === 'bottom' ? -2 : 2,
                    }}
                    transition={{
                      duration: 0.2,
                      ease: 'easeOut',
                    }}
                    className={`absolute left-1/2 -translate-x-1/2 z-40 pointer-events-none flex flex-col items-center select-none ${
                      obj.tooltipPosition === 'bottom'
                        ? 'top-full mt-3'
                        : 'bottom-full mb-3'
                    }`}
                  >
                    <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/90 whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                      {obj.label}
                    </span>
                    <span className="w-5 h-px bg-white/40 mt-1" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </motion.div>

      {/* Backdrop overlay when a panel is open: clicking resets camera and closes panel */}
      <AnimatePresence>
        {selectedId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClosePanel}
            className="fixed inset-0 z-45 bg-black/70 cursor-pointer"
          />
        )}
      </AnimatePresence>

      {/* Floating Panel UI (All Centered, Solid Minimalist / Borderless for Laptop) */}
      <AnimatePresence>
        {selectedId && selectedObject && (
          <motion.div
            initial={
              typeof window !== 'undefined' && window.innerWidth < 768
                ? { y: '100%', opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            animate={
              typeof window !== 'undefined' && window.innerWidth < 768
                ? { y: 0, opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              typeof window !== 'undefined' && window.innerWidth < 768
                ? { y: '100%', opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            transition={{
              type: 'spring',
              stiffness: 350,
              damping: 30,
            }}
            onClick={(e) => e.stopPropagation()}
            className={`fixed z-50 overflow-hidden flex flex-col ${
              selectedObject.id === 'laptop' ||
              selectedObject.id === 'rubiks-cube' ||
              selectedObject.id === 'keyboard' ||
              selectedObject.id === 'notebook' ||
              selectedObject.id === 'books' ||
              selectedObject.id === 'book'
                ? 'inset-0 w-full h-full bg-transparent border-0 shadow-none p-0 overflow-hidden'
                : selectedObject.id === 'headphones'
                ? 'max-md:inset-0 max-md:w-full max-md:h-full md:left-1/2 md:-translate-x-1/2 md:top-1/2 md:-translate-y-1/2 md:w-[90vw] md:max-w-[760px] md:h-[75vh] md:max-h-[580px] bg-transparent border-0 shadow-none p-0'
                : 'max-md:bottom-0 max-md:inset-x-0 max-md:w-full max-md:max-h-[88vh] max-md:rounded-t-2xl max-md:p-5 md:left-1/2 md:-translate-x-1/2 md:top-1/2 md:-translate-y-1/2 md:w-[90vw] md:max-w-[620px] md:max-h-[82vh] md:rounded-2xl md:p-6 bg-[#09090b] border border-[#27272a] shadow-2xl'
            }`}
          >
            {/* Scrollable Panel Body */}
            <div
              className={`flex-1 ${
                selectedObject.id === 'laptop' ||
                selectedObject.id === 'headphones' ||
                selectedObject.id === 'rubiks-cube' ||
                selectedObject.id === 'keyboard' ||
                selectedObject.id === 'notebook' ||
                selectedObject.id === 'books' ||
                selectedObject.id === 'book'
                  ? 'h-full overflow-hidden'
                  : 'overflow-y-auto pr-1'
              }`}
            >
              {renderActivePanel()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
