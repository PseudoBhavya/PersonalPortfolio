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
    <div className="relative w-full h-full min-h-screen flex flex-col justify-center items-center text-white select-none overflow-hidden bg-transparent">
      {/* Pure 3D Slider with Music Labels (No box, no borders, no cards) */}
      <div className="w-full h-full max-w-4xl relative flex items-center justify-center">
        <OptionWheel
          items={AUDIO_GENRES}
          defaultSelected={selectedIndex >= 0 ? selectedIndex : 4}
          textColor="#71717a"
          activeColor="#f2a33a"
          side="left"
          fontSize={3.2}
          spacing={1.4}
          curve={1}
          tilt={6}
          blur={0}
          fade={0.25}
          smoothing={220}
          inset={80}
          loop={false}
          draggable
          soundUrl="/assets/sounds/click-soft.mp3"
          soundVolume={0.4}
          onChange={(index, item) => handleSelectGenre(index, item)}
        />
      </div>
    </div>
  );
};

export default AmbientSoundPanel;
