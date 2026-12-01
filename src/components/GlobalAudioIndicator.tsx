'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play } from 'lucide-react';
import { useAudio, AUDIO_GENRES } from '@/context/AudioContext';
import { NowPlaying, NowPlayingTrack } from '@/components/kokonutui/liquid-glass-card';

const AUDIO_TRACKS: NowPlayingTrack[] = [
  { title: "Ambient Flow", artist: "Atmospheric Soundscape", duration: 180, artwork: 0 },
  { title: "House Groove", artist: "Deep Session", duration: 210, artwork: 1 },
  { title: "Techno Pulse", artist: "Cybernetic Sound", duration: 240, artwork: 2 },
  { title: "Smooth Jazz", artist: "Midnight Brass", duration: 195, artwork: 0 },
  { title: "Lo-Fi Study", artist: "Bhavya Chill", duration: 165, artwork: 1 },
  { title: "Synthwave Grid", artist: "80s Neon Drive", duration: 225, artwork: 2 },
];

export const GlobalAudioIndicator: React.FC = () => {
  const { currentGenre, selectedIndex, isPlaying, togglePlay, playGenre } = useAudio();

  const currentTrackIndex = selectedIndex >= 0 && selectedIndex < AUDIO_TRACKS.length ? selectedIndex : 1;

  const handleTrackChange = (nextIndex: number) => {
    if (nextIndex >= 0 && nextIndex < AUDIO_GENRES.length) {
      playGenre(AUDIO_GENRES[nextIndex], nextIndex);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 select-none pointer-events-auto">
      <AnimatePresence mode="wait">
        {isPlaying ? (
          /* Expanded Black & White Now Playing Vinyl Card (shown exclusively when music is playing) */
          <motion.div
            key="now-playing-card"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="relative w-[240px] sm:w-[255px] shrink-0"
          >
            <NowPlaying
              tracks={AUDIO_TRACKS}
              defaultTrack={currentTrackIndex}
              isPlayingExternal={isPlaying}
              onTogglePlay={togglePlay}
              onTrackChange={handleTrackChange}
              accent="#ffffff"
              glassEffect={false}
              compact={true}
            />
          </motion.div>
        ) : (
          /* Minimalist Black & White Play Pill (shown only when paused/stopped) */
          <motion.div
            key="capsule-pill"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onClick={togglePlay}
            className="group flex items-center gap-4 pl-4 pr-1.5 py-1.5 rounded-full bg-black border border-zinc-800 hover:border-zinc-600 shadow-[0_16px_36px_rgba(0,0,0,0.85)] transition-all duration-150 cursor-pointer active:scale-[0.98]"
            title={`Play ${currentGenre}`}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                togglePlay();
              }
            }}
          >
            {/* Resting Equalizer Dots */}
            <div className="flex items-center gap-[3px] h-3.5">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="w-[2.5px] h-[5px] rounded-full bg-zinc-500 group-hover:bg-zinc-300 transition-colors"
                />
              ))}
            </div>

            {/* Current Genre Name */}
            <div className="flex items-center font-mono text-xs sm:text-[13px] font-bold uppercase tracking-[0.22em] text-white">
              <span>{currentGenre}</span>
            </div>

            {/* Crisp White Play Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer bg-white text-black hover:bg-zinc-200 active:scale-95"
              aria-label="Play music"
            >
              <Play className="w-3.5 h-3.5 fill-black text-black ml-0.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GlobalAudioIndicator;
