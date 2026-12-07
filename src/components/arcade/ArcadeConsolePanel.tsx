'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useAudio } from '@/context/AudioContext';
import { ArcadeThreeBackdrop } from './ArcadeThreeBackdrop';
import {
  ARCADE_GAMES,
  SPRITE_PALETTE,
  readArcadeBest,
  type ArcadeCategory,
  type ArcadeGameMeta,
} from './arcadeData';
import { mountArcadeGame, playConsoleStartSound } from './arcadeGames';
import './arcadeConsole.css';

interface ArcadeConsolePanelProps {
  onClose: () => void;
}

type FilterTab = 'all' | ArcadeCategory;

const PixelSprite: React.FC<{ sprite: string[]; size?: number }> = ({ sprite, size = 28 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 8, 8);
    sprite.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        const color = SPRITE_PALETTE[ch];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 1, 1);
        }
      });
    });
  }, [sprite]);

  return (
    <canvas
      ref={canvasRef}
      width={8}
      height={8}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className="shrink-0"
    />
  );
};

const readAllBestLabels = (): Record<string, string | null> => {
  const next: Record<string, string | null> = {};
  for (const g of ARCADE_GAMES) {
    next[g.id] = readArcadeBest(g.id);
  }
  return next;
};

export const ArcadeConsolePanel: React.FC<ArcadeConsolePanelProps> = ({ onClose }) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { isMuted } = useAudio();

  const [activeGame, setActiveGame] = useState<ArcadeGameMeta | null>(null);
  const [soundMuted, setSoundMuted] = useState<boolean>(isMuted);
  const [bestLabels, setBestLabels] = useState<Record<string, string | null>>(readAllBestLabels);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');

  const mutedRef = useRef<boolean>(soundMuted);
  const gameBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    mutedRef.current = soundMuted;
  }, [soundMuted]);

  const filteredGames = useMemo(() => {
    if (filterTab === 'all') return ARCADE_GAMES;
    return ARCADE_GAMES.filter((g) => g.category === filterTab);
  }, [filterTab]);

  const exitActiveGame = () => {
    setActiveGame(null);
    setBestLabels(readAllBestLabels());
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (activeGame) {
          setActiveGame(null);
          setBestLabels(readAllBestLabels());
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeGame, onClose]);

  useEffect(() => {
    if (!activeGame || !gameBodyRef.current) return;
    playConsoleStartSound(() => mutedRef.current);
    const cleanup = mountArcadeGame(activeGame.id, gameBodyRef.current, () => mutedRef.current);
    return () => {
      cleanup();
    };
  }, [activeGame]);

  const devCount = ARCADE_GAMES.filter((g) => g.category === 'dev').length;
  const arcadeCount = ARCADE_GAMES.filter((g) => g.category === 'arcade').length;

  return (
    <div
      data-testid="arcade-console-panel"
      className="arc-console-root relative w-full h-full overflow-y-auto overflow-x-hidden bg-[#070914] text-[#f4f6ff] flex flex-col"
    >
      {/* Low-res Pixelated 3D Hardware & Game Objects Background */}
      <ArcadeThreeBackdrop reducedMotion={prefersReducedMotion} />

      {/* Subtle top/bottom gradient scrim so pixelated 3D objects pop cleanly around center */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(7, 9, 20, 0.22) 0%, rgba(7, 9, 20, 0.72) 100%)',
        }}
      />

      {/* Slim Retro Hardware Top Deck */}
      <header className="relative z-20 shrink-0 bg-[#101326]/95 border-b-2 border-[#283157] px-4 sm:px-7 py-2.5">
        <div className="max-w-[1160px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={activeGame ? exitActiveGame : onClose}
              className="px-2.5 py-1.5 bg-[#1e2648] hover:bg-[#2c396b] text-[#f4f6ff] text-[10px] border border-[#3e4f88] shadow-[2px_2px_0_#070914] cursor-pointer transition-colors"
            >
              {activeGame ? '[ESC] COVER BAY' : '[ESC] DESK'}
            </button>

            <div className="hidden sm:flex items-center gap-2 text-[10px] text-[#9fb0cc]">
              <span className="inline-block w-2 h-2 bg-[#38b764]" aria-hidden="true" />
              <span>BHAVYA-16 SYSTEM</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-block px-2.5 py-1 bg-[#070914] text-[#ffd166] text-[10px] border border-[#283157]">
              {activeGame ? `ROM // #${activeGame.slot}` : `${ARCADE_GAMES.length}-IN-1 DEV ROMS`}
            </span>
            <button
              type="button"
              onClick={() => setSoundMuted((prev) => !prev)}
              className="px-2.5 py-1.5 bg-[#070914] hover:bg-[#1a1f3c] text-[#73eff7] text-[10px] border border-[#2f3b68] cursor-pointer transition-colors"
            >
              {soundMuted ? 'SFX OFF' : 'SFX ON'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Cover Page / CRT Active Viewport */}
      <main className="relative z-10 flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-7 pt-5 pb-12 flex flex-col">
        {!activeGame ? (
          <>
            {/* Open Retro Cover Hero Integrated Directly Above the Pixelated 3D Backdrop */}
            <section className="text-center pt-1 pb-5 flex flex-col items-center">
              <div className="inline-flex items-center gap-2 text-[10px] tracking-[0.16em] text-[#73eff7] mb-1.5">
                <span aria-hidden="true">◆</span>
                <span>90S RETRO ARCADE CONSOLE // {ARCADE_GAMES.length}-IN-1 DEV EDITION</span>
                <span aria-hidden="true">◆</span>
              </div>

              <h1
                className="arc-font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#ffd166]"
                style={{ textShadow: '3px 3px 0 #b13e53, 5px 5px 0 #070914' }}
              >
                ARCADE VAULT
              </h1>

              <p className="mt-1.5 text-[11px] text-[#c7d3ea] max-w-lg leading-relaxed">
                Select any game cartridge below to boot on the CRT monitor · local high scores saved
              </p>

              {/* Compact Category Tabs */}
              <div className="mt-3.5 inline-flex items-center border-2 border-[#252e52] bg-[#0b0e1e] p-0.5 shadow-[3px_3px_0_#070914]">
                {(
                  [
                    { id: 'all', label: `ALL (${ARCADE_GAMES.length})` },
                    { id: 'dev', label: `CODING (${devCount})` },
                    { id: 'arcade', label: `ARCADE (${arcadeCount})` },
                  ] as const
                ).map((tab) => {
                  const selected = filterTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterTab(tab.id)}
                      className={`px-3 py-1 text-[10px] cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#ffd166] text-[#070914] font-bold'
                          : 'text-[#9fb0cc] hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Compact Redesigned Small Game Cartridge Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredGames.map((game) => {
                const best = bestLabels[game.id];
                return (
                  <motion.button
                    key={game.id}
                    type="button"
                    data-testid={`arcade-card-${game.id}`}
                    onClick={() => setActiveGame(game)}
                    whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                    whileTap={prefersReducedMotion ? undefined : { y: 1 }}
                    transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
                    className="group text-left bg-[#12162c]/95 hover:bg-[#191f3d] border-2 border-[#2a335c] hover:border-[#4b5b9c] flex flex-col justify-between overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-[#73eff7] transition-colors"
                    style={{
                      boxShadow: `inset 0 3px 0 ${game.color}, 3px 3px 0 #070914`,
                    }}
                  >
                    {/* Slim Cartridge Molded Grip Header */}
                    <div className="px-2.5 pt-2 pb-1 flex items-center justify-between gap-2 border-b border-[#202749] bg-[#0e1224]/90">
                      <span
                        className="text-[9px] font-bold tracking-wider"
                        style={{ color: game.color }}
                      >
                        #{game.slot} · {game.genre}
                      </span>
                      {best ? (
                        <span className="text-[9px] text-[#ffd166] truncate max-w-[90px]">
                          {best}
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="text-[8px] tracking-widest text-[#3b4776]"
                        >
                          |||
                        </span>
                      )}
                    </div>

                    {/* Small Card Core: Pixel Icon + Compact Title + Tight Tagline */}
                    <div className="px-2.5 py-2.5 flex items-start gap-2.5 flex-1">
                      <div className="w-10 h-10 bg-[#070914] border border-[#2a335c] flex items-center justify-center shrink-0 mt-0.5">
                        <PixelSprite sprite={game.sprite} size={26} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2
                          className="arc-font-display text-[14px] sm:text-[15px] font-bold leading-tight tracking-tight truncate"
                          style={{ color: game.color }}
                        >
                          {game.title}
                        </h2>
                        <p className="mt-1 text-[10px] leading-[1.32] text-[#b4c2dc] line-clamp-2">
                          {game.subtitle}
                        </p>
                      </div>
                    </div>

                    {/* Compact Bottom Connector Footer */}
                    <div className="px-2.5 py-1.5 bg-[#090c1a] border-t border-[#1e2544] flex items-center justify-between gap-2 text-[9px]">
                      <span className="text-[#8092b4] truncate">{game.controls}</span>
                      <span
                        className="font-bold tracking-wide transition-transform duration-150 group-hover:translate-x-0.5 shrink-0"
                        style={{ color: game.color }}
                      >
                        PLAY ▸
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </>
        ) : (
          /* Active Game CRT Monitor Viewport */
          <div className="my-auto w-full max-w-[780px] mx-auto pb-6">
            <div className="arc-crt-shell">
              <div
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-[#070914]"
                style={{ backgroundColor: activeGame.color }}
              >
                <div className="flex items-center gap-2.5">
                  <PixelSprite sprite={activeGame.sprite} size={22} />
                  <span className="arc-font-display text-sm sm:text-base font-bold tracking-wide">
                    {activeGame.title}.ROM
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={exitActiveGame}
                    className="px-2.5 py-1 bg-[#070914] text-[#f4f6ff] text-[10px] cursor-pointer hover:bg-[#1a1f3d]"
                  >
                    ✕ EXIT
                  </button>
                </div>
              </div>

              <div ref={gameBodyRef} className="arc-crt-body mt-3" />

              <div className="pt-2.5 px-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#9fb0cc]">
                <span>CONTROLS: {activeGame.controls}</span>
                <span>ESC FOR COVER PAGE</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ArcadeConsolePanel;
