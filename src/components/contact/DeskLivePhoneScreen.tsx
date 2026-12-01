'use client';

import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Wifi } from 'lucide-react';
import { computeMatrix3dFromQuad } from '@/lib/homography';
import { LOCK_SCREEN_NOTIFICATIONS, useIstClock } from './bhavyaProfileData';

interface DeskLivePhoneScreenProps {
  deskWidth: number;
  deskHeight: number;
}

const SRC_W = 240;
const SRC_H = 382;

export const DeskLivePhoneScreen: React.FC<DeskLivePhoneScreenProps> = ({
  deskWidth,
  deskHeight,
}) => {
  const { time12, dateStr } = useIstClock();
  const [notifIndex, setNotifIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setNotifIndex((prev) => (prev + 1) % LOCK_SCREEN_NOTIFICATIONS.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [isPaused]);

  const matrixTransform = useMemo(() => {
    if (deskWidth <= 0 || deskHeight <= 0) return 'none';
    return computeMatrix3dFromQuad(SRC_W, SRC_H, [
      { x: 0.357 * deskWidth, y: 0.285 * deskHeight },
      { x: 0.440 * deskWidth, y: 0.283 * deskHeight },
      { x: 0.436 * deskWidth, y: 0.520 * deskHeight },
      { x: 0.352 * deskWidth, y: 0.520 * deskHeight },
    ]);
  }, [deskWidth, deskHeight]);

  const activeNotif = LOCK_SCREEN_NOTIFICATIONS[notifIndex];

  const handlePointerDown = (e: React.PointerEvent) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!swipeStartRef.current) return;
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;

    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
      setNotifIndex((prev) =>
        dx < 0
          ? (prev + 1) % LOCK_SCREEN_NOTIFICATIONS.length
          : (prev - 1 + LOCK_SCREEN_NOTIFICATIONS.length) % LOCK_SCREEN_NOTIFICATIONS.length
      );
    }
  };

  if (deskWidth <= 0 || deskHeight <= 0) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: `${SRC_W}px`,
        height: `${SRC_H}px`,
        transformOrigin: '0 0',
        transform: matrixTransform,
        zIndex: 38,
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      aria-label="iPhone live status and notifications"
      className="pointer-events-auto cursor-default select-none outline-none"
    >
      {/* Solid Matte Titanium Frame & Dark OLED Screen */}
      <div
        className="relative w-full h-full rounded-[32px] p-[5px] overflow-hidden bg-[#19191d] border border-white/15"
        style={{
          boxShadow: '-4px 10px 24px rgba(0,0,0,0.88), -1px 4px 10px rgba(0,0,0,0.92)',
        }}
      >
        <div className="relative w-full h-full rounded-[27px] overflow-hidden flex flex-col justify-between px-3.5 pt-2.5 pb-2.5 bg-[#09090b]">
          {/* Top Status Bar & Dynamic Island Pill (Neutral + Single Accent, Zero Green Dots) */}
          <div className="relative z-10 flex items-center justify-between text-[11px] font-sans font-semibold text-zinc-200 px-0.5">
            <span className="tracking-tight opacity-85">IST</span>

            <div className="px-3 py-[3.5px] rounded-full bg-black border border-zinc-800 flex items-center justify-center">
              <span className="text-[10px] font-mono text-[#f2a33a] font-semibold">
                Open to work
              </span>
            </div>

            <Wifi className="w-3.5 h-3.5 text-zinc-200 opacity-85" />
          </div>

          {/* Lock Screen Live IST Clock */}
          <div className="relative z-10 flex flex-col items-center text-center my-auto py-2">
            <span className="text-[12px] font-medium text-zinc-300">
              {dateStr}, Pune
            </span>
            <div
              className="text-[54px] leading-[1.0] font-bold tracking-tight text-white tabular-nums mt-0.5"
              style={{
                fontFamily: 'var(--font-display-typing), -apple-system, sans-serif',
              }}
            >
              {time12}
            </div>
            <span className="mt-1.5 text-[11px] text-zinc-400">
              Open to internships
            </span>
          </div>

          {/* Lock Screen Feed directly separated by hairline rules (no glass / no blur) */}
          <div className="relative z-10 flex flex-col gap-1.5 border-t border-zinc-800 pt-2.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-mono text-[#f2a33a] font-semibold truncate">
                {activeNotif.tag}
              </span>
              <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                {activeNotif.timeAgo}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeNotif.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="min-h-[78px] flex flex-col justify-center"
              >
                <p className="text-[13.5px] font-semibold text-white leading-[1.34] line-clamp-4">
                  {activeNotif.message}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Stepper Controls */}
            <div
              className="mt-1 pt-1.5 border-t border-zinc-800/80 flex items-center justify-between"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setNotifIndex(
                    (prev) =>
                      (prev - 1 + LOCK_SCREEN_NOTIFICATIONS.length) %
                      LOCK_SCREEN_NOTIFICATIONS.length
                  );
                }}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Previous notification"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-1.5">
                {LOCK_SCREEN_NOTIFICATIONS.map((n, idx) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setNotifIndex(idx);
                    }}
                    className={`h-1 rounded-full transition-all cursor-pointer ${
                      idx === notifIndex ? 'w-3.5 bg-white' : 'w-1.5 bg-white/30'
                    }`}
                    aria-label={`View notification ${idx + 1}`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setNotifIndex((prev) => (prev + 1) % LOCK_SCREEN_NOTIFICATIONS.length);
                }}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Next notification"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-col items-center pt-1.5">
              <span className="w-16 h-[3.5px] rounded-full bg-white/55" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
