'use client';

import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import LightTunnel from './LightTunnel';
import { DitherVeil } from './DitherVeil';

interface HeroSectionProps {
  veilImageSrc?: string;
  onEnterWorkspace?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  veilImageSrc = '/veil-image.jpg',
  onEnterWorkspace,
}) => {
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    if (!onEnterWorkspace) return;

    let triggered = false;
    const triggerEnter = () => {
      if (!triggered) {
        triggered = true;
        onEnterWorkspace();
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY > 30) {
        triggerEnter();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchStartY.current = e.touches[0].clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStartY.current !== null) {
        const deltaY = touchStartY.current - e.touches[0].clientY;
        if (deltaY > 50) {
          triggerEnter();
        }
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, [onEnterWorkspace]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black select-none flex items-center justify-center">
      {/* =========================================================================
          LAYER 1 (z-0 — Light Tunnel Animated Background)
          ========================================================================= */}
      <div className="fixed inset-0 z-0 pointer-events-auto">
        <LightTunnel
          cableColor="#ffffff"
          pulseColor="#ffffff"
          cableCount={56}
          pulseDensity={0.5}
          flowDirection="inward"
          mouseInteraction
          clickSurge
          tunnelColor="#ffffff"
          tunnelOpacity={0}
          speed={0.1}
          pulseSpeed={2}
          pulseLength={0.28}
          pulseBlend={0.6}
          pulseWidth={1}
          thickness={0.35}
          rimWidth={0.15}
          waviness={0.3}
          sway={0.5}
          bend={0.4}
          glow={1}
          size={1}
          fadeNear={0.5}
          fadeFar={2}
          brightness={1}
          colorVariance
          grain={false}
          mouseStrength={0.1}
          intro
          lightMode={false}
        />
      </div>

      {/* =========================================================================
          LAYER 2 & 3 — Centered Composition
          - 1. "WELCOME TO MY DIGITAL WORKSPACE" on top of the face component
          - 2. Face Component (unobstructed centerpiece)
          - 3. "Bhavya Pandey" & "Full Stack Developer" under the face component
          - 4. "Enter Workspace" button
          ========================================================================= */}
      <div className="relative z-10 flex flex-col items-center justify-center pointer-events-none p-4">
        {/* Soft radial backdrop to preserve contrast and legibility */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.2) 50%, transparent 80%)',
          }}
        />

        {/* 1. On top of the face component */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="relative z-20 font-mono text-[10px] md:text-xs uppercase tracking-[0.28em] text-[#a1a1aa] mb-3 text-center whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
        >
          WELCOME TO MY DIGITAL WORKSPACE
        </motion.p>

        {/* 2. The Face Component (Unobstructed Centerpiece) */}
        <div className="relative w-[240px] h-[300px] md:w-[280px] md:h-[340px] flex items-center justify-center my-1">
          <div
            className="absolute inset-0 overflow-hidden bg-transparent pointer-events-auto"
            style={{
              WebkitMaskImage: 'radial-gradient(ellipse at center, black 55%, transparent 80%)',
              maskImage: 'radial-gradient(ellipse at center, black 55%, transparent 80%)',
            }}
          >
            <DitherVeil
              src={veilImageSrc}
              pattern="floyd"
              pixelSize={2}
              inkColor="#000000"
              paperColor="#f4f4f5"
              rimColor="#ffffff"
              rim={0.015}
              revealRadius={140}
              softness={0.6}
              linger={0.9}
              fit="cover"
              palette="duotone"
              levels={2}
              contrast={1.25}
              brightness={0.02}
              clickBurst={true}
              wander={false}
            />
          </div>
        </div>

        {/* 3. Name & Designation under the face component */}
        <div className="relative z-20 flex flex-col items-center justify-center text-center mt-2 pointer-events-none">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-[#ffffff] whitespace-nowrap drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]"
          >
            Bhavya Pandey
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="text-sm md:text-base font-normal tracking-wide text-[#d4d4d8] mt-1.5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]"
          >
            Full Stack Developer
          </motion.p>
        </div>

        {/* 4. Shifted under the component and name */}
        {onEnterWorkspace && (
          <motion.button
            onClick={onEnterWorkspace}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            className="relative z-20 pointer-events-auto mt-5 flex items-center gap-2 bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/15 text-xs uppercase tracking-[0.2em] text-zinc-200 hover:text-white hover:border-white/25 px-5 py-2.5 rounded-full transition-all duration-300 active:scale-95 group cursor-pointer shadow-lg"
            aria-label="Enter Workspace"
          >
            <span>Enter Workspace</span>
            <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
          </motion.button>
        )}
      </div>
    </div>
  );
};
