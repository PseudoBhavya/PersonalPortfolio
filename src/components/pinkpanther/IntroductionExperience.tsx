'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  Volume2,
  VolumeX,
  ExternalLink,
  X,
} from 'lucide-react';
import { GithubIcon } from '../icons/GithubIcon';
import { INTRODUCTION_CHAPTERS } from './bhavyaKnowledge';
import type { LookTargetInput, NamedLookTarget } from './CharacterInteractionController';
import { BHAVYA_EMAIL } from '../contact/bhavyaProfileData';

interface IntroductionExperienceProps {
  registerLookTarget: (name: NamedLookTarget, el: HTMLElement | null) => void;
  setIntroClickHook: (handler: (() => void) | null) => void;
  onExit: () => void;
  onStartIntroNod: () => void;
  onChapterChange?: (chapterId: string) => void;
  onIntroEnd?: () => void;
  onStartSpeaking: () => void;
  onStopSpeaking: () => void;
  onSpeechEnergy: (energy: number) => void;
  onHoverItem: (target: LookTargetInput) => void;
  onLeaveItem: () => void;
  onProjectClick: (target?: LookTargetInput) => void;
  onLinkClick: (target?: LookTargetInput) => void;
}

/**
 * Guided introduction chapters synchronized with Pink Panther's responding/proud/approving states
 * plus an exposed click hook (`setIntroClickHook`) for interactive click reactions during tour playback.
 */
