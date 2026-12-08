'use client';

import React from 'react';
import { ArrowRight, Disc3, Volume2 } from 'lucide-react';
import OptionWheel from './OptionWheel';
import { useAudio, AUDIO_GENRES } from '@/context/AudioContext';
import { playSoftClickSound, SELECT_SOUND_URL } from '@/lib/utils';

interface AmbientSoundPanelProps {
  onClose?: () => void;
}

export const AmbientSoundPanel: React.FC<AmbientSoundPanelProps> = () => {
  const {
    selectedIndex,
    currentGenre,
    currentGenreInfo,
    currentTrack,
    isPlaying,
    playGenre,
    playTrack,
  } = useAudio();

  const handleSelectGenre = (index: number, item: string) => {
    playGenre(item, index);
  };

  const handleSelectTrack = (trackId: string) => {
    playSoftClickSound(0.32);
    playTrack(trackId);
  };

  const handleJumpRelated = (genreName: string) => {
    const idx = AUDIO_GENRES.indexOf(genreName);
    if (idx !== -1) {
      playSoftClickSound(0.35);
      playGenre(genreName, idx);
    }
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="relative w-full h-full min-h-screen flex flex-col md:flex-row justify-start md:justify-center items-center text-white select-none overflow-y-auto md:overflow-hidden bg-transparent pt-12 md:pt-0 px-4 md:px-10">
      {/* 3D Wheel Selector on Left (Clean borderless presentation with smooth edge fade) */}
      <div className="w-full md:w-1/2 h-[30vh] min-h-[210px] md:h-screen relative flex items-center justify-center shrink-0 [mask-image:linear-gradient(to_bottom,transparent_0%,black_18%,black_82%,transparent_100%)]">
        <OptionWheel
          items={AUDIO_GENRES}
          defaultSelected={selectedIndex >= 0 ? selectedIndex : 0}
          textColor="#71717a"
          activeColor="#f2a33a"
          side="left"
          fontSize={2.6}
          spacing={1.35}
          curve={1}
          tilt={6}
          blur={0}
          fade={0.22}
          minOpacity={0.08}
          smoothing={140}
          inset={56}
          loop={false}
          draggable
          soundUrl={SELECT_SOUND_URL}
          soundVolume={0.38}
          onChange={(index, item) => handleSelectGenre(index, item)}
        />
      </div>

      {/* Right-side Track & Related Genre Selector (Solid surface, zero glass/blur) */}
      <div className="w-full md:w-1/2 max-w-md flex flex-col justify-center gap-3.5 md:gap-5 px-2 sm:px-4 pb-44 md:pb-0 md:pl-8 pointer-events-auto">
        <div className="space-y-2 border-l-2 border-[#f2a33a] pl-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-400">
            {currentGenreInfo.family} · {AUDIO_GENRES.length} Genres
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {currentGenre}
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {currentGenreInfo.description}
          </p>
        </div>

        {/* Genre Tracks */}
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
            Tracks in {currentGenre}
          </p>
          <div className="flex flex-col gap-2">
            {currentGenreInfo.tracks.map((track, idx) => {
              const active = track.id === currentTrack.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handleSelectTrack(track.id)}
                  className={`group flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#121318] border-[#f2a33a] text-white'
                      : 'bg-[#0a0b0e] border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-zinc-500 w-5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {track.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate">
                        {track.artist}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      {formatDuration(track.duration)}
                    </span>
                    {active ? (
                      isPlaying ? (
                        <Volume2 className="w-4 h-4 text-[#f2a33a]" />
                      ) : (
                        <Disc3 className="w-4 h-4 text-[#f2a33a]" />
                      )
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Related Genres */}
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
            Related Genres
          </p>
          <div className="flex flex-wrap gap-2">
            {currentGenreInfo.related.map((rel) => (
              <button
                key={rel}
                type="button"
                onClick={() => handleJumpRelated(rel)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0e1015] border border-zinc-800 hover:border-[#f2a33a] text-xs font-mono text-zinc-200 hover:text-[#f2a33a] transition-colors cursor-pointer"
              >
                <span>{rel}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AmbientSoundPanel;
