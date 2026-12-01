'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';

interface HangingPendantProps {
  mode: 'day' | 'night';
  onToggle: () => void;
}

export const HangingPendant: React.FC<HangingPendantProps> = ({ mode, onToggle }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Rest length of the hanging lanyard / pull cord
  const REST_LENGTH = 145;
  const PENDANT_RADIUS = 21; // 42px diameter refined medallion

  // Physics state
  const posRef = useRef({ x: 0, y: 35 });
  const velRef = useRef({ vx: 0, vy: 8 });
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, clientY: 0, time: 0 });
  const hasPulledRef = useRef(false);

  // Render state
  const [coords, setCoords] = useState({ x: 0, y: REST_LENGTH, angle: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Subtle acoustic chime on toggle using Web Audio API
  const playToggleSound = useCallback((toNight: boolean) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (toNight) {
        osc.frequency.setValueAtTime(540, now);
        osc.frequency.exponentialRampToValueAtTime(360, now + 0.12);
      } else {
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(580, now + 0.12);
      }

      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      // Audio can be blocked before first user gesture
    }
  }, []);

  // Physics animation loop: Damped spring pendulum
  useEffect(() => {
    let animId: number;

    const updatePhysics = () => {
      if (!isDraggingRef.current) {
        const x0 = 0; // anchor X
        const y0 = 0; // anchor Y

        const dx = posRef.current.x - x0;
        const dy = posRef.current.y - y0;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;

        // Spring tension restoring to REST_LENGTH
        const kSpring = 0.09;
        const fSpring = -kSpring * (dist - REST_LENGTH);

        // Direction unit vector
        const ux = dx / dist;
        const uy = dy / dist;

        // Gravity & pendulum restoring force
        const gravity = 0.55;
        const ax = fSpring * ux - (gravity * dx) / REST_LENGTH;
        const ay = fSpring * uy + gravity;

        // Damping
        const damping = 0.945;
        velRef.current.vx = (velRef.current.vx + ax) * damping;
        velRef.current.vy = (velRef.current.vy + ay) * damping;

        // Position update
        posRef.current.x += velRef.current.vx;
        posRef.current.y += velRef.current.vy;

        // Top boundary constraint
        if (posRef.current.y < 35) {
          posRef.current.y = 35;
          velRef.current.vy = Math.abs(velRef.current.vy) * 0.3;
        }

        // Natural swing tilt angle (degrees)
        const angle = Math.atan2(posRef.current.x, posRef.current.y) * (180 / Math.PI);

        setCoords({
          x: posRef.current.x,
          y: posRef.current.y,
          angle: angle * 0.7,
        });
      }

      animId = requestAnimationFrame(updatePhysics);
    };

    animId = requestAnimationFrame(updatePhysics);
    return () => cancelAnimationFrame(animId);
  }, [REST_LENGTH]);

  // Pointer drag event handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    isDraggingRef.current = true;
    setIsDragging(true);
    hasPulledRef.current = false;

    dragStartRef.current = {
      x: coords.x,
      y: coords.y,
      clientY: e.clientY,
      time: Date.now(),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const anchorX = rect.left + rect.width / 2;
    const anchorY = rect.top;

    const targetX = e.clientX - anchorX;
    const targetY = Math.max(40, e.clientY - anchorY);

    // Limit maximum stretch
    const dist = Math.sqrt(targetX * targetX + targetY * targetY);
    const maxDist = REST_LENGTH * 2.2;
    let finalX = targetX;
    let finalY = targetY;

    if (dist > maxDist) {
      finalX = (targetX / dist) * maxDist;
      finalY = (targetY / dist) * maxDist;
    }

    velRef.current.vx = (finalX - posRef.current.x) * 0.45;
    velRef.current.vy = (finalY - posRef.current.y) * 0.45;

    posRef.current.x = finalX;
    posRef.current.y = finalY;

    // Detect intentional pull
    if (finalY - REST_LENGTH > 25) {
      hasPulledRef.current = true;
    }

    const angle = Math.atan2(finalX, finalY) * (180 / Math.PI);
    setCoords({ x: finalX, y: finalY, angle: angle * 0.7 });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignored
    }

    isDraggingRef.current = false;
    setIsDragging(false);

    const elapsed = Date.now() - dragStartRef.current.time;
    const dragDeltaY = e.clientY - dragStartRef.current.clientY;

    // Toggle on pull or click
    if (hasPulledRef.current || (elapsed < 350 && Math.abs(dragDeltaY) < 15)) {
      playToggleSound(mode === 'day');
      onToggle();

      // Tactile rebound impulse
      velRef.current.vy -= 6;
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-50 pointer-events-none select-none"
      style={{ width: '300px', height: '360px', overflow: 'visible' }}
    >
      {/* SVG Canvas for the Hanging Metallic Cord */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        style={{ left: 0, top: 0 }}
      >
        <defs>
          <linearGradient id="metalCordGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#27272a" />
            <stop offset="50%" stopColor="#71717a" />
            <stop offset="100%" stopColor="#27272a" />
          </linearGradient>

          <linearGradient id="metalRingGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="40%" stopColor="#a1a1aa" />
            <stop offset="100%" stopColor="#3f3f46" />
          </linearGradient>
        </defs>

        {/* Minimal Flush Ceiling Anchor */}
        <rect
          x={150 - 6}
          y={0}
          width={12}
          height={3}
          rx={1}
          fill="url(#metalCordGrad)"
        />

        {/* Sleek, Minimal Metallic Pull Cord */}
        {(() => {
          const startX = 150;
          const startY = 3;
          const endX = 150 + coords.x;
          const endY = coords.y - PENDANT_RADIUS;

          // Midpoint with natural physical sag
          const midX = (startX + endX) / 2;
          const midY = (startY + endY) / 2 + 6;

          return (
            <g>
              {/* Subtle cord shadow */}
              <path
                d={`M ${startX} ${startY} Q ${midX + 1} ${midY + 2} ${endX} ${endY}`}
                fill="none"
                stroke="rgba(0,0,0,0.4)"
                strokeWidth={3}
                strokeLinecap="round"
              />
              {/* Fine Metallic Cable */}
              <path
                d={`M ${startX} ${startY} Q ${midX} ${midY} ${endX} ${endY}`}
                fill="none"
                stroke="url(#metalCordGrad)"
                strokeWidth={1.75}
                strokeLinecap="round"
              />
            </g>
          );
        })()}

        {/* Minimalist Top O-Ring Connector */}
        <g
          transform={`translate(${150 + coords.x}, ${coords.y - PENDANT_RADIUS}) rotate(${coords.angle})`}
        >
          <circle cx={0} cy={-3} r={3} fill="none" stroke="url(#metalRingGrad)" strokeWidth={1.5} />
        </g>
      </svg>

      {/* Interactive Circular Pendant Medallion (Minimalist Luxury Design) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="absolute pointer-events-auto cursor-grab active:cursor-grabbing group touch-none select-none flex items-center justify-center"
        style={{
          width: `${PENDANT_RADIUS * 2}px`,
          height: `${PENDANT_RADIUS * 2}px`,
          left: `calc(50% + ${coords.x}px - ${PENDANT_RADIUS}px)`,
          top: `${coords.y - PENDANT_RADIUS}px`,
          transform: `rotate(${coords.angle}deg)`,
          transformOrigin: 'center center',
          transition: isDragging ? 'none' : 'box-shadow 0.2s',
        }}
        title="Pull or click to toggle day/night"
      >
        {/* Outer Minimalist Precision Metal Bezel */}
        <div
          className="relative w-full h-full rounded-full flex items-center justify-center shadow-[0_12px_28px_rgba(0,0,0,0.65),0_2px_6px_rgba(0,0,0,0.4)] transition-all duration-200 group-hover:scale-110 active:scale-95"
          style={{
            background:
              mode === 'day'
                ? 'linear-gradient(145deg, #52525b 0%, #18181b 100%)'
                : 'linear-gradient(145deg, #3f3f46 0%, #09090b 100%)',
            border: '1px solid rgba(255, 255, 255, 0.22)',
            boxShadow:
              mode === 'day'
                ? '0 8px 24px -4px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.4), 0 0 16px rgba(251,191,36,0.15)'
                : '0 8px 24px -4px rgba(0,0,0,0.8), inset 0 1px 1px rgba(255,255,255,0.25), 0 0 16px rgba(129,140,248,0.15)',
          }}
        >
          {/* Subtle Inner Lens Face */}
          <div
            className="w-[32px] h-[32px] rounded-full flex items-center justify-center relative overflow-hidden transition-all duration-500"
            style={{
              background:
                mode === 'day'
                  ? 'radial-gradient(circle at 35% 35%, #27272a 0%, #09090b 100%)'
                  : 'radial-gradient(circle at 35% 35%, #18181b 0%, #030712 100%)',
            }}
          >
            {/* Day Theme: Minimalist Line-Art Sun */}
            <div
              className={`absolute inset-0 flex items-center justify-center transition-all duration-500 ${
                mode === 'day' ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 rotate-90'
              }`}
            >
              <svg
                className="w-4 h-4 text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            </div>

            {/* Night Theme: Minimalist Line-Art Moon */}
            <div
              className={`absolute inset-0 flex items-center justify-center transition-all duration-500 ${
                mode === 'night' ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 -rotate-90'
              }`}
            >
              <svg
                className="w-4 h-4 text-indigo-200 drop-shadow-[0_0_6px_rgba(165,180,252,0.6)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
