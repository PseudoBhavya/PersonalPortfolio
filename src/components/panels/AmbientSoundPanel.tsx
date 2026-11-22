'use client';

import React from 'react';
import { X } from 'lucide-react';
import OptionWheel from '../OptionWheel';
import { useAudio, AUDIO_GENRES } from '@/context/AudioContext';

interface AmbientSoundPanelProps {
  onClose: () => void;
}

export const AmbientSoundPanel: React.FC<AmbientSoundPanelProps> = ({ onClose }) => {
  const { selectedIndex, playGenre } = useAudio();

  const handleSelectGenre = (index: number, item: string) => {
    playGenre(item, index);
  };

  return (
    <div className="relative w-full h-full min-h-[460px] sm:min-h-[520px] text-white flex flex-col justify-center items-center select-none overflow-hidden">
      {/* Top Right Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-50 p-2.5 rounded-full bg-zinc-900 border border-zinc-700/80 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all cursor-pointer shadow-lg active:scale-95"
        aria-label="Close sound selector"
        title="Close (Esc)"
      >
        <X className="w-4 h-4" />
      </button>

      {/* ReactBits OptionWheel Component */}
      <div className="w-full h-full relative flex-1 flex items-center justify-center">
        <OptionWheel
          items={AUDIO_GENRES}
          defaultSelected={selectedIndex >= 0 ? selectedIndex : 2}
          textColor="#a6a6a6"
          activeColor="#ffffff"
          side="left"
          fontSize={3}
          spacing={1.4}
          curve={1}
          tilt={6}
          blur={2}
          fade={0.25}
          smoothing={200}
          inset={80}
          loop={false}
          draggable
          soundUrl="/assets/sounds/click-soft.mp3"
          soundVolume={0.5}
          onChange={(index, item) => handleSelectGenre(index, item)}
        />
      </div>
    </div>
  );
};