export const IntroductionExperience: React.FC<IntroductionExperienceProps> = ({
  registerLookTarget,
  setIntroClickHook,
  onExit,
  onStartIntroNod,
  onChapterChange,
  onIntroEnd,
  onStartSpeaking,
  onStopSpeaking,
  onSpeechEnergy,
  onHoverItem,
  onLeaveItem,
  onProjectClick,
  onLinkClick,
}) => {
  const [chapterIndex, setChapterIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const projectPanelRef = useRef<HTMLDivElement | null>(null);
  const projectLinksRef = useRef<HTMLDivElement | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const selectedVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const introStartedRef = useRef(false);

  const chapter = INTRODUCTION_CHAPTERS[chapterIndex] ?? INTRODUCTION_CHAPTERS[0];
  const totalChapters = INTRODUCTION_CHAPTERS.length;

  const stopPlaybackResources = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (pulseTimerRef.current !== null) {
      window.clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis cancel exceptions
      }
    }
    onSpeechEnergy(0);
  }, [onSpeechEnergy]);

  useEffect(() => {
    registerLookTarget('projectPanel', projectPanelRef.current);
    registerLookTarget('projectLinks', projectLinksRef.current);
    onChapterChange?.(chapter.id);
    return () => {
      registerLookTarget('projectPanel', null);
      registerLookTarget('projectLinks', null);
    };
  }, [chapter.id, chapterIndex, onChapterChange, registerLookTarget]);

  // Expose interactive hook if visitor clicks Pink Panther while tour is running
  useEffect(() => {
    setIntroClickHook(() => {
      onProjectClick('projectPanel');
    });
    return () => setIntroClickHook(null);
  }, [onProjectClick, setIntroClickHook]);

  useEffect(() => {
    if (speechSupported) {
      const pickVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          selectedVoiceRef.current =
            voices.find((v) => v.lang.startsWith('en') && v.localService) ??
            voices.find((v) => v.lang.startsWith('en')) ??
            voices[0];
        }
      };
      pickVoice();
      window.speechSynthesis.onvoiceschanged = pickVoice;
    }

    if (!introStartedRef.current) {
      introStartedRef.current = true;
      onStartIntroNod();
    }

    return () => {
      stopPlaybackResources();
      onStopSpeaking();
    };
  }, [onStartIntroNod, onStopSpeaking, speechSupported, stopPlaybackResources]);

  const goToNext = useCallback(() => {
    setChapterIndex((prev) => {
      if (prev >= totalChapters - 1) {
        setIsCompleted(true);
        stopPlaybackResources();
        onIntroEnd?.();
        return prev;
      }
      return prev + 1;
    });
  }, [onIntroEnd, stopPlaybackResources, totalChapters]);

  useEffect(() => {
    stopPlaybackResources();

    if (isPaused || isCompleted) {
      onStopSpeaking();
      return;
    }

    onStartSpeaking();

    let phase = 0;
    pulseTimerRef.current = window.setInterval(() => {
      phase += 0.55;
      onSpeechEnergy(0.45 + 0.4 * Math.abs(Math.sin(phase)));
    }, 90);

    const canSpeakNow =
      !isMuted &&
      speechSupported &&
      typeof window !== 'undefined' &&
      'SpeechSynthesisUtterance' in window;

    let startedUtterance = false;
    if (canSpeakNow) {
      try {
        const utter = new SpeechSynthesisUtterance(chapter.narration);
        if (selectedVoiceRef.current) utter.voice = selectedVoiceRef.current;
        utter.rate = 1.02;
        utter.pitch = 1.02;
        utter.onboundary = () => onSpeechEnergy(0.9);
        utter.onend = () => {
          advanceTimerRef.current = window.setTimeout(goToNext, 650);
        };
        utter.onerror = () => {
          advanceTimerRef.current = window.setTimeout(goToNext, chapter.durationMs);
        };
        window.speechSynthesis.speak(utter);
        startedUtterance = true;
      } catch {
        startedUtterance = false;
      }
    }

    if (!startedUtterance) {
      advanceTimerRef.current = window.setTimeout(goToNext, chapter.durationMs);
    } else {
      advanceTimerRef.current = window.setTimeout(goToNext, chapter.durationMs + 4500);
    }

    return () => {
      stopPlaybackResources();
    };
  }, [
    chapter,
    chapterIndex,
    goToNext,
    isCompleted,
    isMuted,
    isPaused,
    onSpeechEnergy,
    onStartSpeaking,
    onStopSpeaking,
    speechSupported,
    stopPlaybackResources,
  ]);

  const handleTogglePause = () => {
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        stopPlaybackResources();
        onStopSpeaking();
      }
      return next;
    });
  };

  const handleReplay = () => {
    setIsCompleted(false);
    setIsPaused(false);
    setChapterIndex(0);
    onStartIntroNod();
  };

  const handlePrev = () => {
    setIsCompleted(false);
    setChapterIndex((prev) => Math.max(0, prev - 1));
  };

  const handleSkip = () => {
    if (chapterIndex >= totalChapters - 1) {
      setIsCompleted(true);
      stopPlaybackResources();
      onStopSpeaking();
    } else {
      setChapterIndex((prev) => prev + 1);
    }
  };

  const progressPct = ((chapterIndex + 1) / totalChapters) * 100;

  return (
    <div className="flex flex-col h-full">
      {/* Header & Exit Tour */}
      <div className="pb-3.5 border-b border-zinc-800/90 flex items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-pink-400/90">
            {chapter.label}
          </span>
          <h2
            className="text-xl font-bold tracking-tight text-white mt-0.5"
            style={{ fontFamily: 'var(--font-display-typing), sans-serif' }}
          >
            {chapter.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            stopPlaybackResources();
            onStopSpeaking();
            onExit();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-white transition-colors cursor-pointer py-1 px-2 border border-zinc-800 rounded-md hover:border-zinc-600"
        >
          <X className="w-3.5 h-3.5" />
          <span>Back to Chat</span>
        </button>
      </div>

      {/* Subtle Progress Bar */}
      <div className="w-full h-[2px] bg-zinc-900 mt-3 overflow-hidden">
        <div
          className="h-full bg-pink-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Synced Captions & Interactive Chapter Content */}
      <div className="flex-1 py-4 overflow-y-auto space-y-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <p className="text-[14px] leading-relaxed text-zinc-100 border-l-2 border-pink-400/75 pl-3.5">
          {chapter.narration}
        </p>

        {/* Projects Chapter Cards */}
        {chapter.featuredProjects && (
          <div ref={projectPanelRef} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {chapter.featuredProjects.map((proj) => (
              <a
                key={proj.id}
                href={proj.githubUrl || proj.liveUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={(e) => onHoverItem(e.currentTarget)}
                onMouseLeave={onLeaveItem}
                onClick={(e) => {
                  onProjectClick(e.currentTarget);
                  onLinkClick(e.currentTarget);
                }}
                className="group p-3 rounded-lg border border-zinc-800 bg-zinc-950/90 hover:border-pink-400/60 transition-colors duration-150 flex flex-col justify-between gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white group-hover:text-pink-300 transition-colors">
                    {proj.title}
                  </span>
                  <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-pink-300 shrink-0" />
                </div>
                <p className="text-[11px] text-zinc-400 line-clamp-2 leading-snug">
                  {proj.tagline}
                </p>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {proj.stack.slice(0, 3).map((tech) => (
                    <span
                      key={tech}
                      className="text-[10px] font-mono text-zinc-400 border border-zinc-800 px-1.5 py-0.5 rounded"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </a>
            ))}
          </div>
        )}

        {/* Connect Chapter Actions */}
        {chapter.showLinks && (
          <div ref={projectLinksRef} className="pt-2 space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-zinc-500">
              Verified Contact & Profiles
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`mailto:${BHAVYA_EMAIL}`}
                onMouseEnter={(e) => onHoverItem(e.currentTarget)}
                onMouseLeave={onLeaveItem}
                onClick={(e) => onLinkClick(e.currentTarget)}
                className="text-xs px-3 py-1.5 rounded-md border border-zinc-700 bg-zinc-900/80 text-white hover:border-pink-400/60 transition-colors"
              >
                {BHAVYA_EMAIL}
              </a>
              <a
                href="https://github.com/PseudoBhavya"
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={(e) => onHoverItem(e.currentTarget)}
                onMouseLeave={onLeaveItem}
                onClick={(e) => onLinkClick(e.currentTarget)}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md border border-zinc-700 bg-zinc-900/80 text-zinc-200 hover:text-white hover:border-pink-400/60 transition-colors"
              >
                <GithubIcon className="w-3.5 h-3.5" />
                <span>@PseudoBhavya</span>
              </a>
              <a
                href="https://linkedin.com/in/bhavyapandey"
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={(e) => onHoverItem(e.currentTarget)}
                onMouseLeave={onLeaveItem}
                onClick={(e) => onLinkClick(e.currentTarget)}
                className="text-xs px-3 py-1.5 rounded-md border border-zinc-700 bg-zinc-900/80 text-zinc-200 hover:text-white hover:border-pink-400/60 transition-colors"
              >
                LinkedIn
              </a>
              <a
                href="https://portfolio-2026-brown-two.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={(e) => onHoverItem(e.currentTarget)}
                onMouseLeave={onLeaveItem}
                onClick={(e) => onLinkClick(e.currentTarget)}
                className="text-xs px-3 py-1.5 rounded-md border border-zinc-700 bg-zinc-900/80 text-zinc-200 hover:text-white hover:border-pink-400/60 transition-colors"
              >
                Portfolio Live
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Chapter Controls */}
      <div className="pt-3 border-t border-zinc-800/90 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrev}
            disabled={chapterIndex === 0}
            aria-label="Previous chapter"
            className="p-2 rounded-md border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-600 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={isCompleted ? handleReplay : handleTogglePause}
            aria-label={isCompleted ? 'Replay introduction' : isPaused ? 'Resume introduction' : 'Pause introduction'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-700 bg-zinc-900 text-xs font-medium text-white hover:border-pink-400/60 cursor-pointer transition-colors"
          >
            {isCompleted ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </>
            ) : isPaused ? (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSkip}
            aria-label="Skip chapter"
            className="p-2 rounded-md border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-600 cursor-pointer transition-colors"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Restart introduction"
            className="p-2 rounded-md border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsMuted((m) => !m)}
          aria-label={isMuted ? 'Unmute voice' : 'Mute voice'}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-zinc-800 text-xs font-mono text-zinc-300 hover:text-white hover:border-zinc-600 cursor-pointer transition-colors"
        >
          {isMuted ? (
            <>
              <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
              <span>Muted</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5 text-pink-400" />
              <span>Voice</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
