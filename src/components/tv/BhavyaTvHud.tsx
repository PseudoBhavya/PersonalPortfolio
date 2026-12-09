'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, LayoutGrid, MonitorPlay } from 'lucide-react';
import { GithubIcon } from '@/components/icons/GithubIcon';
import type { TvUiSnapshot } from '@/components/desk/bhavyaTvController';
import {
  GITHUB_CHANNEL_NUMBER,
  TV_PROJECT_CHANNELS,
  type TvProjectChannel,
} from '@/data/channels';
import { MacOsDeskDock, type MacOsDockNavItem } from '@/components/ui/mac-os-dock';

export interface BhavyaTvHudProps {
  snapshot: TvUiSnapshot | null;
  liveBoxRef: React.RefObject<HTMLDivElement | null>;
  embedFallbackUrl: string | null;
  onDismissEmbedFallback: () => void;
  onPrevChannel: () => void;
  onNextChannel: () => void;
  onJumpChannel: (channelNumber: number) => void;
  onEnterLive: () => void;
  onExitLive: () => void;
  onToggleGuide: () => void;
  onIframeFallback: (project: TvProjectChannel) => void;
}

const IFRAME_LOAD_TIMEOUT_MS = 5500;

export function BhavyaTvHud({
  snapshot,
  liveBoxRef,
  embedFallbackUrl,
  onDismissEmbedFallback,
  onPrevChannel,
  onNextChannel,
  onJumpChannel,
  onEnterLive,
  onExitLive,
  onToggleGuide,
  onIframeFallback,
}: BhavyaTvHudProps) {
  const [liveEmbedId, setLiveEmbedId] = useState<string | null>(null);
  const [iframeLoadedId, setIframeLoadedId] = useState<string | null>(null);
  const [isSmallViewport, setIsSmallViewport] = useState(false);

  const isLive = Boolean(snapshot?.liveMode);
  const liveProject = isLive ? snapshot?.project ?? null : null;
  const activeLiveId = liveProject?.id ?? null;
  const showLiveIframe = Boolean(
    liveProject?.liveUrl && !isSmallViewport && liveEmbedId === liveProject.id
  );

  useEffect(() => {
    const syncViewport = () => setIsSmallViewport(window.innerWidth < 768);
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  useEffect(() => {
    if (!showLiveIframe || !liveProject || iframeLoadedId === liveProject.id) return;

    const timer = window.setTimeout(() => {
      setLiveEmbedId(null);
      onIframeFallback(liveProject);
    }, IFRAME_LOAD_TIMEOUT_MS);

    return () => window.clearTimeout(timer);
  }, [showLiveIframe, liveProject, iframeLoadedId, onIframeFallback]);

  if (!snapshot) return null;

  const isTeletext = snapshot.mode === 'teletext';
  const isGuide = snapshot.mode === 'guide';

  const primaryActionLabel = isLive
    ? 'Close'
    : isTeletext
      ? 'Open'
      : isGuide
        ? 'Tune'
        : 'View';

  const dockActiveIndex = isGuide ? 3 : isTeletext ? 4 : 2;
  const dockItems: MacOsDockNavItem[] = [
    {
      id: 'tv-prev',
      icon: ArrowLeft,
      label: 'Ch-',
      ariaLabel: 'Previous TV channel',
      onClick: onPrevChannel,
    },
    {
      id: 'tv-next',
      icon: ArrowRight,
      label: 'Ch+',
      ariaLabel: 'Next TV channel',
      onClick: onNextChannel,
    },
    {
      id: 'tv-enter',
      icon: MonitorPlay,
      label: primaryActionLabel,
      ariaLabel: `${primaryActionLabel} TV channel details`,
      onClick: onEnterLive,
    },
    {
      id: 'tv-guide',
      icon: LayoutGrid,
      label: 'Guide',
      ariaLabel: 'Toggle TV channel guide',
      onClick: onToggleGuide,
    },
    {
      id: 'tv-github',
      icon: GithubIcon,
      label: 'GitHub',
      ariaLabel: 'Jump to GitHub channel',
      onClick: () => onJumpChannel(GITHUB_CHANNEL_NUMBER),
    },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-30 select-none font-[family-name:var(--font-plus-jakarta)]">
      {/* Classic plain-text fading TV channel label */}
      {!isLive && (
        <div
          aria-live="polite"
          className={`fixed left-6 top-14 transition-opacity duration-500 ${
            snapshot.osdVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span
            className="text-sm font-semibold tracking-wide text-zinc-100 sm:text-base"
            style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.85)' }}
          >
            {snapshot.osdText}
          </span>
        </div>
      )}

      {/* Zoomed-in Broadcast Channel View aligned inside the 3D OLED screen */}
      {isLive && liveProject && (
        <div
          ref={liveBoxRef}
          role="dialog"
          aria-label={`Channel ${snapshot.channelNumber} ${liveProject.title}`}
          className="pointer-events-auto fixed flex flex-col overflow-hidden border border-white/20 bg-[#101218] text-[#f3efe6] transition-opacity duration-200"
          style={{ left: '-9999px', top: '-9999px', width: '0px', height: '0px', opacity: 0 }}
        >
          {/* Generated Broadcast Studio Texture */}
          <img
            src="/tv/channel-backdrop.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0e1118]/55 via-[#0e1118]/35 to-[#16120e]/45"
          />

          {/* Clean Borderless Top Channel Strip */}
          <div className="relative z-10 flex shrink-0 items-center justify-between gap-4 border-b border-white/15 px-5 py-2.5 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#e2b874]" />
              <span className="font-semibold text-[#f3efe6]">
                Ch {String(snapshot.channelNumber).padStart(2, '0')}
              </span>
              <span className="hidden truncate text-white/60 sm:inline">
                · {liveProject.kicker}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  setLiveEmbedId(null);
                  onPrevChannel();
                }}
                className="cursor-pointer text-white/80 hover:text-[#e2b874]"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={() => {
                  setLiveEmbedId(null);
                  onNextChannel();
                }}
                className="cursor-pointer text-white/80 hover:text-[#e2b874]"
              >
                Next →
              </button>
              <button
                type="button"
                onClick={onExitLive}
                className="cursor-pointer font-semibold text-[#f3efe6] underline underline-offset-4 hover:text-[#e2b874]"
              >
                Close [Esc]
              </button>
            </div>
          </div>

          {/* Main Broadcast Program Content */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-4 sm:px-8">
            <div className="my-auto grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              {/* Left: Editorial Bold Serif Title, Tagline, Description & Stack */}
              <div className="lg:col-span-6">
                <div className="text-xs font-medium text-[#e2b874]">
                  Featured Project · 0{snapshot.channelNumber}
                </div>

                <h1 className="mt-1 font-[family-name:var(--font-tv-serif)] text-2xl font-bold leading-tight tracking-tight text-[#f3efe6] sm:text-3xl">
                  {liveProject.title}
                </h1>

                <p className="mt-1 font-[family-name:var(--font-tv-serif)] text-sm font-bold italic text-[#d8c49f] sm:text-base">
                  {liveProject.tagline}
                </p>

                <p className="mt-2.5 text-xs leading-relaxed text-white/85 sm:text-sm">
                  {liveProject.description}
                </p>

                <div className="mt-3.5 border-t border-white/15 pt-2.5 text-xs">
                  <span className="font-semibold text-[#e2b874]">Tech stack: </span>
                  <span className="text-white/85">{liveProject.stack.join(' · ')}</span>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                  {liveProject.sourceUrl && (
                    <a
                      href={liveProject.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#f3efe6] underline underline-offset-4 hover:text-[#e2b874]"
                    >
                      GitHub Source ↗
                    </a>
                  )}
                  {liveProject.liveUrl && !isSmallViewport && (
                    <button
                      type="button"
                      onClick={() =>
                        setLiveEmbedId((cur) => (cur === liveProject.id ? null : liveProject.id))
                      }
                      className="cursor-pointer font-semibold text-[#e2b874] underline underline-offset-4 hover:text-white"
                    >
                      {showLiveIframe ? 'Show Video Feed' : 'Interactive Site'}
                    </button>
                  )}
                  {liveProject.liveUrl && (
                    <a
                      href={liveProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white/80 underline underline-offset-4 hover:text-white"
                    >
                      Open Live Site ↗
                    </a>
                  )}
                </div>
              </div>

              {/* Right: Clean Preview Monitor + Box-Free Channel Guide List */}
              <div className="lg:col-span-6">
                <div className="overflow-hidden border border-white/20">
                  <div className="relative aspect-video w-full bg-[#090b10]">
                    {showLiveIframe ? (
                      <>
                        {iframeLoadedId !== activeLiveId && (
                          <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-xs text-white/75">
                            Loading interactive view...
                          </div>
                        )}
                        <iframe
                          key={liveProject.id}
                          src={liveProject.liveUrl}
                          title={liveProject.title}
                          loading="eager"
                          referrerPolicy="no-referrer-when-downgrade"
                          onLoad={() => setIframeLoadedId(liveProject.id)}
                          onError={() => {
                            setLiveEmbedId(null);
                            onIframeFallback(liveProject);
                          }}
                          className={`relative z-10 h-full w-full border-0 transition-opacity duration-200 ${
                            iframeLoadedId === activeLiveId
                              ? 'bg-white opacity-100'
                              : 'pointer-events-none opacity-0'
                          }`}
                        />
                      </>
                    ) : (
                      <video
                        key={liveProject.videoUrl}
                        src={liveProject.videoUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                </div>

                {/* Borderless / No-Black-Box Channel Switcher */}
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
                  {TV_PROJECT_CHANNELS.map((ch) => {
                    const isCurrent = ch.channelNumber === liveProject.channelNumber;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setLiveEmbedId(null);
                          onJumpChannel(ch.channelNumber);
                        }}
                        className={`cursor-pointer border-b pb-0.5 transition-colors ${
                          isCurrent
                            ? 'border-[#e2b874] font-semibold text-[#f3efe6]'
                            : 'border-transparent text-white/60 hover:text-white'
                        }`}
                      >
                        0{ch.channelNumber} · {ch.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Spotlight Channel Navigation Dock (desk view only) */}
      {!isLive && (
        <div className="fixed bottom-16 left-1/2 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 flex-col items-center gap-1.5 px-2 text-center sm:bottom-4">
          {embedFallbackUrl && (
            <div
              className="pointer-events-auto flex items-center gap-2 text-xs font-medium text-amber-200"
              style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.9)' }}
            >
              <span>
                Embed unavailable —{' '}
                <a
                  href={embedFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-white"
                >
                  Open in new tab ↗
                </a>
              </span>
              <button
                type="button"
                onClick={onDismissEmbedFallback}
                className="cursor-pointer text-zinc-300 hover:text-white"
                aria-label="Dismiss link"
              >
                ×
              </button>
            </div>
          )}

          <div className="pointer-events-auto">
            <MacOsDeskDock items={dockItems} activeIndex={dockActiveIndex} />
          </div>
        </div>
      )}
    </div>
  );
}
