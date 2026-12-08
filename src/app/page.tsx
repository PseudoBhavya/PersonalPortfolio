'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { HeroSection } from '@/components/hero/HeroSection';
import { AudioProvider } from '@/context/AudioContext';
import { GlobalAudioIndicator } from '@/components/audio/GlobalAudioIndicator';

const DeskWorkspace = dynamic(() => import('@/components/desk/DeskWorkspace'), {
  ssr: false,
});

export default function Home() {
  // Default to the landing screen with the new interactive sky/stars video & Galactrex pull cord
  const [view, setView] = useState<'hero' | 'workspace'>('hero');

  React.useEffect(() => {
    const checkTargetView = () => {
      const search = window.location.search;
      if (
        search.includes('view=workspace') ||
        search.includes('panel=') ||
        window.location.hash === '#workspace' ||
        window.location.hash === '#desk' ||
        window.location.hash === '#laptop'
      ) {
        setView('workspace');
      } else if (
        search.includes('view=hero') ||
        window.location.hash === '#hero' ||
        window.location.hash === '#intro'
      ) {
        setView('hero');
      }
    };

    window.addEventListener('hashchange', checkTargetView);
    const timer = setTimeout(checkTargetView, 0);
    return () => {
      window.removeEventListener('hashchange', checkTargetView);
      clearTimeout(timer);
    };
  }, []);

  return (
    <AudioProvider>
      <main className="relative h-screen w-screen overflow-hidden bg-[#0a0a0a] text-white selection:bg-white selection:text-black">
        <AnimatePresence mode="wait" initial={false}>
          {view === 'hero' ? (
            <motion.div
              key="hero"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1.0 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 h-screen w-screen overflow-hidden bg-black"
            >
              <HeroSection
                onEnterWorkspace={() => setView('workspace')}
              />
            </motion.div>
          ) : (
            <motion.div
              key="workspace"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 h-screen w-screen overflow-hidden bg-[#0a0a0a]"
            >
              <DeskWorkspace onBack={() => setView('hero')} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Floating Audio Indicator & Play/Pause */}
        <GlobalAudioIndicator />
      </main>
    </AudioProvider>
  );
}
