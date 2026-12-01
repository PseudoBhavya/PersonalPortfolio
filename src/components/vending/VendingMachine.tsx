'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  ListFilter,
  Gamepad2,
  Sparkles,
} from 'lucide-react';
import { VendingScene } from './VendingScene';
import { VENDING_ITEMS, VendingItem, getSlotCodeForIndex } from './vendingConfig';
import { VendingDeliveredCard } from './VendingDeliveredCard';
import { VendingAccessibleList } from './VendingAccessibleList';
import { vendingAudio } from './vendingAudio';

interface VendingMachineProps {
  onClose: () => void;
}

export const VendingMachine: React.FC<VendingMachineProps> = ({ onClose }) => {
  const [viewMode, setViewMode] = useState<'3d' | 'list'>('3d');
  const [deliveredItem, setDeliveredItem] = useState<VendingItem | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isReducedMotion, setIsReducedMotion] = useState(false);

  // Check prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setIsReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const toggleSound = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    vendingAudio.setMuted(nextMuted);
    if (!nextMuted) {
      vendingAudio.playKeypadBeep(900);
    }
  };

  const handleSelectItem = (item: VendingItem) => {
    setDeliveredItem(item);
  };

  return (
    // Outer Radiant Gradient Shell with Multi-Color Purple/Fuchsia Glow
    <div className="p-[2.5px] rounded-3xl bg-gradient-to-br from-purple-500 via-fuchsia-500 to-indigo-600 shadow-[0_0_60px_rgba(168,85,247,0.45)] w-full max-w-4xl max-h-[92vh] flex flex-col relative select-none">
      {/* Background Neon Blobs for Deep Ambience */}
      <div className="absolute -top-20 -left-20 w-72 h-72 bg-purple-600/35 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -right-20 w-72 h-72 bg-fuchsia-600/30 rounded-full blur-3xl pointer-events-none" />

      {/* Main Glassmorphic Container with Rich Purple Tones */}
      <div className="relative flex flex-col h-full w-full bg-gradient-to-b from-[#140b24]/95 via-[#0d0618]/98 to-[#06020c] backdrop-blur-2xl rounded-[22px] p-5 sm:p-6 text-white overflow-hidden shadow-2xl">
        {/* ============================================================== */}
        {/* 1. HEADER (Bold Typography, Gradient Badges, Controls)         */}
        {/* ============================================================== */}
        <div className="flex items-center justify-between pb-3.5 border-b border-purple-500/25 mb-3 z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-ping" />
              <span className="font-mono text-[11px] font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-fuchsia-300 to-pink-300 uppercase">
                COMMUNICATION & INQUIRIES
              </span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <span className="bg-gradient-to-r from-white via-purple-100 to-fuchsia-200 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(192,132,252,0.6)]">
                Socials & Contact
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 border border-purple-400/50 text-purple-200 shadow-[0_0_12px_rgba(168,85,247,0.4)]">
                <Sparkles className="w-3 h-3 text-fuchsia-400" />
                3D VENDING MACHINE
              </span>
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {/* Skip the Game / Accessible List Toggle */}
            <button
              onClick={() => {
                setViewMode(viewMode === '3d' ? 'list' : '3d');
                vendingAudio.playKeypadBeep(750);
              }}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-900/60 to-fuchsia-900/60 hover:from-purple-800 hover:to-fuchsia-800 border border-purple-400/50 text-purple-100 font-mono text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              aria-label={
                viewMode === '3d' ? 'Skip the game and view plain list' : 'Return to 3D Vending Game'
              }
              title={
                viewMode === '3d' ? 'Skip the game and view plain list' : 'Return to 3D Vending Game'
              }
            >
              {viewMode === '3d' ? (
                <>
                  <ListFilter className="w-4 h-4 text-fuchsia-300" />
                  <span className="hidden sm:inline">Skip the game</span>
                  <span className="sm:hidden">List</span>
                </>
              ) : (
                <>
                  <Gamepad2 className="w-4 h-4 text-fuchsia-300" />
                  <span>3D Machine</span>
                </>
              )}
            </button>

            {/* Audio Mute/Unmute */}
            <button
              onClick={toggleSound}
              className="w-8 h-8 rounded-xl bg-[#1c122e] border border-purple-500/40 hover:border-purple-400 text-purple-300 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-[0_0_12px_rgba(168,85,247,0.25)] active:scale-95"
              aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-zinc-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-purple-300" />
              )}
            </button>

            {/* Close Modal Button */}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-[#1c122e] border border-purple-500/40 hover:border-fuchsia-400 text-zinc-400 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-[0_0_12px_rgba(168,85,247,0.25)] active:scale-95"
              aria-label="Close"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 2. BODY CONTENT (3D VENDING CANVAS OR ACCESSIBLE LIST)         */}
        {/* ============================================================== */}
        <div className="flex-1 min-h-0 relative flex flex-col overflow-hidden">
          {viewMode === '3d' ? (
            <div className="relative flex-1 w-full h-full min-h-[460px] flex flex-col justify-between">
              {/* 3D Scene Frame with Radiant Purple Ambient Border */}
              <div className="flex-1 w-full h-full relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#1c0e33] via-[#0f071e] to-[#07030e] border-2 border-purple-500/40 shadow-[inset_0_0_50px_rgba(168,85,247,0.35)]">
                <VendingScene
                  onSelectItem={handleSelectItem}
                  selectedDeliveredItem={deliveredItem}
                  onClearDeliveredItem={() => setDeliveredItem(null)}
                  isReducedMotion={isReducedMotion}
                />
              </div>

              {/* Quick Slot Access Pill Bar */}
              <div className="pt-2.5 pb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="flex items-center gap-1.5 text-purple-200 text-[11px] font-bold">
                  <span className="text-fuchsia-400">⚡ QUICK DISPENSE:</span>
                  <span className="hidden sm:inline text-zinc-300 font-normal">
                    Click coin to insert, or select a slot:
                  </span>
                </div>

                {/* Direct Slot Keyboard-Focusable Quick Buttons with Purple Glow */}
                <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5">
                  {VENDING_ITEMS.map((item, idx) => {
                    const code = getSlotCodeForIndex(idx, item.slotCode);
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectItem(item)}
                        className="px-2.5 py-1 rounded-lg bg-gradient-to-b from-[#24153d] to-[#160b29] hover:from-purple-700 hover:to-fuchsia-700 border border-purple-400/40 hover:border-purple-300 text-purple-200 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer text-[11px] font-bold active:scale-95 whitespace-nowrap shadow-[0_0_8px_rgba(168,85,247,0.2)]"
                        aria-label={`Slot ${code}: ${item.name}`}
                        title={`Select ${code} - ${item.name}`}
                      >
                        <span className="text-fuchsia-300 font-extrabold">{code}</span>
                        <Icon size={12} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <VendingAccessibleList />
          )}
        </div>

        {/* ============================================================== */}
        {/* 3. DELIVERED ITEM CARD POPUP (When item drops and tray opens)  */}
        {/* ============================================================== */}
        {deliveredItem && (
          <VendingDeliveredCard
            item={deliveredItem}
            onClose={() => setDeliveredItem(null)}
          />
        )}

        {/* ============================================================== */}
        {/* 4. FOOTER (Status and Response Guarantee)                     */}
        {/* ============================================================== */}
        <div className="pt-3 border-t border-purple-500/20 mt-2 flex items-center justify-between text-xs font-mono z-10">
          <div className="flex items-center gap-2 text-zinc-400">
            <span className="text-purple-300 font-bold">RESPONSE PROTOCOL</span>
            <span className="text-purple-600">•</span>
            <span className="hidden sm:inline text-zinc-400">
              AUTONOMOUS 3D DISPATCH
            </span>
          </div>
          <span className="text-fuchsia-300 font-black tracking-wider drop-shadow-[0_0_8px_rgba(232,121,249,0.7)]">
            WITHIN 24 HOURS
          </span>
        </div>
      </div>
    </div>
  );
};
