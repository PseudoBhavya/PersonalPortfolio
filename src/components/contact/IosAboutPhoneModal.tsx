'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  BellOff,
  ChevronLeft,
  Globe,
  Mail,
  MessageCircle,
  Phone,
  Search,
  Wifi,
  X,
} from 'lucide-react';
import { playSoftClickSound } from '@/lib/utils';
import {
  BHAVYA_EMAIL,
  BHAVYA_PHONE,
  BHAVYA_PHONE_TEL,
  BHAVYA_WHATSAPP_URL,
  CORE_STACK_ITEMS,
  INTERNSHIP_HIGHLIGHTS,
  SHIPPED_BUILDS,
  useIstClock,
} from './bhavyaProfileData';

interface IosAboutPhoneModalProps {
  onClose: () => void;
}

type ActiveSheet = null | 'bio' | 'shipped' | 'ping';

interface ChatMessage {
  id: string;
  sender: 'bhavya' | 'visitor';
  text: string;
  actionHref?: string;
  actionLabel?: string;
}

type HomeTileItem =
  | {
      kind: 'redirect';
      id: string;
      label: string;
      keywords: string;
      href: string;
      external: boolean;
      iconSrc: string;
      badge?: number;
    }
  | {
      kind: 'sheet';
      id: Exclude<ActiveSheet, null>;
      tileKey: string;
      label: string;
      keywords: string;
      iconSrc: string;
      badge?: number;
    }
  | {
      kind: 'copy';
      id: string;
      label: string;
      keywords: string;
      iconSrc: string;
      copyValue: string;
      toastText: string;
      badge?: number;
    };

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'init-1',
    sender: 'bhavya',
    text: "Hey! I'm Bhavya. Write a quick note below to open WhatsApp directly with your message pre-filled.",
  },
];

async function copyTextSafe(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
    } catch {
      // Clipboard fallback ignored if blocked.
    }
    document.body.removeChild(textarea);
  }
}

