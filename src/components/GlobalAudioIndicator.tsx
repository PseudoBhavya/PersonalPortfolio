'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause } from 'lucide-react';
import { useAudio } from '@/context/AudioContext';

export const GlobalAudioIndicator: React.FC = () => {
  const { currentGenre, isPlaying, hasStarted, togglePlay } = useAudio();

  return (
    <AnimatePresence>
      {hasStarted && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.92 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 select-none pointer-events-auto"
        >
          <div
            onClick={togglePlay}
            className="group flex items-center gap-3 px-3.5 py-2 rounded-full bg-[#0c0d12]/90 hover:bg-[#14161f] border border-zinc-700/80 hover:border-zinc-500 shadow-2xl transition-all cursor-pointer backdrop-blur-md active:scale-95"
            title={`${isPlaying ? 'Pause' : 'Play'} ${currentGenre}`}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                togglePlay();
              }
            }}
          >
            {/* Animated Equalizer Wave Bars */}
            <div className="flex items-end justify-center gap-[3px] h-4 w-4">
              {[0.4, 0.9, 0.6, 1.0].map((scale, i) => (
                <motion.span
                  key={i}
                  animate={
                    isPlaying
                      ? {
                          height: ['20%', `${Math.round(scale * 100)}%`, '30%'],
                        }
                      : { height: '25%' }
                  }
                  transition={
                    isPlaying
                      ? {
                          duration: 0.6 + i * 0.15,
                          repeat: Infinity,
                          repeatType: 'reverse',
                          ease: 'easeInOut',
                        }
                      : { duration: 0.2 }
                  }
                  className={`w-[2.5px] rounded-full transition-colors ${
                    isPlaying ? 'bg-amber-400' : 'bg-zinc-500'
                  }`}
                />
              ))}
            </div>

            {/* Current Genre Name */}
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-300 group-hover:text-white transition-colors">
              <span>{currentGenre}</span>
            </div>

            {/* Play/Pause Circular Icon Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
              className="w-7 h-7 rounded-full bg-white text-black hover:bg-zinc-200 flex items-center justify-center transition-all cursor-pointer shadow-md"
              aria-label={isPlaying ? 'Pause music' : 'Play music'}
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
