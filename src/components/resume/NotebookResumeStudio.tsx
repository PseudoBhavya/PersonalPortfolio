'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward, Printer, RotateCcw, Sparkles } from 'lucide-react';
import { BHAVYA_EXACT_RESUME } from './resumeData';

interface NotebookResumeStudioProps {
  onClose: () => void;
}

type StudioPhase = 'building' | 'complete';

interface AgentCursorDef {
  id: string;
  label: string;
  action: string;
  color: string;
  colorEnd: string;
  glow: string;
}

const AGENT_CURSORS: AgentCursorDef[] = [
  {
    id: 'architect',
    label: 'Architect',
    action: 'Structuring grid',
    color: '#06b6d4',
    colorEnd: '#3b82f6',
    glow: 'rgba(6, 182, 212, 0.55)',
  },
  {
    id: 'header',
    label: 'Header Agent',
    action: 'Composing identity',
    color: '#a855f7',
    colorEnd: '#ec4899',
    glow: 'rgba(168, 85, 247, 0.55)',
  },
  {
    id: 'skills',
    label: 'Skills Agent',
    action: 'Mapping 10 stacks',
    color: '#f43f5e',
    colorEnd: '#fb7185',
    glow: 'rgba(244, 63, 94, 0.5)',
  },
  {
    id: 'projects',
    label: 'Projects Agent',
    action: 'Writing 5 builds',
    color: '#f59e0b',
    colorEnd: '#ea580c',
    glow: 'rgba(245, 158, 11, 0.55)',
  },
  {
    id: 'coursework',
    label: 'Academic Agent',
    action: 'Syncing coursework',
    color: '#10b981',
    colorEnd: '#14b8a6',
    glow: 'rgba(16, 185, 129, 0.52)',
  },
  {
    id: 'polish',
    label: 'Polish Agent',
    action: 'Balancing layout',
    color: '#6366f1',
    colorEnd: '#38bdf8',
    glow: 'rgba(99, 102, 241, 0.55)',
  },
];

// Slow, deliberate 13-second frame-paced choreography so every section & cursor sweep stays smooth & visible
const BUILD_DURATION_MS = 13000;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutSine(t: number): number {
  const c = clamp01(t);
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

function sliceTyping(text: string, p: number): string {
  const progress = clamp01(p);
  if (progress <= 0) return '';
  if (progress >= 1) return text;
  const count = Math.max(1, Math.floor(text.length * progress));
  return text.slice(0, count);
}

interface CursorKeyframe {
  t: number;
  xPct: number;
  yPct: number;
}

const CURSOR_PATHS: Record<string, CursorKeyframe[]> = {
  architect: [
    { t: 0.0, xPct: 8, yPct: 4 },
    { t: 0.14, xPct: 88, yPct: 9 },
    { t: 0.28, xPct: 16, yPct: 22 },
    { t: 0.45, xPct: 84, yPct: 38 },
    { t: 0.64, xPct: 18, yPct: 58 },
    { t: 0.82, xPct: 84, yPct: 78 },
    { t: 0.94, xPct: 54, yPct: 94 },
    { t: 1.0, xPct: 96, yPct: 98 },
  ],
  header: [
    { t: 0.0, xPct: 24, yPct: 3 },
    { t: 0.1, xPct: 68, yPct: 5 },
    { t: 0.22, xPct: 32, yPct: 11 },
    { t: 0.36, xPct: 76, yPct: 16 },
    { t: 0.52, xPct: 20, yPct: 24 },
    { t: 0.7, xPct: 86, yPct: 40 },
  ],
  skills: [
    { t: 0.06, xPct: 80, yPct: 8 },
    { t: 0.18, xPct: 22, yPct: 16 },
    { t: 0.3, xPct: 72, yPct: 24 },
    { t: 0.44, xPct: 28, yPct: 31 },
    { t: 0.6, xPct: 76, yPct: 46 },
    { t: 0.78, xPct: 24, yPct: 62 },
  ],
  projects: [
    { t: 0.2, xPct: 14, yPct: 28 },
    { t: 0.36, xPct: 52, yPct: 37 },
    { t: 0.5, xPct: 76, yPct: 48 },
    { t: 0.64, xPct: 26, yPct: 59 },
    { t: 0.78, xPct: 74, yPct: 71 },
    { t: 0.92, xPct: 22, yPct: 82 },
  ],
  coursework: [
    { t: 0.48, xPct: 82, yPct: 52 },
    { t: 0.66, xPct: 28, yPct: 68 },
    { t: 0.78, xPct: 68, yPct: 79 },
    { t: 0.88, xPct: 30, yPct: 85 },
    { t: 0.98, xPct: 80, yPct: 89 },
  ],
  polish: [
    { t: 0.58, xPct: 48, yPct: 64 },
    { t: 0.74, xPct: 72, yPct: 77 },
    { t: 0.86, xPct: 24, yPct: 89 },
    { t: 0.94, xPct: 68, yPct: 95 },
    { t: 1.0, xPct: 92, yPct: 97 },
  ],
};

function sampleCursorPath(
  id: string,
  normT: number
): { xPct: number; yPct: number; opacity: number; tiltDeg: number; pulse: number } {
  const keys = CURSOR_PATHS[id] ?? CURSOR_PATHS.architect;
  const startT = keys[0].t;
  const endT = keys[keys.length - 1].t;
  if (normT <= startT || normT >= endT) {
    const boundary = normT <= startT ? keys[0] : keys[keys.length - 1];
    return { xPct: boundary.xPct, yPct: boundary.yPct, opacity: 0, tiltDeg: 0, pulse: 0 };
  }

  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (normT >= a.t && normT <= b.t) {
      const local = easeInOutSine((normT - a.t) / Math.max(0.001, b.t - a.t));
      const span = endT - startT;
      const fadeIn = clamp01((normT - startT) / Math.max(0.04, span * 0.14));
      const fadeOut = clamp01((endT - normT) / Math.max(0.04, span * 0.16));
      const dx = b.xPct - a.xPct;
      const tiltDeg = Math.max(-18, Math.min(18, dx * 0.22));
      const pulse = 0.5 + 0.5 * Math.sin(normT * Math.PI * 16 + i);
      return {
        xPct: a.xPct + dx * local,
        yPct: a.yPct + (b.yPct - a.yPct) * local,
        opacity: Math.min(fadeIn, fadeOut),
        tiltDeg,
        pulse,
      };
    }
  }
  return { xPct: 50, yPct: 50, opacity: 0, tiltDeg: 0, pulse: 0 };
}

