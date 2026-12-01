'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Mail } from 'lucide-react';
import { PullCord } from './PullCord';
import { GithubIcon } from './icons/GithubIcon';
import { LinkedinIcon } from './icons/LinkedinIcon';
import { InstagramIcon } from './icons/InstagramIcon';
import { UiverseButton } from './ui/UiverseButton';

interface HeroSectionProps {
  onEnterWorkspace?: () => void;
}

interface NameTranslation {
  name: string;
  lang: string;
  code: string;
}

const SOCIAL_LINKS = [
  {
    name: 'GitHub',
    url: 'https://github.com/PseudoBhavya',
    icon: GithubIcon,
  },
  {
    name: 'LinkedIn',
    url: 'https://linkedin.com/in/bhavyapandey',
    icon: LinkedinIcon,
  },
  {
    name: 'Email',
    url: 'mailto:bhavyapandey446@gmail.com',
    icon: Mail,
  },
  {
    name: 'Instagram',
    url: 'https://instagram.com/bhavya.pandey',
    icon: InstagramIcon,
  },
];

const NAME_TRANSLATIONS: NameTranslation[] = [
  { name: 'Bhavya Pandey', lang: 'English', code: 'EN' },
  { name: 'भव्य पाण्डेय', lang: 'Hindi', code: 'HI' },
  { name: 'バヴィア・パンディ', lang: 'Japanese', code: 'JA' },
  { name: 'Бхавья Пандей', lang: 'Russian', code: 'RU' },
  { name: '巴维亚·潘迪', lang: 'Mandarin', code: 'ZH' },
  { name: 'بهافيا باندي', lang: 'Arabic', code: 'AR' },
  { name: '바비야 판데이', lang: 'Korean', code: 'KO' },
  { name: 'Μπάβια Πάντεϊ', lang: 'Greek', code: 'EL' },
  { name: 'भव्यः पाण्डेयः', lang: 'Sanskrit', code: 'SA' },
];

