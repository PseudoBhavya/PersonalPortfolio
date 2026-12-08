'use client';

import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play } from 'lucide-react';
import { useAudio } from '@/context/AudioContext';
import { VinylNowPlaying, NowPlayingTrack } from './VinylNowPlaying';
import { playSoftClickSound } from '@/lib/utils';

export const GlobalAudioIndicator: React.FC = () => {
  const {
    tracks,
    currentGenre,
    currentTrackIndex,
    isPlaying,
    togglePlay,
    playTrack,
    seek,
  } = useAudio();

  const nowPlayingTracks: NowPlayingTrack[] = useMemo(
    () =>
      tracks.map((t) => ({
        title: t.title,
        artist: `${t.genre} · ${t.artist}`,
        duration: t.duration,
        artwork: t.artwork,
      })),
    [tracks]
  );

  const handleTrackChange = (nextIndex: number) => {
    if (nextIndex >= 0 && nextIndex < tracks.length) {
      playSoftClickSound(0.28);
      playTrack(nextIndex);
    }
  };

  const handleTogglePlay = () => {
    playSoftClickSound(0.32);
    togglePlay();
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
            <VinylNowPlaying
              tracks={nowPlayingTracks}
              defaultTrack={currentTrackIndex}
              isPlayingExternal={isPlaying}
              onTogglePlay={handleTogglePlay}
              onTrackChange={handleTrackChange}
              onSeek={seek}
              accent="#ffffff"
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
            onClick={handleTogglePlay}
            className="group flex items-center gap-4 pl-4 pr-1.5 py-1.5 rounded-full bg-black border border-zinc-800 hover:border-zinc-600 shadow-[0_16px_36px_rgba(0,0,0,0.85)] transition-all duration-150 cursor-pointer active:scale-[0.98]"
            title={`Play ${currentGenre}`}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleTogglePlay();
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
                handleTogglePlay();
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
