'use client';

/*
 * Galactrex UI Originals: Pull Cord (Enhanced Ultra-Responsive Physics & Tactile Click)
 * Reference: https://galactrex.com/ui/#originals/pull-cord
 * A light-switch cord you tug or click to flip the theme.
 */

import React, { useRef, type ReactNode } from 'react';
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
  useReducedMotion,
} from 'framer-motion';

export type PullCordProps = {
  /** called once per pull past the threshold or on click */
  onPull: () => void;
  /** what a pull does, for assistive tech, e.g. "Switch to dark theme" */
  label?: string;
  /** resting cord length in px */
  length?: number;
  /** how far past rest, in px, counts as a pull */
  threshold?: number;
  /** the handle; defaults to a small bead */
  handle?: ReactNode;
  className?: string;
};

// Realistic physical mechanical switch sound synthesized via Web Audio API
function playSwitchClick() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(650, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.035);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.04);
  } catch {
    // Ignore audio permission or context errors
  }
}

/**
 * A responsive light-switch cord that hangs from the top of the screen.
 * - Click or tap: Tugs down smoothly and flips the theme.
 * - Drag down: Pulls realistically with flexible rope physics and flips on pull or release.
 * - Space / Enter: Key accessible.
 */
export function PullCord({
  onPull,
  label = 'Switch theme',
  length = 160,
  threshold = 55,
  handle,
  className = '',
}: PullCordProps) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const pulled = useRef(false);
  const dragDistance = useRef(0);

  // Geometric center of the 400px container
  const ANCHOR_X = 200;

  // Cord tip terminates directly at the exact center of the bead (never disconnects)
  const tipX = useTransform(x, (v) => ANCHOR_X + v);
  const tipY = useTransform(y, (v) => length + v);

  // Midpoint with natural inertial rope sway
  const bendX = useTransform(x, (v) => ANCHOR_X + v * 0.4);
  const bendY = useTransform(y, (v) => (length + v) * 0.5);

  const path = useMotionTemplate`M ${ANCHOR_X} 0 Q ${bendX} ${bendY} ${tipX} ${tipY}`;

  // Fluid, playful spring release with natural oscillation
  const release = () => {
    const spring = {
      type: 'spring' as const,
      stiffness: 160,
      damping: reduced ? 30 : 11,
      mass: 0.8,
    };
    animate(x, 0, spring);
    animate(y, 0, spring);
    setTimeout(() => {
      pulled.current = false;
    }, 200);
  };

  const triggerToggle = () => {
    playSwitchClick();
    onPull();
  };

  const handleDrag = () => {
    const currentY = y.get();
    if (currentY > dragDistance.current) {
      dragDistance.current = currentY;
    }
    if (!pulled.current && currentY >= threshold) {
      pulled.current = true;
      triggerToggle();
    }
  };

  const handleDragEnd = () => {
    // If pulled down significantly (past 75% of threshold) but released before check
    if (!pulled.current && (y.get() >= threshold * 0.75 || dragDistance.current >= threshold * 0.75)) {
      pulled.current = true;
      triggerToggle();
    }
    release();
  };

  const tug = () => {
    pulled.current = false;
    if (reduced) {
      triggerToggle();
      return;
    }
    // Animated tactile tug downwards and snap back
    animate(y, threshold + 20, {
      duration: 0.16,
      ease: 'easeIn',
      onComplete: () => {
        triggerToggle();
        release();
      },
    });
  };

  return (
    <div
      className={`relative inline-block select-none pointer-events-auto ${className}`}
      style={{
        width: '400px',
        height: length + 240,
        overflow: 'visible',
      }}
    >
      {/* SVG Canvas for the Flexible Cord */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-0"
        style={{ overflow: 'visible' }}
      >
        {/* Subtle drop shadow behind cord */}
        <motion.path
          d={path}
          fill="none"
          stroke="rgba(0, 0, 0, 0.55)"
          strokeWidth={3.5}
          strokeLinecap="round"
          className="translate-y-0.5"
        />

        {/* Main cord line */}
        <motion.path
          d={path}
          fill="none"
          stroke="rgba(255, 255, 255, 0.95)"
          strokeWidth={2}
          strokeLinecap="round"
        />

        {/* Tiny Flush Ceiling Mounting Anchor */}
        <circle cx={ANCHOR_X} cy={1.5} r={3} fill="#ffffff" opacity={0.95} />
      </svg>

      {/* Interactive Draggable & Clickable Bead Handle */}
      {/* Generous 56px touch target so clicks and drags never miss */}
      <motion.button
        type="button"
        aria-label={label}
        drag
        dragMomentum={false}
        dragConstraints={{
          left: -180,
          right: 180,
          top: -10,
          bottom: threshold + 100,
        }}
        dragElastic={0.25}
        whileHover={{ scale: 1.14 }}
        whileTap={{ scale: 0.92 }}
        onDragStart={() => {
          pulled.current = false;
          dragDistance.current = 0;
        }}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        onClick={() => {
          // If the interaction was a click (not a long drag), execute instant tug
          if (dragDistance.current < 15) {
            tug();
          }
          dragDistance.current = 0;
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            tug();
          }
        }}
        style={{
          x,
          y,
          // Center the 56px button exactly over the cord end
          top: length - 28,
          left: ANCHOR_X - 28,
        }}
        className="group absolute z-20 size-[56px] cursor-grab touch-none flex items-center justify-center outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-white"
      >
        {handle ?? (
          <div className="relative flex items-center justify-center pointer-events-none">
            {/* Subtle glow on hover */}
            <span
              className="absolute size-[32px] rounded-full bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 blur-sm"
              aria-hidden="true"
            />
            {/* Visual Bead Ring */}
            <span
              aria-hidden="true"
              className="relative block size-[24px] rounded-full border-2 border-white bg-zinc-950/80 shadow-[0_2px_12px_rgba(0,0,0,0.9)] backdrop-blur-sm transition-all duration-150 group-hover:border-white group-hover:shadow-[0_0_15px_rgba(255,255,255,0.6)]"
            />
          </div>
        )}
      </motion.button>
    </div>
  );
}

export default PullCord;