export const HeroSection: React.FC<HeroSectionProps> = ({ onEnterWorkspace }) => {
  // Theme state: defaults to 'day' (SkyBG)
  const [theme, setTheme] = useState<'day' | 'night'>('day');

  // Multilingual name state (cycles every ~1.8s)
  const [nameIndex, setNameIndex] = useState(0);

  // Press & Hold charge state
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [isTriggered, setIsTriggered] = useState(false);

  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Video refs to ensure smooth continuous playback
  const skyVideoRef = useRef<HTMLVideoElement | null>(null);
  const darkVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const search = window.location.search;
      if (search.includes('theme=night') || search.includes('mode=night')) {
        setTheme('night');
      }
    }
  }, []);

  useEffect(() => {
    if (skyVideoRef.current) {
      skyVideoRef.current.play().catch(() => {});
    }
    if (darkVideoRef.current) {
      darkVideoRef.current.play().catch(() => {});
    }
  }, []);

  // Real-time clock state (ticking every second)
  const [timeStr, setTimeStr] = useState<string>('');

  // Interval timer cycling through languages
  useEffect(() => {
    const timer = setInterval(() => {
      setNameIndex((prev) => (prev + 1) % NAME_TRANSLATIONS.length);
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  // Real-time live clock interval (IST / Local time with tabular-nums)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatted = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      setTimeStr(formatted);
    };
    updateTime();
    const clockTimer = setInterval(updateTime, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  const handleNextLanguage = () => {
    try {
      const audio = new Audio('/assets/sounds/click-soft.mp3');
      audio.volume = 0.35;
      audio.play().catch(() => {});
    } catch {}
    setNameIndex((prev) => (prev + 1) % NAME_TRANSLATIONS.length);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'day' ? 'night' : 'day'));
  };

  const playClickAudio = () => {
    try {
      const audio = new Audio('/assets/sounds/click-soft.mp3');
      audio.volume = 0.4;
      audio.play().catch(() => {});
    } catch {}
  };

  // Hold or tap to enter
  const handleHoldStart = () => {
    if (isTriggered) return;
    setIsHolding(true);
    playClickAudio();

    const startTime = Date.now();
    const duration = 650; // Snappy 0.65s hold

    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    holdTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const p = Math.min(100, (elapsed / duration) * 100);
      setHoldProgress(p);

      if (p >= 100) {
        if (holdTimerRef.current) clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        setIsTriggered(true);
        setTimeout(() => {
          onEnterWorkspace?.();
        }, 180);
      }
    }, 20);
  };

  const handleHoldEnd = () => {
    if (isTriggered) return;
    setIsHolding(false);
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    // If released before 100%, check if it was a quick tap
    if (holdProgress < 100) {
      setHoldProgress(0);
    }
  };

  // Direct quick tap/click handler
  const handleClick = () => {
    if (isTriggered) return;
    setIsTriggered(true);
    playClickAudio();
    setTimeout(() => {
      onEnterWorkspace?.();
    }, 180);
  };

  const currentTranslation = NAME_TRANSLATIONS[nameIndex];

  // Adaptive font scaling to guarantee text never overflows or clips viewport boundaries across scripts
  const nameLength = currentTranslation.name.length;
  const nameFontSizeClass =
    nameLength >= 12
      ? 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-[4.25rem]'
      : nameLength >= 9
      ? 'text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-[4.75rem]'
      : 'text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-[5.25rem]';

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none flex items-center justify-center bg-black">
      {/* =========================================================================
          FULL-SCREEN BACKGROUND VIDEOS (NO CARD / CLEAN FULL BLEED)
          ========================================================================= */}
      <div className="fixed inset-0 w-full h-full z-0 overflow-hidden">
        {/* Sky Background Video */}
        <video
          ref={skyVideoRef}
          src="/videos/SkyBG.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-in-out ${
            theme === 'day' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
          }`}
        />

        {/* Starry Night Sky Background Video */}
        <video
          ref={darkVideoRef}
          src="/videos/DarkBG.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-in-out ${
            theme === 'night' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
          }`}
        />

        {/* Subtle Cinematic Fullscreen Radial Vignette */}
        <div
          className="absolute inset-0 z-20 pointer-events-none"
          style={{
            background:
              theme === 'day'
                ? 'radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0.18) 0%, rgba(0, 0, 0, 0.42) 100%)'
                : 'radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0.25) 0%, rgba(0, 0, 0, 0.58) 100%)',
          }}
        />
      </div>

      {/* =========================================================================
          INTERACTIVE HANGING PULL CORD (TOP CENTER - GALACTREX UI)
          ========================================================================= */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 z-50 pointer-events-auto flex justify-center">
        <PullCord
          label="Switch theme"
          onPull={handleToggleTheme}
          length={160}
          threshold={55}
        />
      </div>

      {/* =========================================================================
          CENTER COMPOSITION: CLEAN, MINIMAL, TIMELESS
          ========================================================================= */}
      <div className="relative z-30 flex flex-col items-center justify-center text-center px-6 py-8 select-none max-w-5xl mx-auto">
        {/* Grand Multilingual Name Container with Fixed Height to Avoid Layout Shifts */}
        <div
          className="relative h-20 sm:h-24 md:h-28 lg:h-32 w-full max-w-[94vw] sm:max-w-4xl mx-auto flex items-center justify-center cursor-pointer pointer-events-auto px-2"
          onClick={handleNextLanguage}
          title="Click to cycle language"
        >
          {/* Subtle Ambient Radial Glow Behind Name */}
          <div
            className="absolute inset-0 pointer-events-none -z-10"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 255, 255, 0.16) 0%, rgba(251, 191, 36, 0.08) 40%, transparent 70%)',
              filter: 'blur(20px)',
            }}
          />

          <AnimatePresence mode="popLayout">
            <motion.h1
              key={currentTranslation.name}
              initial={{ opacity: 0, y: 16, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -16, filter: 'blur(8px)' }}
              transition={{
                duration: 0.32,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`font-display font-black tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-zinc-200 drop-shadow-[0_8px_32px_rgba(0,0,0,0.95)] whitespace-nowrap select-none max-w-full text-center ${nameFontSizeClass}`}
            >
              {currentTranslation.name}
            </motion.h1>
          </AnimatePresence>
        </div>

        {/* Designation: Centered directly in the middle under the name */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="font-mono text-xs sm:text-sm font-medium tracking-[0.28em] uppercase text-zinc-200/90 mt-2.5 sm:mt-3 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] pointer-events-none"
        >
          Full Stack Developer
        </motion.p>

        {/* Real-time Live Clock (Hours & Minutes, Monospace IST) */}
        {timeStr && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="font-mono text-xs sm:text-sm font-medium tracking-[0.28em] uppercase text-zinc-200/90 mt-2 sm:mt-2.5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] pointer-events-none tabular-nums"
          >
            {timeStr}
          </motion.p>
        )}

        {/* =========================================================================
            UIVERSE 3D TACTILE BUTTON: "Welcome" (DIRECTLY AFTER CLOCK)
            From Uiverse.io by Web-Potato - https://uiverse.io/Web-Potato/silent-ape-24
            ========================================================================= */}
        {onEnterWorkspace && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 sm:mt-7"
          >
            <UiverseButton
              label="Welcome"
              onClick={handleClick}
              isPressed={isTriggered}
            />
          </motion.div>
        )}
      </div>

      {/* =========================================================================
          BOTTOM REGION: SOCIAL ICONS (BEFORE FOOTER) & BRIGHTENED BOLD FOOTER
          ========================================================================= */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.44, ease: [0.16, 1, 0.3, 1] }}
        className="fixed bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 sm:gap-2.5 pointer-events-auto select-none whitespace-nowrap"
      >
        {/* Transparent Floating Social Icons (closer to each other, bright pure white) */}
        <div className="flex items-center justify-center gap-2 sm:gap-2.5">
          {SOCIAL_LINKS.map((social) => {
            const Icon = social.icon;
            return (
              <a
                key={social.name}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.name}
                title={social.name}
                className="group p-1.5 text-white hover:text-white transition-all duration-300 hover:scale-125 active:scale-95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] drop-shadow-[0_0_12px_rgba(0,0,0,0.85)] cursor-pointer"
              >
                <Icon className="w-4 h-4 sm:w-[17px] sm:h-[17px] transition-transform duration-300 group-hover:-translate-y-0.5" />
              </a>
            );
          })}
        </div>

        {/* Brightened Bold Footer Text */}
        <p className="flex items-center gap-1.5 font-mono text-[10px] sm:text-[11px] font-bold tracking-[0.28em] uppercase text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] drop-shadow-[0_0_12px_rgba(0,0,0,0.85)] pointer-events-none">
          <span>MADE WITH LOVE</span>
          <span className="text-xs leading-none">🤍</span>
          <span>BY</span>
          <span className="font-extrabold text-white tracking-[0.3em]">
            BHAVYA PANDEY
          </span>
        </p>
      </motion.div>
    </div>
  );
};
