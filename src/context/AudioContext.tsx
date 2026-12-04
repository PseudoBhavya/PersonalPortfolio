'use client';

import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
} from 'react';

export const GENRE_TRACKS: Record<string, string> = {
  Ambient: '/assets/audio/ambient.mp3',
  House: '/assets/audio/house.mp3',
  Techno: '/assets/audio/techno.mp3',
  Jazz: '/assets/audio/jazz.mp3',
  'Lo-Fi': '/assets/audio/lo-fi.mp3',
  Synthwave: '/assets/audio/synthwave.mp3',
};

export const AUDIO_GENRES = [
  'Ambient',
  'House',
  'Techno',
  'Jazz',
  'Lo-Fi',
  'Synthwave',
];

interface AudioContextValue {
  genres: string[];
  currentGenre: string;
  selectedIndex: number;
  isPlaying: boolean;
  hasStarted: boolean;
  isMuted: boolean;
  playGenre: (genre: string, index?: number) => void;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  setMuted: (muted: boolean) => void;
  toggleMute: () => void;
}

const AudioContext = createContext<AudioContextValue | null>(null);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [currentGenre, setCurrentGenre] = useState<string>('House');
  const [selectedIndex, setSelectedIndex] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [isMuted, setIsMutedState] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef<boolean>(false);

  const stopCurrentAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
  }, []);

  const playGenre = useCallback(
    (genre: string, index?: number) => {
      stopCurrentAudio();
      const trackUrl = GENRE_TRACKS[genre] || GENRE_TRACKS.Techno;
      const audio = new Audio(trackUrl);
      audio.loop = true;
      audio.volume = 0.55;
      audio.muted = mutedRef.current;
      audioRef.current = audio;

      setCurrentGenre(genre);
      if (typeof index === 'number') {
        setSelectedIndex(index);
      } else {
        const found = AUDIO_GENRES.indexOf(genre);
        if (found !== -1) setSelectedIndex(found);
      }

      setHasStarted(true);

      audio
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          // Autoplay policy fallback
          setIsPlaying(false);
        });

      audio.onplay = () => setIsPlaying(true);
      audio.onpause = () => setIsPlaying(false);
    },
    [stopCurrentAudio]
  );

  const togglePlay = useCallback(() => {
    if (!audioRef.current) {
      playGenre(currentGenre, selectedIndex);
      return;
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [isPlaying, currentGenre, selectedIndex, playGenre]);

  const pause = useCallback(() => {
    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [isPlaying]);

  const resume = useCallback(() => {
    if (audioRef.current && !isPlaying) {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => { });
    } else if (!audioRef.current) {
      playGenre(currentGenre, selectedIndex);
    }
  }, [isPlaying, currentGenre, selectedIndex, playGenre]);

  const setMuted = useCallback((muted: boolean) => {
    mutedRef.current = muted;
    setIsMutedState(muted);
    if (audioRef.current) {
      audioRef.current.muted = muted;
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted(!mutedRef.current);
  }, [setMuted]);

  useEffect(() => {
    return () => {
      stopCurrentAudio();
    };
  }, [stopCurrentAudio]);

  return (
    <AudioContext.Provider
      value={{
        genres: AUDIO_GENRES,
        currentGenre,
        selectedIndex,
        isPlaying,
        hasStarted,
        isMuted,
        playGenre,
        togglePlay,
        pause,
        resume,
        setMuted,
        toggleMute,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return ctx;
};