function TypingCaret({ color, active }: { color: string; active: boolean }) {
  if (!active) return null;
  return (
    <span
      aria-hidden="true"
      className="ml-0.5 inline-block h-[0.92em] w-[2.5px] align-text-bottom animate-pulse"
      style={{
        backgroundColor: color,
        boxShadow: `0 0 8px ${color}`,
      }}
    />
  );
}

interface WireframeBlockProps {
  active: boolean;
  progress: number;
  label: string;
  accentColor: string;
  children: React.ReactNode;
}

function WireframeBlock({
  active,
  progress,
  label,
  accentColor,
  children,
}: WireframeBlockProps) {
  const isWorking = active && progress > 0.01 && progress < 0.99;
  const fade = !active ? 0 : progress < 0.05 ? clamp01(progress / 0.05) : progress > 0.95 ? clamp01((1 - progress) / 0.05) : 0.9;

  return (
    <div className="relative">
      {isWorking && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-3 -inset-y-1.5 z-20 rounded-sm transition-opacity duration-300"
          style={{
            opacity: fade,
            border: `1.5px dashed ${accentColor}`,
            backgroundColor: `${accentColor}0d`,
            boxShadow: `0 0 24px ${accentColor}1a`,
          }}
        >
          <span
            className="absolute -top-1 -left-1 h-2 w-2 bg-white"
            style={{ border: `1.5px solid ${accentColor}` }}
          />
          <span
            className="absolute -top-1 -right-1 h-2 w-2 bg-white"
            style={{ border: `1.5px solid ${accentColor}` }}
          />
          <span
            className="absolute -bottom-1 -left-1 h-2 w-2 bg-white"
            style={{ border: `1.5px solid ${accentColor}` }}
          />
          <span
            className="absolute -bottom-1 -right-1 h-2 w-2 bg-white"
            style={{ border: `1.5px solid ${accentColor}` }}
          />
          <span
            className="absolute -top-5 right-0 rounded-t px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white shadow-sm"
            style={{ backgroundColor: accentColor }}
          >
            {label}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

export const NotebookResumeStudio: React.FC<NotebookResumeStudioProps> = ({ onClose }) => {
  const [phase, setPhase] = useState<StudioPhase>('building');
  const [progress, setProgress] = useState(0);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const accumMsRef = useRef<number>(0);
  const viewportRef = useRef<HTMLElement | null>(null);
  const userScrolledRef = useRef<boolean>(false);

  const resume = BHAVYA_EXACT_RESUME;

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const finishBuildImmediately = useCallback(() => {
    stopLoop();
    setProgress(1);
    setPhase('complete');
  }, [stopLoop]);

  const startBuildSequence = useCallback(() => {
    stopLoop();
    userScrolledRef.current = false;
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setProgress(1);
      setPhase('complete');
      return;
    }

    setProgress(0);
    setPhase('building');
    accumMsRef.current = 0;
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      // Clamp frame delta so transient heavy mounts never jump past agent sweeps
      const dtMs = Math.min(55, Math.max(0, now - lastFrameRef.current));
      lastFrameRef.current = now;
      accumMsRef.current += dtMs;
      const p = clamp01(accumMsRef.current / BUILD_DURATION_MS);
      setProgress(p);

      // Gentle auto-follow scroll so the viewer watches bottom sections get typed too
      const vp = viewportRef.current;
      if (vp && !userScrolledRef.current && p > 0.26) {
        const maxScroll = Math.max(0, vp.scrollHeight - vp.clientHeight);
        const scrollRatio = easeInOutSine((p - 0.26) / 0.66);
        vp.scrollTop = maxScroll * scrollRatio;
      }

      if (p >= 1) {
        rafRef.current = null;
        setPhase('complete');
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [stopLoop]);

  // Launch agentic build automatically upon pressing the notebook
  useEffect(() => {
    const id = window.requestAnimationFrame(() => startBuildSequence());
    return () => {
      window.cancelAnimationFrame(id);
      stopLoop();
    };
  }, [startBuildSequence, stopLoop]);

  // Escape key returns cleanly to desk
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        stopLoop();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, stopLoop]);

  const eff = phase === 'complete' ? 1 : progress;

  // Deliberately staggered curves across the 12-second build
  const headerP = clamp01((eff - 0.02) / 0.16);
  const summaryP = clamp01((eff - 0.14) / 0.18);
  const skillsP = clamp01((eff - 0.24) / 0.24);
  const projectsP = clamp01((eff - 0.36) / 0.42);
  const courseworkP = clamp01((eff - 0.68) / 0.18);
  const footerP = clamp01((eff - 0.78) / 0.20);

  const stageLabel =
    eff < 0.18
      ? 'Composing identity & executive summary'
      : eff < 0.42
      ? 'Mapping technical skills matrix'
      : eff < 0.76
      ? 'Assembling 5 engineering projects'
      : eff < 0.94
      ? 'Adding coursework, certifications & leadership'
      : 'Finalizing editorial resume layout';

  return (
    <div
      data-testid="notebook-resume-studio"
      className="fixed inset-0 z-50 flex flex-col bg-[#07080d] text-[#ededef] font-sans overflow-hidden select-none print:static print:overflow-visible print:bg-white print:text-black"
    >
      {/* Subtle Ambient Color Aura Behind Document (Hidden on Print) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 print:hidden"
        style={{
          background:
            'radial-gradient(circle at 20% 18%, rgba(168, 85, 247, 0.11), transparent 42%), radial-gradient(circle at 82% 24%, rgba(6, 182, 212, 0.1), transparent 40%), radial-gradient(circle at 52% 86%, rgba(245, 158, 11, 0.08), transparent 44%)',
        }}
      />

      {/* Minimalist Top Bar */}
      <header className="relative z-20 shrink-0 flex items-center justify-between px-5 sm:px-8 py-3.5 border-b border-[#1c1d27] bg-[#090a10]/95 print:hidden">
        <button
          type="button"
          data-testid="resume-esc-back"
          onClick={() => {
            stopLoop();
            onClose();
          }}
          className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.08em] text-[#a1a1aa] hover:text-white transition-colors cursor-pointer"
        >
          <span className="rounded border border-[#2c2c38] bg-[#14151e] px-1.5 py-0.5 text-[10px] text-[#e4e4e7]">
            ESC
          </span>
          <span>Back to Desk</span>
        </button>

        <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.12em]">
          <span className="hidden sm:inline-flex items-center gap-2 text-[#a1a1aa]">
            <span
              className={`h-2 w-2 rounded-full ${
                phase === 'building' ? 'bg-cyan-400 animate-ping' : 'bg-emerald-400'
              }`}
              aria-hidden="true"
            />
            <span>NOTEBOOK // AGENTIC RESUME BUILD</span>
          </span>
        </div>
      </header>

      {/* Scrollable Sheet Viewport */}
      <main
        ref={viewportRef}
        data-testid="resume-document-viewport"
        onWheel={() => {
          userScrolledRef.current = true;
        }}
        onTouchStart={() => {
          userScrolledRef.current = true;
        }}
        className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-8 pt-7 pb-28 print:overflow-visible print:p-0"
      >
        <div className="relative mx-auto w-full max-w-[840px]">
          {/* Live Colorful Animated Multi-Agent Cursors */}
          {phase === 'building' && (
            <div
              data-testid="agent-cursors-layer"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 overflow-visible print:hidden"
            >
              {AGENT_CURSORS.map((agent) => {
                const pos = sampleCursorPath(agent.id, eff);
                if (pos.opacity <= 0.02) return null;

                // Subtle trailing comet dots behind the flying cursor
                const trail1 = sampleCursorPath(agent.id, eff - 0.016);
                const trail2 = sampleCursorPath(agent.id, eff - 0.032);
                const trail3 = sampleCursorPath(agent.id, eff - 0.048);

                return (
                  <React.Fragment key={agent.id}>
                    {[trail3, trail2, trail1].map((tr, tIdx) => (
                      <div
                        key={tIdx}
                        className="absolute left-0 top-0 rounded-full"
                        style={{
                          left: `${tr.xPct}%`,
                          top: `${tr.yPct}%`,
                          width: `${5 + tIdx * 2}px`,
                          height: `${5 + tIdx * 2}px`,
                          backgroundColor: agent.color,
                          opacity: tr.opacity * (0.14 + tIdx * 0.14) * pos.opacity,
                          transform: 'translate(-50%, -50%)',
                          boxShadow: `0 0 10px ${agent.glow}`,
                        }}
                      />
                    ))}

                    <div
                      data-testid={`agent-cursor-${agent.id}`}
                      className="absolute left-0 top-0"
                      style={{
                        left: `${pos.xPct}%`,
                        top: `${pos.yPct}%`,
                        opacity: pos.opacity,
                        transform: 'translate(-2px, -2px)',
                      }}
                    >
                      {/* Pulsing click/activity halo right at cursor tip */}
                      <span
                        className="absolute -left-3 -top-3 h-7 w-7 rounded-full"
                        style={{
                          border: `1.5px solid ${agent.color}`,
                          opacity: (1 - pos.pulse) * 0.65,
                          transform: `scale(${0.65 + pos.pulse * 0.95})`,
                        }}
                      />
                      <span
                        className="absolute -left-2 -top-2 h-5 w-5 rounded-full blur-[5px]"
                        style={{
                          background: agent.glow,
                          opacity: 0.75,
                        }}
                      />

                      {/* Dynamic banking gradient cursor pointer */}
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 20 20"
                        fill="none"
                        style={{
                          transform: `rotate(${pos.tiltDeg.toFixed(1)}deg)`,
                          filter: `drop-shadow(0 3px 8px ${agent.glow})`,
                        }}
                      >
                        <path
                          d="M2.5 2L17 8.4L10.3 10.7L8 17.5L2.5 2Z"
                          fill={agent.color}
                          stroke="#ffffff"
                          strokeWidth="1.4"
                          strokeLinejoin="round"
                        />
                      </svg>

                      {/* Vibrant gradient agent pill tag */}
                      <div
                        className="ml-4 -mt-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white shadow-lg"
                        style={{
                          background: `linear-gradient(135deg, ${agent.color}, ${agent.colorEnd})`,
                          boxShadow: `0 6px 18px ${agent.glow}`,
                        }}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                        <span>{agent.label}</span>
                        <span className="text-white/80 font-normal">· {agent.action}</span>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* Crisp Editorial Paper Sheet matching Exact Attached 2-Page Resume */}
          <article
            data-testid="resume-sheet"
            className="relative rounded-md border border-[#27272e] bg-[#ffffff] text-[#111114] px-6 sm:px-11 py-8 sm:py-10 shadow-[0_24px_75px_rgba(0,0,0,0.85)] select-text print:border-0 print:shadow-none print:px-0 print:py-0"
          >
            {/* 1. Header */}
            <WireframeBlock
              active={phase === 'building'}
              progress={headerP}
              label="Header Agent"
              accentColor="#a855f7"
            >
              <header className="text-center pb-3">
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#09090b] min-h-[2.1rem]">
                  {sliceTyping(resume.header.name, headerP)}
                  <TypingCaret color="#a855f7" active={phase === 'building' && headerP > 0 && headerP < 0.7} />
                </h1>
                <p className="mt-0.5 text-[13.5px] font-medium text-[#18181b] min-h-[1.2rem]">
                  {sliceTyping(resume.header.roleLine, clamp01((headerP - 0.18) / 0.82))}
                </p>
                <div
                  className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] text-[#27272a]"
                  style={{ opacity: clamp01((headerP - 0.38) / 0.62) }}
                >
                  <span>{resume.header.location}</span>
                  <span>|</span>
                  <span>{resume.header.phone}</span>
                  <span>|</span>
                  <a
                    href={`mailto:${resume.header.email}`}
                    className="underline decoration-[#9ca3af] hover:text-black"
                  >
                    {resume.header.email}
                  </a>
                  <span>|</span>
                  <a
                    href={resume.header.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1d4ed8] underline decoration-[#93c5fd] hover:text-[#1e3a8a]"
                  >
                    {resume.header.github}
                  </a>
                  <span>|</span>
                  <a
                    href={resume.header.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1d4ed8] underline decoration-[#93c5fd] hover:text-[#1e3a8a]"
                  >
                    {resume.header.portfolio}
                  </a>
                </div>
              </header>
            </WireframeBlock>

            {/* 2. PROFESSIONAL SUMMARY */}
            <div className="mt-3">
              <WireframeBlock
                active={phase === 'building'}
                progress={summaryP}
                label="Summary"
                accentColor="#06b6d4"
              >
                <section style={{ opacity: clamp01(summaryP * 4) }}>
                  <h2 className="border-b border-[#18181b] pb-0.5 text-[12.5px] font-bold uppercase tracking-[0.04em] text-[#09090b]">
                    Professional Summary
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-[1.48] text-[#18181b] min-h-[4.2rem]">
                    {sliceTyping(resume.summary, summaryP)}
                    <TypingCaret color="#06b6d4" active={phase === 'building' && summaryP > 0 && summaryP < 0.99} />
                  </p>
                </section>
              </WireframeBlock>
            </div>

            {/* 3. TECHNICAL SKILLS */}
            <div className="mt-4">
              <WireframeBlock
                active={phase === 'building'}
                progress={skillsP}
                label="Skills Agent"
                accentColor="#f43f5e"
              >
                <section style={{ opacity: clamp01(skillsP * 4) }}>
                  <h2 className="border-b border-[#18181b] pb-0.5 text-[12.5px] font-bold uppercase tracking-[0.04em] text-[#09090b]">
                    Technical Skills
                  </h2>
                  <div className="mt-1.5 space-y-1 text-[12.5px] leading-[1.42] text-[#18181b]">
                    {resume.skills.map((row, idx) => {
                      const rowP = clamp01((skillsP - idx * 0.065) / 0.34);
                      const lineActive = phase === 'building' && rowP > 0.04 && rowP < 0.98;
                      return (
                        <div key={row.category} style={{ opacity: clamp01(rowP * 2.2) }}>
                          <span className="font-bold text-[#09090b]">{row.category}: </span>
                          <span>{sliceTyping(row.items, rowP)}</span>
                          <TypingCaret color="#f43f5e" active={lineActive} />
                        </div>
                      );
                    })}
                  </div>
                </section>
              </WireframeBlock>
            </div>

            {/* 4. PROJECTS (All 5 exact projects verbatim from Pages 1-2) */}
            <div className="mt-4">
              <WireframeBlock
                active={phase === 'building'}
                progress={projectsP}
                label="Projects Agent"
                accentColor="#f59e0b"
              >
                <section style={{ opacity: clamp01(projectsP * 4) }}>
                  <h2 className="border-b border-[#18181b] pb-0.5 text-[12.5px] font-bold uppercase tracking-[0.04em] text-[#09090b]">
                    Projects
                  </h2>
                  <div className="mt-2 space-y-3">
                    {resume.projects.map((proj, pIdx) => {
                      const projP = clamp01((projectsP - pIdx * 0.145) / 0.42);
                      return (
                        <div key={proj.name} style={{ opacity: clamp01(projP * 2.2) }}>
                          <div className="flex flex-wrap items-baseline gap-x-1.5 text-[13px] leading-snug text-[#09090b]">
                            <span className="font-bold">
                              {sliceTyping(`${proj.name} — ${proj.tagline}`, clamp01(projP * 1.4))}
                            </span>
                            {(proj.liveUrl || proj.githubUrl) && projP > 0.25 && (
                              <span className="inline-flex items-center gap-1.5 text-[12px]">
                                <span>—</span>
                                {proj.liveUrl && (
                                  <a
                                    href={proj.liveUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#1d4ed8] underline decoration-[#93c5fd] hover:text-[#1e3a8a]"
                                  >
                                    Live Demo
                                  </a>
                                )}
                                {proj.liveUrl && proj.githubUrl && <span>|</span>}
                                {proj.githubUrl && (
                                  <a
                                    href={proj.githubUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#1d4ed8] underline decoration-[#93c5fd] hover:text-[#1e3a8a]"
                                  >
                                    GitHub
                                  </a>
                                )}
                              </span>
                            )}
                          </div>

                          <p className="italic text-[12px] text-[#3f3f46] mt-0.5">
                            {sliceTyping(proj.stackLine, clamp01((projP - 0.12) / 0.5))}
                          </p>

                          <ul className="mt-1 space-y-0.5 text-[12.5px] leading-[1.42] text-[#18181b]">
                            {proj.bullets.map((bullet, bIdx) => {
                              const bP = clamp01(
                                (projP - 0.16 - bIdx * (0.45 / Math.max(1, proj.bullets.length))) / 0.38
                              );
                              if (bP <= 0 && phase === 'building') {
                                return (
                                  <li key={bullet} className="flex gap-2 opacity-0">
                                    <span>•</span>
                                    <span>{bullet}</span>
                                  </li>
                                );
                              }
                              return (
                                <li key={bullet} className="flex gap-2">
                                  <span className="text-[#18181b]">•</span>
                                  <span>
                                    {sliceTyping(bullet, bP)}
                                    <TypingCaret color="#f59e0b" active={phase === 'building' && bP > 0.03 && bP < 0.98} />
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </WireframeBlock>
            </div>

            {/* 5. ACADEMIC COURSEWORK (IN PROGRESS) */}
            <div className="mt-4">
              <WireframeBlock
                active={phase === 'building'}
                progress={courseworkP}
                label="Academic Agent"
                accentColor="#10b981"
              >
                <section style={{ opacity: clamp01(courseworkP * 2.1) }}>
                  <h2 className="border-b border-[#18181b] pb-0.5 text-[12.5px] font-bold uppercase tracking-[0.04em] text-[#09090b]">
                    Academic Coursework (In Progress)
                  </h2>
                  <div className="mt-1.5 space-y-2 text-[12.5px] leading-[1.42] text-[#18181b]">
                    {resume.coursework.map((cw, cIdx) => {
                      const cwP = clamp01((courseworkP - cIdx * 0.28) / 0.72);
                      return (
                        <div key={cw.title}>
                          <p className="font-bold text-[#09090b]">
                            {phase === 'complete' ? cw.title : sliceTyping(cw.title, clamp01(cwP * 1.4))}
                          </p>
                          {cw.bullets && (
                            <ul className="mt-0.5 space-y-0.5">
                              {cw.bullets.map((b, bIdx) => {
                                const bp =
                                  phase === 'complete'
                                    ? 1
                                    : clamp01((cwP - 0.12 - bIdx * 0.14) / 0.48);
                                return (
                                  <li key={b} className="flex gap-2">
                                    <span>•</span>
                                    <span>
                                      {sliceTyping(b, bp)}
                                      <TypingCaret color="#10b981" active={phase === 'building' && bp > 0.03 && bp < 0.98} />
                                    </span>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </WireframeBlock>
            </div>

            {/* 6. CERTIFICATIONS, EDUCATION & LEADERSHIP */}
            <div className="mt-4">
              <WireframeBlock
                active={phase === 'building'}
                progress={footerP}
                label="Polish Agent"
                accentColor="#6366f1"
              >
                <div className="space-y-4" style={{ opacity: clamp01(footerP * 2.0) }}>
                  <section>
                    <h2 className="border-b border-[#18181b] pb-0.5 text-[12.5px] font-bold uppercase tracking-[0.04em] text-[#09090b]">
                      Certifications
                    </h2>
                    <ul className="mt-1.5 space-y-0.5 text-[12.5px] leading-[1.42] text-[#18181b]">
                      {resume.certifications.map((cert, i) => (
                        <li key={cert} className="flex gap-2">
                          <span>•</span>
                          <span>{sliceTyping(cert, clamp01((footerP - i * 0.14) / 0.5))}</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section>
                    <h2 className="border-b border-[#18181b] pb-0.5 text-[12.5px] font-bold uppercase tracking-[0.04em] text-[#09090b]">
                      Education
                    </h2>
                    <p className="mt-1.5 text-[13px] font-bold text-[#09090b]">
                      {sliceTyping(resume.education.degree, clamp01((footerP - 0.2) / 0.5))}
                    </p>
                    <p className="text-[12.5px] text-[#18181b]">
                      {sliceTyping(resume.education.institution, clamp01((footerP - 0.28) / 0.5))}
                    </p>
                  </section>

                  <section>
                    <h2 className="border-b border-[#18181b] pb-0.5 text-[12.5px] font-bold uppercase tracking-[0.04em] text-[#09090b]">
                      Leadership &amp; Activities
                    </h2>
                    <ul className="mt-1.5 space-y-0.5 text-[12.5px] leading-[1.42] text-[#18181b]">
                      {resume.leadership.map((item, i) => {
                        const lp =
                          phase === 'complete'
                            ? 1
                            : clamp01((footerP - 0.35 - i * 0.18) / 0.42);
                        return (
                          <li key={item} className="flex gap-2">
                            <span>•</span>
                            <span>
                              {sliceTyping(item, lp)}
                              <TypingCaret color="#6366f1" active={phase === 'building' && lp > 0.03 && lp < 0.98} />
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                </div>
              </WireframeBlock>
            </div>
          </article>
        </div>
      </main>

      {/* Premium Bottom Control Dock with Live Multi-Agent Progress & Actions */}
      <div
        data-testid="resume-bottom-bar"
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[65] max-w-[calc(100vw-2rem)] flex flex-wrap items-center justify-center gap-3 rounded-xl border border-[#282a38] bg-[#0f1018]/95 px-4 py-2.5 text-xs shadow-[0_14px_40px_rgba(0,0,0,0.85)] print:hidden"
      >
        {phase === 'building' ? (
          <>
            {/* Live colorful agent swatches */}
            <div className="flex items-center gap-1" aria-hidden="true">
              {AGENT_CURSORS.map((a) => (
                <span
                  key={a.id}
                  className="h-2 w-2 rounded-full animate-pulse"
                  style={{
                    backgroundColor: a.color,
                    boxShadow: `0 0 8px ${a.glow}`,
                  }}
                />
              ))}
            </div>
            <span
              data-testid="resume-build-status"
              className="font-mono text-[11px] tracking-[0.04em] text-[#e4e4ec]"
            >
              {stageLabel} · {Math.round(eff * 100)}%
            </span>
            <span className="h-3.5 w-px bg-[#2b2d3c]" />
            <button
              type="button"
              data-testid="resume-skip-btn"
              onClick={finishBuildImmediately}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#34374a] bg-[#191b27] px-3 py-1 font-mono text-[11px] text-white hover:border-[#6366f1] transition-colors cursor-pointer"
            >
              <FastForward className="h-3 w-3 text-cyan-400" />
              <span>Skip Build</span>
            </button>
          </>
        ) : (
          <>
            <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Resume assembled</span>
            </span>
            <span className="hidden sm:inline h-3.5 w-px bg-[#2b2d3c]" />
            <button
              type="button"
              data-testid="resume-print-pdf"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#09090b] hover:bg-[#e4e4e7] transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Save / Print PDF</span>
            </button>
            <button
              type="button"
              data-testid="resume-replay-btn"
              onClick={startBuildSequence}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#34374a] bg-[#191b27] px-3.5 py-1.5 font-mono text-[11px] text-[#e4e4e7] hover:border-[#a855f7] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3 text-purple-400" />
              <span>Replay Build</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default NotebookResumeStudio;
