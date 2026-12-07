'use client';

import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  AUDIO_GENRES,
  ALL_MUSIC_TRACKS,
  MUSIC_GENRES,
  getGenreDefinition,
  type GenreDefinition,
  type MusicTrack,
} from '@/data/musicCatalog';

export { AUDIO_GENRES, ALL_MUSIC_TRACKS, MUSIC_GENRES };
export type { GenreDefinition, MusicTrack };

export const GENRE_TRACKS: Record<string, string> = Object.fromEntries(
  MUSIC_GENRES.map((g) => [g.name, g.tracks[0].url])
);

const DEFAULT_GENRE = 'House';
const DEFAULT_GENRE_INDEX = Math.max(0, AUDIO_GENRES.indexOf(DEFAULT_GENRE));
const DEFAULT_TRACK_INDEX = Math.max(
  0,
  ALL_MUSIC_TRACKS.findIndex((t) => t.genre === DEFAULT_GENRE)
);

interface AudioContextValue {
  genres: string[];
  tracks: MusicTrack[];
  currentGenre: string;
  currentGenreInfo: GenreDefinition;
  currentTrack: MusicTrack;
  currentTrackIndex: number;
  selectedIndex: number;
  isPlaying: boolean;
  hasStarted: boolean;
  isMuted: boolean;
  playGenre: (genre: string, index?: number) => void;
  playTrack: (trackOrIndex: string | number) => void;
  seek: (seconds: number) => void;
  getPlaybackTime: () => number;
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
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(DEFAULT_TRACK_INDEX);
  const [selectedIndex, setSelectedIndex] = useState<number>(DEFAULT_GENRE_INDEX);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [isMuted, setIsMutedState] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef<boolean>(false);

  const currentTrack = ALL_MUSIC_TRACKS[currentTrackIndex] ?? ALL_MUSIC_TRACKS[0];
  const currentGenre = currentTrack.genre;
  const currentGenreInfo = useMemo(
    () => getGenreDefinition(currentGenre),
    [currentGenre]
  );

  const stopCurrentAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
  }, []);

  const startTrackAtIndex = useCallback(
    (trackIdx: number, explicitGenreIndex?: number) => {
      const normalized =
        ((trackIdx % ALL_MUSIC_TRACKS.length) + ALL_MUSIC_TRACKS.length) %
        ALL_MUSIC_TRACKS.length;
      const track = ALL_MUSIC_TRACKS[normalized];
      if (!track) return;

      stopCurrentAudio();

      const audio = new Audio(track.url);
      audio.loop = true;
      audio.volume = 0.55;
      audio.muted = mutedRef.current;
      audioRef.current = audio;

      setCurrentTrackIndex(normalized);
      if (typeof explicitGenreIndex === 'number' && explicitGenreIndex >= 0) {
        setSelectedIndex(explicitGenreIndex);
      } else {
        const gIdx = AUDIO_GENRES.indexOf(track.genre);
        if (gIdx !== -1) setSelectedIndex(gIdx);
      }

      setHasStarted(true);

      audio
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
        });

      audio.onplay = () => setIsPlaying(true);
      audio.onpause = () => setIsPlaying(false);
    },
    [stopCurrentAudio]
  );

  const playGenre = useCallback(
    (genre: string, index?: number) => {
      const idx = ALL_MUSIC_TRACKS.findIndex((t) => t.genre === genre);
      startTrackAtIndex(idx !== -1 ? idx : 0, index);
    },
    [startTrackAtIndex]
  );

  const playTrack = useCallback(
    (trackOrIndex: string | number) => {
      const idx =
        typeof trackOrIndex === 'number'
          ? trackOrIndex
          : ALL_MUSIC_TRACKS.findIndex((t) => t.id === trackOrIndex);
      if (idx !== -1) {
        startTrackAtIndex(idx);
      }
    },
    [startTrackAtIndex]
  );

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : Infinity;
    audio.currentTime = Math.min(Math.max(0, seconds), duration);
  }, []);

  const getPlaybackTime = useCallback(() => {
    return audioRef.current?.currentTime ?? 0;
  }, []);

  const togglePlay = useCallback(() => {
    if (!audioRef.current) {
      startTrackAtIndex(currentTrackIndex, selectedIndex);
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
  }, [isPlaying, currentTrackIndex, selectedIndex, startTrackAtIndex]);

  const pause = useCallback(() => {
    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [isPlaying]);

  const resume = useCallback(() => {
    if (audioRef.current && !isPlaying) {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else if (!audioRef.current) {
      startTrackAtIndex(currentTrackIndex, selectedIndex);
    }
  }, [isPlaying, currentTrackIndex, selectedIndex, startTrackAtIndex]);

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
        tracks: ALL_MUSIC_TRACKS,
        currentGenre,
        currentGenreInfo,
        currentTrack,
        currentTrackIndex,
        selectedIndex,
        isPlaying,
        hasStarted,
        isMuted,
        playGenre,
        playTrack,
        seek,
        getPlaybackTime,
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