export const IosAboutPhoneModal: React.FC<IosAboutPhoneModalProps> = ({ onClose }) => {
  const prefersReducedMotion = useReducedMotion();
  const { time12 } = useIstClock();

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [islandToast, setIslandToast] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState('');

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const triggerIslandToast = (text: string) => {
    setIslandToast(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setIslandToast(null), 2400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const container = chatScrollRef.current;
    if (!container || activeSheet !== 'ping') return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [messages, activeSheet, prefersReducedMotion]);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
  };

  const handleOpenSheet = (sheet: Exclude<ActiveSheet, null>) => {
    playSoftClickSound(0.34);
    closeSearch();
    setActiveSheet(sheet);
  };

  const handleCopyAction = async (value: string, toastText: string) => {
    playSoftClickSound(0.32);
    await copyTextSafe(value);
    triggerIslandToast(toastText);
  };

  const handleSendNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    playSoftClickSound(0.34);

    const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const encoded = encodeURIComponent(trimmed);
    setMessages((prev) => [
      ...prev,
      { id: `v-${uid}`, sender: 'visitor', text: trimmed },
      {
        id: `b-${uid}`,
        sender: 'bhavya',
        text: 'Ready to message Bhavya directly:',
        actionHref: `https://wa.me/918319549581?text=${encoded}`,
        actionLabel: 'Open in WhatsApp',
      },
    ]);
    setDraft('');
  };

  // Authentic Apple iPhone 4x4 App Grid matching the user's real iPhone layout & density
  const homeTiles: HomeTileItem[] = useMemo(
    () => [
      {
        kind: 'copy',
        id: 'weather',
        label: 'Weather',
        keywords: 'pune india ist time weather',
        iconSrc: '/images/phone/icon-weather.png',
        copyValue: `Pune, India (${time12} IST)`,
        toastText: `Pune · ${time12} IST`,
      },
      {
        kind: 'redirect',
        id: 'github',
        label: 'GitHub',
        keywords: 'github code repos pseudobhavya',
        href: 'https://github.com/PseudoBhavya',
        external: true,
        iconSrc: '/images/phone/icon-github.png',
      },
      {
        kind: 'redirect',
        id: 'linkedin',
        label: 'LinkedIn',
        keywords: 'linkedin network work profile',
        href: 'https://www.linkedin.com/in/bhavyapandey',
        external: true,
        iconSrc: '/images/phone/icon-linkedin.png',
        badge: 2,
      },
      {
        kind: 'redirect',
        id: 'mail',
        label: 'Mail',
        keywords: 'email gmail mailto bhavyapandey446',
        href: `mailto:${BHAVYA_EMAIL}?subject=${encodeURIComponent('Hello Bhavya')}`,
        external: false,
        iconSrc: '/images/phone/icon-mail.png',
        badge: 1,
      },
      {
        kind: 'copy',
        id: 'files',
        label: 'Files',
        keywords: 'copy email address resume contact',
        iconSrc: '/images/phone/icon-files.png',
        copyValue: BHAVYA_EMAIL,
        toastText: 'Email copied',
      },
      {
        kind: 'sheet',
        id: 'shipped',
        tileKey: 'safari',
        label: 'Safari',
        keywords: 'projects shipped apps browser portfolio',
        iconSrc: '/images/phone/icon-safari.png',
      },
      {
        kind: 'sheet',
        id: 'ping',
        tileKey: 'messages',
        label: 'Messages',
        keywords: 'messages ping chat text note',
        iconSrc: '/images/phone/icon-ping.png',
        badge: 304,
      },
      {
        kind: 'sheet',
        id: 'bio',
        tileKey: 'notes',
        label: 'About Me',
        keywords: 'about me bio education internships',
        iconSrc: '/images/phone/icon-notes.png',
      },
      {
        kind: 'redirect',
        id: 'whatsapp',
        label: 'WhatsApp',
        keywords: 'whatsapp chat message phone',
        href: BHAVYA_WHATSAPP_URL,
        external: true,
        iconSrc: '/images/phone/icon-whatsapp.jpg',
        badge: 324,
      },
      {
        kind: 'redirect',
        id: 'instagram',
        label: 'Instagram',
        keywords: 'instagram social photos',
        href: 'https://instagram.com/bhavya.pandey',
        external: true,
        iconSrc: '/images/phone/icon-instagram.png',
        badge: 14,
      },
      {
        kind: 'redirect',
        id: 'phone',
        label: 'Phone',
        keywords: 'phone call dial number mobile',
        href: BHAVYA_PHONE_TEL,
        external: false,
        iconSrc: '/images/phone/icon-phone.png',
      },
      {
        kind: 'sheet',
        id: 'bio',
        tileKey: 'christ',
        label: 'Christ Uni...',
        keywords: 'christ university bca pune college',
        iconSrc: '/images/phone/icon-christ.png',
      },
      {
        kind: 'redirect',
        id: 'portfolio',
        label: 'Portfolio',
        keywords: 'portfolio website live link',
        href: 'https://portfolio-2026-brown-two.vercel.app',
        external: true,
        iconSrc: '/images/phone/icon-projects.png',
      },
      {
        kind: 'copy',
        id: 'copy-phone',
        label: 'Copy No.',
        keywords: 'copy number 8319549581 phone',
        iconSrc: '/images/phone/icon-bio.jpg',
        copyValue: BHAVYA_PHONE,
        toastText: `Copied ${BHAVYA_PHONE}`,
      },
      {
        kind: 'sheet',
        id: 'bio',
        tileKey: 'contacts-grid',
        label: 'Contacts',
        keywords: 'contacts card bhavya pandey about',
        iconSrc: '/images/phone/icon-contacts.png',
      },
      {
        kind: 'sheet',
        id: 'shipped',
        tileKey: 'projects-grid',
        label: 'Projects',
        keywords: 'projects devdebug gravitasai sorted',
        iconSrc: '/images/phone/icon-projects.png',
      },
    ],
    [time12]
  );

  const filteredTiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return homeTiles;
    return homeTiles.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.keywords.toLowerCase().includes(q)
    );
  }, [homeTiles, searchQuery]);

  const renderTile = (tile: HomeTileItem, showLabel = true) => {
    const key = 'tileKey' in tile ? tile.tileKey : tile.id;
    const iconVisual = (
      <div className="flex flex-col items-center gap-[5px] group">
        <div className="relative w-[56px] h-[56px] sm:w-[58px] sm:h-[58px]">
          <div className="w-full h-full rounded-[22.5%] overflow-hidden shadow-[0_6px_14px_rgba(0,0,0,0.28)] transition-transform duration-150 group-hover:scale-105 group-active:scale-90 bg-white/10">
            <Image
              src={tile.iconSrc}
              alt={tile.label}
              width={64}
              height={64}
              className="w-full h-full object-cover select-none pointer-events-none"
              draggable={false}
            />
          </div>
          {typeof tile.badge === 'number' && tile.badge > 0 && (
            <span
              className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#ff3b30] text-white text-[10.5px] font-medium flex items-center justify-center shadow-[0_2px_5px_rgba(0,0,0,0.3)] tabular-nums"
              aria-hidden="true"
            >
              {tile.badge}
            </span>
          )}
        </div>
        {showLabel && (
          <span
            className="text-[11px] font-normal text-white tracking-[-0.01em] text-center leading-tight max-w-[70px] truncate"
            style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.48)' }}
          >
            {tile.label}
          </span>
        )}
      </div>
    );

    if (tile.kind === 'redirect') {
      return (
        <a
          key={key}
          href={tile.href}
          target={tile.external ? '_blank' : undefined}
          rel={tile.external ? 'noopener noreferrer' : undefined}
          onClick={() => {
            playSoftClickSound(0.35);
            triggerIslandToast(`Opening ${tile.label}...`);
          }}
          aria-label={`Connect with Bhavya on ${tile.label}`}
          className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-xl cursor-pointer"
        >
          {iconVisual}
        </a>
      );
    }

    if (tile.kind === 'copy') {
      return (
        <button
          key={key}
          type="button"
          onClick={() => handleCopyAction(tile.copyValue, tile.toastText)}
          aria-label={tile.label}
          className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-xl cursor-pointer"
        >
          {iconVisual}
        </button>
      );
    }

    return (
      <button
        key={key}
        type="button"
        onClick={() => handleOpenSheet(tile.id)}
        aria-label={`Open ${tile.label}`}
        className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-xl cursor-pointer"
      >
        {iconVisual}
      </button>
    );
  };

  return (
    <div
      className="relative w-full h-full bg-[#0a0a0a] flex flex-col items-center justify-between px-3 pt-3 pb-16 sm:p-6 overflow-hidden select-none font-sans"
      role="dialog"
      aria-label="Bhavya Pandey Apple iPhone View"
    >
      {/* Clean Back Link */}
      <div className="relative z-30 w-full shrink-0 flex items-center justify-start sm:absolute sm:top-6 sm:left-6 sm:w-auto pb-2 sm:pb-0">
        <button
          type="button"
          onClick={() => {
            playSoftClickSound(0.32);
            onClose();
          }}
          className="group inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <ArrowLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
          <span>Back to Desk</span>
        </button>
      </div>

      {/* Centered Realistic Apple iPhone Frame */}
      <div className="relative z-10 flex-1 min-h-0 w-full flex items-center justify-center">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: 14, scale: 0.98 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-[376px] h-[min(770px,100%)] sm:h-[min(796px,calc(100dvh-4.5rem))]"
        >
          {/* Side Hardware Buttons */}
          <div className="pointer-events-none absolute -left-[3px] top-[106px] h-7 w-[3px] rounded-l bg-zinc-600" />
          <div className="pointer-events-none absolute -left-[3px] top-[150px] h-12 w-[3px] rounded-l bg-zinc-600" />
          <div className="pointer-events-none absolute -left-[3px] top-[206px] h-12 w-[3px] rounded-l bg-zinc-600" />
          <div className="pointer-events-none absolute -right-[3px] top-[168px] h-16 w-[3px] rounded-r bg-zinc-600" />

          {/* Titanium Outer Bezel */}
          <div className="w-full h-full rounded-[52px] p-[9px] bg-[#1a1b1f] border border-zinc-700/80 shadow-[0_32px_90px_rgba(0,0,0,0.92)]">
            {/* Inner OLED Border */}
            <div className="w-full h-full rounded-[44px] bg-black p-[3px] overflow-hidden">
              {/* Edge-to-Edge Apple iOS Display with Exact Phone Wallpaper */}
              <div
                className="w-full h-full rounded-[41px] overflow-hidden flex flex-col relative bg-[#8b8e9a] bg-cover bg-center"
                style={{ backgroundImage: "url('/images/phone/iphone-wallpaper.jpg')" }}
              >
                {/* Apple iOS Status Bar & Dynamic Island */}
                <div className="relative z-30 shrink-0 px-6 pt-3 pb-1 flex items-center justify-between gap-2">
                  {/* Bold iOS Time + Silent Bell matching screenshot */}
                  <div className="flex items-center gap-1.5 min-w-[74px]">
                    <span className="text-[14px] font-semibold tracking-tight text-white tabular-nums">
                      {time12}
                    </span>
                    <BellOff className="w-3 h-3 text-white fill-white/80" aria-hidden="true" />
                  </div>

                  {/* True Black Apple Dynamic Island Pill */}
                  <div className="flex items-center justify-center rounded-full bg-black min-w-[108px] h-[27px] px-3 gap-2 shadow-sm">
                    {islandToast ? (
                      <span className="text-[10px] font-medium text-white whitespace-nowrap truncate max-w-[140px]">
                        {islandToast}
                      </span>
                    ) : (
                      <>
                        <span className="w-2.5 h-2.5 rounded-full bg-[#101218]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1a2c44]" />
                      </>
                    )}
                  </div>

                  {/* Dual-SIM Signal + Wi-Fi + Apple 85 Battery Pill */}
                  <div className="flex items-center justify-end gap-1.5 min-w-[74px]" aria-hidden="true">
                    <div className="flex items-end gap-[1.5px] h-2.5">
                      <span className="w-[2px] h-1 rounded-full bg-white" />
                      <span className="w-[2px] h-1.5 rounded-full bg-white" />
                      <span className="w-[2px] h-2 rounded-full bg-white" />
                      <span className="w-[2px] h-2.5 rounded-full bg-white" />
                    </div>
                    <Wifi className="w-3.5 h-3.5 text-white stroke-[2.2]" />
                    <div className="px-1.5 h-[13px] rounded-[4px] bg-white/95 text-[#1c1c1e] text-[9px] font-bold leading-none flex items-center justify-center tabular-nums">
                      85
                    </div>
                  </div>
                </div>

                {/* Main Home Screen App Grid + Search + Dock */}
                <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between px-4 pt-3 pb-2.5">
                  <AnimatePresence>
                    {searchOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="mb-2 flex items-center gap-2 rounded-2xl bg-[#3d3f47] border border-white/20 px-3 py-2 shadow-md"
                      >
                        <Search className="w-3.5 h-3.5 text-white/80 shrink-0" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search apps or connect..."
                          className="w-full bg-transparent text-xs text-white placeholder:text-white/60 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={closeSearch}
                          className="text-white/75 hover:text-white cursor-pointer"
                          aria-label="Close search"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* 4x4 Authentic iOS Home Grid */}
                  <div className="grid grid-cols-4 gap-x-2 gap-y-4 py-2 justify-items-center content-start flex-1 min-h-0">
                    {filteredTiles.map((tile) => renderTile(tile, true))}
                  </div>

                  {/* Bottom Search Pill + 4-Icon Apple iOS Dock + Home Bar */}
                  <div className="shrink-0 flex flex-col items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        playSoftClickSound(0.3);
                        if (searchOpen) {
                          closeSearch();
                        } else {
                          setSearchOpen(true);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#6e6b70] border border-white/20 px-3.5 py-1 text-[11px] font-medium text-white hover:bg-[#7b787d] transition-colors cursor-pointer shadow-sm"
                    >
                      <Search className="w-3 h-3 text-white/90" />
                      <span>Search</span>
                    </button>

                    {/* Authentic Apple iOS Floating Dock matching reference */}
                    <div className="w-full rounded-[28px] bg-[#6c696f]/85 border border-white/20 px-3.5 py-2.5 grid grid-cols-4 gap-2 justify-items-center shadow-[0_10px_28px_rgba(0,0,0,0.28)]">
                      {renderTile(
                        {
                          kind: 'redirect',
                          id: 'dock-phone',
                          label: 'Phone',
                          keywords: 'phone call',
                          href: BHAVYA_PHONE_TEL,
                          external: false,
                          iconSrc: '/images/phone/icon-phone.png',
                          badge: 119,
                        },
                        false
                      )}
                      {renderTile(
                        {
                          kind: 'redirect',
                          id: 'dock-whatsapp',
                          label: 'WhatsApp',
                          keywords: 'whatsapp',
                          href: BHAVYA_WHATSAPP_URL,
                          external: true,
                          iconSrc: '/images/phone/icon-whatsapp.jpg',
                        },
                        false
                      )}
                      {renderTile(
                        {
                          kind: 'redirect',
                          id: 'dock-mail',
                          label: 'Mail',
                          keywords: 'mail email',
                          href: `mailto:${BHAVYA_EMAIL}?subject=${encodeURIComponent('Hello Bhavya')}`,
                          external: false,
                          iconSrc: '/images/phone/icon-mail.png',
                        },
                        false
                      )}
                      {renderTile(
                        {
                          kind: 'sheet',
                          id: 'bio',
                          tileKey: 'dock-contacts',
                          label: 'About Me',
                          keywords: 'about me contacts',
                          iconSrc: '/images/phone/icon-contacts.png',
                        },
                        false
                      )}
                    </div>

                    <div className="w-32 h-[4.5px] rounded-full bg-white/90 mt-0.5" />
                  </div>
                </div>

                {/* Redesigned Apple iOS In-Phone Apps (White Background + Crisp White Hero Poster) */}
                <AnimatePresence>
                  {activeSheet && (
                    <motion.div
                      key={activeSheet}
                      initial={prefersReducedMotion ? { opacity: 1 } : { y: '100%' }}
                      animate={{ y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0 z-20 bg-[#f2f2f7] text-[#1c1c1e] flex flex-col overflow-hidden"
                    >
                      {activeSheet === 'bio' ? (
                        <>
                          {/* Apple iOS Contact Poster Hero Banner with White Text */}
                          <div
                            className="shrink-0 pt-11 pb-5 px-4 text-white relative bg-[#5e6472] bg-cover bg-center"
                            style={{
                              backgroundImage:
                                'linear-gradient(180deg, rgba(64,72,92,0.88) 0%, rgba(92,88,104,0.92) 100%)',
                            }}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <button
                                type="button"
                                onClick={() => {
                                  playSoftClickSound(0.3);
                                  setActiveSheet(null);
                                }}
                                className="inline-flex items-center gap-0.5 text-[13px] font-medium text-white hover:text-white/80 cursor-pointer"
                              >
                                <ChevronLeft className="w-4 h-4" />
                                <span>Home</span>
                              </button>
                              <span className="text-[11px] font-medium text-white/85">
                                About Me
                              </span>
                            </div>

                            <div className="flex flex-col items-center text-center">
                              <div className="w-16 h-16 rounded-full bg-white/20 border border-white/40 flex items-center justify-center text-xl font-bold text-white shadow-sm">
                                BP
                              </div>
                              <h2 className="mt-2.5 text-xl font-bold tracking-tight text-white">
                                Bhavya Pandey
                              </h2>
                              <p className="text-xs font-medium text-white/90 mt-0.5">
                                Full Stack &amp; AI Developer · Pune, India
                              </p>

                              {/* Quick Connect Apple Circular Action Row (White icons & text) */}
                              <div className="mt-4 grid grid-cols-4 gap-2.5 w-full max-w-[290px]">
                                <button
                                  type="button"
                                  onClick={() => handleOpenSheet('ping')}
                                  className="flex flex-col items-center gap-1 group cursor-pointer"
                                >
                                  <span className="w-10 h-10 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center text-white transition-colors">
                                    <MessageCircle className="w-4 h-4" />
                                  </span>
                                  <span className="text-[10px] font-medium text-white">Message</span>
                                </button>
                                <a
                                  href={BHAVYA_PHONE_TEL}
                                  onClick={() => playSoftClickSound(0.32)}
                                  className="flex flex-col items-center gap-1 group cursor-pointer"
                                >
                                  <span className="w-10 h-10 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center text-white transition-colors">
                                    <Phone className="w-4 h-4" />
                                  </span>
                                  <span className="text-[10px] font-medium text-white">Call</span>
                                </a>
                                <a
                                  href={BHAVYA_WHATSAPP_URL}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => playSoftClickSound(0.32)}
                                  className="flex flex-col items-center gap-1 group cursor-pointer"
                                >
                                  <span className="w-10 h-10 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center text-white transition-colors">
                                    <Globe className="w-4 h-4" />
                                  </span>
                                  <span className="text-[10px] font-medium text-white">WhatsApp</span>
                                </a>
                                <a
                                  href={`mailto:${BHAVYA_EMAIL}?subject=${encodeURIComponent('Hello Bhavya')}`}
                                  onClick={() => playSoftClickSound(0.32)}
                                  className="flex flex-col items-center gap-1 group cursor-pointer"
                                >
                                  <span className="w-10 h-10 rounded-full bg-white/20 group-hover:bg-white/30 flex items-center justify-center text-white transition-colors">
                                    <Mail className="w-4 h-4" />
                                  </span>
                                  <span className="text-[10px] font-medium text-white">Mail</span>
                                </a>
                              </div>
                            </div>
                          </div>

                          {/* Clean Light Apple iOS Grouped White Cards */}
                          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3.5 space-y-3 bg-[#f2f2f7]">
                            <div className="rounded-2xl bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8e8e93]">
                                About
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-[#1c1c1e]">
                                BCA student at Christ University, Pune Lavasa (2023–2026) building React, Next.js, Spring Boot, and Gemini AI products.
                              </p>
                            </div>

                            <div className="rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] divide-y divide-[#e5e5ea] overflow-hidden">
                              <div className="px-3.5 pt-3 pb-1.5">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8e8e93]">
                                  Internships
                                </p>
                              </div>
                              {INTERNSHIP_HIGHLIGHTS.map((item) => (
                                <div key={item.org} className="px-3.5 py-2.5">
                                  <p className="text-xs font-semibold text-[#1c1c1e]">
                                    {item.org}
                                  </p>
                                  <p className="text-[11px] font-medium text-[#007aff]">
                                    {item.role}
                                  </p>
                                  <p className="text-[11px] text-[#48484a] leading-snug mt-0.5">
                                    {item.detail}
                                  </p>
                                </div>
                              ))}
                            </div>

                            <div className="rounded-2xl bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8e8e93] mb-2">
                                Core Stack
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {CORE_STACK_ITEMS.map((tech) => (
                                  <span
                                    key={tech}
                                    className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#f2f2f7] text-[#1c1c1e]"
                                  >
                                    {tech}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          {/* Clean Apple White Nav Bar for Safari (Shipped) & Messages (Ping) */}
                          <div className="shrink-0 pt-11 pb-2.5 px-4 border-b border-[#d1d1d6] bg-white flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => {
                                playSoftClickSound(0.3);
                                setActiveSheet(null);
                              }}
                              className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[#007aff] hover:opacity-75 cursor-pointer"
                            >
                              <ChevronLeft className="w-4 h-4" />
                              <span>Home</span>
                            </button>
                            <span className="text-xs font-semibold text-[#1c1c1e]">
                              {activeSheet === 'shipped' ? 'Shipped Projects' : 'Messages'}
                            </span>
                            <span className="w-10" />
                          </div>

                          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3.5 space-y-2.5 bg-[#f2f2f7]">
                            {activeSheet === 'shipped' &&
                              SHIPPED_BUILDS.map((build) => (
                                <a
                                  key={build.name}
                                  href={build.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => playSoftClickSound(0.32)}
                                  className="block rounded-2xl bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-[#fafafa] transition-colors group"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-xs font-semibold text-[#1c1c1e] group-hover:text-[#007aff]">
                                      {build.name}
                                    </h3>
                                    <ArrowUpRight className="w-3.5 h-3.5 text-[#8e8e93] group-hover:text-[#007aff]" />
                                  </div>
                                  <p className="text-[11px] text-[#48484a] leading-relaxed mt-1">
                                    {build.summary}
                                  </p>
                                  <p className="text-[10px] font-medium text-[#007aff] mt-1.5">
                                    {build.stack.join(' · ')}
                                  </p>
                                </a>
                              ))}

                            {activeSheet === 'ping' && (
                              <div ref={chatScrollRef} className="space-y-2.5">
                                {messages.map((m) => (
                                  <div
                                    key={m.id}
                                    className={`flex flex-col ${
                                      m.sender === 'visitor' ? 'items-end' : 'items-start'
                                    }`}
                                  >
                                    <div
                                      className={`max-w-[84%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                                        m.sender === 'visitor'
                                          ? 'bg-[#007aff] text-white'
                                          : 'bg-white text-[#1c1c1e] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                                      }`}
                                    >
                                      {m.text}
                                    </div>
                                    {m.actionHref && (
                                      <a
                                        href={m.actionHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => playSoftClickSound(0.32)}
                                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#007aff] hover:underline"
                                      >
                                        <span>{m.actionLabel}</span>
                                        <ArrowUpRight className="w-3 h-3" />
                                      </a>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {activeSheet === 'ping' && (
                            <form
                              onSubmit={handleSendNote}
                              className="shrink-0 p-2.5 border-t border-[#d1d1d6] bg-white flex items-center gap-2"
                            >
                              <input
                                type="text"
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                placeholder="iMessage to WhatsApp..."
                                className="flex-1 rounded-full bg-[#f2f2f7] border border-[#d1d1d6] px-3.5 py-1.5 text-xs text-[#1c1c1e] placeholder:text-[#8e8e93] focus:outline-none focus:border-[#007aff]"
                              />
                              <button
                                type="submit"
                                aria-label="Send note"
                                className="w-7 h-7 rounded-full bg-[#34c759] text-white flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                            </form>
                          )}
                        </>
                      )}

                      {/* Sheet Bottom Home Bar (Tap to return to Home Screen) */}
                      <button
                        type="button"
                        onClick={() => {
                          playSoftClickSound(0.28);
                          setActiveSheet(null);
                        }}
                        aria-label="Return to Home Screen"
                        className="shrink-0 w-full py-2.5 flex items-center justify-center bg-[#f2f2f7] cursor-pointer"
                      >
                        <span className="w-32 h-[4.5px] rounded-full bg-[#1c1c1e]/80" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default IosAboutPhoneModal;
