'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useAudio } from '@/context/AudioContext';
import { ArcadeThreeBackdrop } from './ArcadeThreeBackdrop';
import {
  ARCADE_GAMES,
  SPRITE_PALETTE,
  readArcadeBest,
  type ArcadeGameMeta,
} from './arcadeData';
import { mountArcadeGame, playConsoleStartSound } from './arcadeGames';
import './arcadeConsole.css';

interface ArcadeConsolePanelProps {
  onClose: () => void;
}

const PixelSprite: React.FC<{ sprite: string[]; size?: number }> = ({ sprite, size = 56 }) => {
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

  const mutedRef = useRef<boolean>(soundMuted);
  const gameBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    mutedRef.current = soundMuted;
  }, [soundMuted]);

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

  return (
    <div
      data-testid="arcade-console-panel"
      className="arc-console-root relative w-full h-full overflow-y-auto overflow-x-hidden bg-[#090a15] text-[#f4f4f4] flex flex-col"
    >
      {/* Three.js 3D Wireframe Retro Arcade Stage Behind Console */}
      <ArcadeThreeBackdrop reducedMotion={prefersReducedMotion} />

      {/* Top 90s Console Hardware Deck Bar */}
      <header className="relative z-20 shrink-0 bg-[#16192c] border-b-4 border-[#0b0c16] px-4 sm:px-8 py-4 shadow-[0_6px_0_rgba(11,12,22,0.85)]">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={activeGame ? exitActiveGame : onClose}
              className="px-3.5 py-2.5 bg-[#29366f] hover:bg-[#3b5dc9] active:translate-y-0.5 text-[#f4f4f4] text-[10px] sm:text-xs border-2 border-[#0b0c16] shadow-[3px_3px_0_#0b0c16] cursor-pointer"
            >
              {activeGame ? '[ESC] CARTRIDGE BAY' : '[ESC] BACK TO DESK'}
            </button>

            <div className="hidden md:flex items-center gap-2.5 text-[10px] text-[#a8bfd0]">
              <span className="inline-block w-2.5 h-2.5 bg-[#38b764] border border-[#0b0c16]" aria-hidden="true" />
              <span>BHAVYA-16 CONSOLE SYSTEM</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className="hidden sm:inline-block px-3 py-1.5 bg-[#0b0c16] text-[#ffcd75] text-[10px] border border-[#333c57]"
            >
              {activeGame ? `CART // ${activeGame.slot}` : '8 CARTRIDGES READY'}
            </span>
            <button
              type="button"
              onClick={() => setSoundMuted((prev) => !prev)}
              className="px-3.5 py-2.5 bg-[#0b0c16] hover:bg-[#1f2440] text-[#73eff7] text-[10px] sm:text-xs border-2 border-[#333c57] cursor-pointer"
            >
              {soundMuted ? 'SND OFF' : 'SND ON'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Console Viewport */}
      <main className="relative z-10 flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 pt-5 pb-20 flex flex-col">
        {!activeGame ? (
          <>
            {/* Chunky Console Marquee */}
            <div className="mb-5 bg-[#161a30] border-4 border-[#0b0c16] px-5 sm:px-7 py-4 shadow-[8px_8px_0_#0b0c16] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <p className="text-[10px] sm:text-xs text-[#73eff7] tracking-wider mb-1.5">
                  90S RETRO ARCADE CONSOLE // 8-IN-1 DEV EDITION
                </p>
                <h1 className="text-xl sm:text-2xl md:text-[26px] text-[#ffcd75] leading-snug tracking-wide drop-shadow-[3px_3px_0_#b13e53]">
                  SELECT CARTRIDGE
                </h1>
              </div>
              <p
                style={{ fontFamily: 'var(--font-vt323), ui-monospace, monospace' }}
                className="text-xl sm:text-2xl text-[#d4e1ed] max-w-md leading-tight"
              >
                Pick any cartridge below to boot on the CRT monitor. All 8 coding mini-games save local high scores.
              </p>
            </div>

            {/* Big, High-Visibility 8 Cartridge Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pb-6">
              {ARCADE_GAMES.map((game) => {
                const best = bestLabels[game.id];
                return (
                  <motion.button
                    key={game.id}
                    type="button"
                    data-testid={`arcade-card-${game.id}`}
                    onClick={() => setActiveGame(game)}
                    whileHover={prefersReducedMotion ? undefined : { y: -4 }}
                    whileTap={prefersReducedMotion ? undefined : { y: 2 }}
                    transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                    className="group text-left bg-[#1a1f38] hover:bg-[#242b4d] border-4 border-[#0b0c16] p-5 min-h-[240px] flex flex-col justify-between cursor-pointer focus-visible:outline-4 focus-visible:outline-[#73eff7]"
                    style={{
                      boxShadow: `inset 0 6px 0 ${game.color}, 6px 6px 0 #0b0c16`,
                    }}
                  >
                    <div>
                      {/* Top Slot Number + Genre Chip */}
                      <div className="flex items-center justify-between gap-2 mb-3.5 pt-1">
                        <span
                          className="text-[10px] px-2.5 py-1 bg-[#0b0c16] border border-[#333c57]"
                          style={{ color: game.color }}
                        >
                          SLOT {game.slot} · {game.genre}
                        </span>
                        {best && (
                          <span className="text-[9px] px-2 py-1 bg-[#0b0c16] text-[#ffcd75] border border-[#ffcd75]/40">
                            {best}
                          </span>
                        )}
                      </div>

                      {/* Large Pixel Icon + Retro Title */}
                      <div className="flex items-center gap-3.5 mb-3.5">
                        <div className="p-2 bg-[#0e1020] border-2 border-[#333c57] shrink-0">
                          <PixelSprite sprite={game.sprite} size={50} />
                        </div>
                        <h2
                          className="text-base sm:text-[17px] leading-snug tracking-wide"
                          style={{ color: game.color }}
                        >
                          {game.title}
                        </h2>
                      </div>

                      {/* Large Readable Cartridge Blurb */}
                      <p
                        style={{ fontFamily: 'var(--font-vt323), ui-monospace, monospace' }}
                        className="text-[22px] sm:text-2xl leading-[1.2] text-[#e8f1fa]"
                      >
                        {game.subtitle}
                      </p>
                    </div>

                    {/* Cartridge Action Footer */}
                    <div className="mt-4 pt-3.5 border-t-2 border-[#2d3659] flex items-center justify-between gap-2">
                      <span className="text-[9px] text-[#a8bfd0]">{game.controls}</span>
                      <span
                        className="px-3 py-2 text-[10px] text-[#0b0c16] font-bold transition-transform duration-150 group-hover:translate-x-0.5"
                        style={{ backgroundColor: game.color }}
                      >
                        START ▶
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </>
        ) : (
          /* Active Game CRT Monitor Viewport */
          <div className="my-auto w-full max-w-[820px] mx-auto pb-6">
            <div className="arc-crt-shell">
              <div
                className="flex items-center justify-between gap-3 px-4 py-3 text-[#0b0c16]"
                style={{ backgroundColor: activeGame.color }}
              >
                <div className="flex items-center gap-3">
                  <PixelSprite sprite={activeGame.sprite} size={24} />
                  <span className="text-xs sm:text-sm font-bold tracking-wide">
                    {activeGame.title}.EXE
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={exitActiveGame}
                    className="px-3 py-1.5 bg-[#0b0c16] text-[#f4f4f4] text-[10px] cursor-pointer hover:bg-[#1a1c2c]"
                  >
                    X EXIT
                  </button>
                </div>
              </div>

              <div ref={gameBodyRef} className="arc-crt-body mt-3" />

              <div className="pt-3 px-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#a8bfd0]">
                <span>CONTROLS: {activeGame.controls}</span>
                <span>PRESS ESC FOR CARTRIDGE BAY</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ArcadeConsolePanel;
