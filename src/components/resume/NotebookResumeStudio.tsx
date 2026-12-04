'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, ArrowLeftRight, FastForward, ExternalLink } from 'lucide-react';
import {
  RESUME_VARIANTS,
  type ResumeDocumentData,
  type ResumeVariantId,
} from './resumeData';

interface NotebookResumeStudioProps {
  onClose: () => void;
}

type StudioPhase = 'select' | 'building' | 'complete';

interface AgentCursorDef {
  id: string;
  label: string;
  color: string;
  textColor: string;
}

const AGENT_CURSORS: AgentCursorDef[] = [
  { id: 'layout', label: 'Layout Agent', color: '#0284c7', textColor: '#ffffff' },
  { id: 'header', label: 'Header Agent', color: '#7c3aed', textColor: '#ffffff' },
  { id: 'experience', label: 'Experience Agent', color: '#059669', textColor: '#ffffff' },
  { id: 'projects', label: 'Projects Agent', color: '#d97706', textColor: '#ffffff' },
  { id: 'stack', label: 'Stack Agent', color: '#db2777', textColor: '#ffffff' },
  { id: 'polish', label: 'Polish Agent', color: '#2563eb', textColor: '#ffffff' },
];

const BUILD_DURATION_MS = 3750;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

function sliceTyping(text: string, p: number): string {
  const progress = clamp01(p);
  if (progress <= 0) return '';
  if (progress >= 1) return text;
  const count = Math.max(1, Math.floor(text.length * progress));
  return text.slice(0, count);
}

interface CursorKeyframe {
  t: number; // normalized [0..1]
  xPct: number; // relative % within document wrapper [0..100]
  yPct: number; // relative % within document height [0..100]
}

const CURSOR_PATHS: Record<string, CursorKeyframe[]> = {
  layout: [
    { t: 0.0, xPct: -12, yPct: 4 },
    { t: 0.14, xPct: 6, yPct: 3 },
    { t: 0.34, xPct: 93, yPct: 24 },
    { t: 0.62, xPct: 94, yPct: 72 },
    { t: 0.85, xPct: 88, yPct: 92 },
    { t: 1.0, xPct: 112, yPct: 96 },
  ],
  header: [
    { t: 0.0, xPct: 50, yPct: -10 },
    { t: 0.16, xPct: 28, yPct: 6 },
    { t: 0.32, xPct: 66, yPct: 9 },
    { t: 0.56, xPct: 44, yPct: 16 },
    { t: 0.84, xPct: 14, yPct: 8 },
    { t: 1.0, xPct: -14, yPct: -12 },
  ],
  experience: [
    { t: 0.0, xPct: -14, yPct: 46 },
    { t: 0.24, xPct: 16, yPct: 44 },
    { t: 0.45, xPct: 52, yPct: 48 },
    { t: 0.68, xPct: 26, yPct: 54 },
    { t: 0.86, xPct: 8, yPct: 52 },
    { t: 1.0, xPct: -16, yPct: 60 },
  ],
  projects: [
    { t: 0.0, xPct: 114, yPct: 58 },
    { t: 0.28, xPct: 76, yPct: 62 },
    { t: 0.52, xPct: 34, yPct: 70 },
    { t: 0.74, xPct: 68, yPct: 78 },
    { t: 0.88, xPct: 92, yPct: 76 },
    { t: 1.0, xPct: 116, yPct: 82 },
  ],
  stack: [
    { t: 0.0, xPct: 112, yPct: 28 },
    { t: 0.28, xPct: 24, yPct: 31 },
    { t: 0.48, xPct: 56, yPct: 33 },
    { t: 0.68, xPct: 82, yPct: 35 },
    { t: 0.88, xPct: 94, yPct: 32 },
    { t: 1.0, xPct: 115, yPct: 24 },
  ],
  polish: [
    { t: 0.0, xPct: 60, yPct: 112 },
    { t: 0.36, xPct: 22, yPct: 88 },
    { t: 0.64, xPct: 62, yPct: 90 },
    { t: 0.82, xPct: 48, yPct: 60 },
    { t: 0.91, xPct: 82, yPct: 94 },
    { t: 1.0, xPct: 112, yPct: 110 },
  ],
};

function sampleCursorPath(id: string, normT: number): { xPct: number; yPct: number; opacity: number } {
  const keys = CURSOR_PATHS[id] ?? CURSOR_PATHS.layout;
  if (normT <= keys[0].t) return { xPct: keys[0].xPct, yPct: keys[0].yPct, opacity: 0 };
  if (normT >= keys[keys.length - 1].t) {
    const last = keys[keys.length - 1];
    return { xPct: last.xPct, yPct: last.yPct, opacity: 0 };
  }

  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (normT >= a.t && normT <= b.t) {
      const local = easeOutCubic((normT - a.t) / Math.max(0.001, b.t - a.t));
      const fadeIn = clamp01(normT / 0.08);
      const fadeOut = clamp01((1 - normT) / 0.12);
      return {
        xPct: a.xPct + (b.xPct - a.xPct) * local,
        yPct: a.yPct + (b.yPct - a.yPct) * local,
        opacity: Math.min(fadeIn, fadeOut),
      };
    }
  }
  return { xPct: 50, yPct: 50, opacity: 0 };
}

interface WireframeBoxProps {
  active: boolean;
  fadeOpacity: number;
  label: string;
  accentColor: string;
  dimensions: string;
  children: React.ReactNode;
}

function WireframeBlock({
  active,
  fadeOpacity,
  label,
  accentColor,
  dimensions,
  children,
}: WireframeBoxProps) {
  const showGuides = active && fadeOpacity > 0.02;
  return (
    <div className="relative">
      {showGuides && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2 z-20"
          style={{
            opacity: fadeOpacity,
            border: `1px dashed ${accentColor}`,
          }}
        >
          {/* Corner Figma selection handles */}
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
          {/* Live pixel dimension tag */}
          <span
            className="absolute -top-5 right-0 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-white"
            style={{ backgroundColor: accentColor }}
          >
            {label} · {dimensions}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

export const NotebookResumeStudio: React.FC<NotebookResumeStudioProps> = ({ onClose }) => {
  const [phase, setPhase] = useState<StudioPhase>('select');
  const [variant, setVariant] = useState<ResumeVariantId>('concise');
  const [progress, setProgress] = useState(0); // [0..1]

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const resume: ResumeDocumentData = useMemo(() => RESUME_VARIANTS[variant], [variant]);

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

  const startBuildSequence = useCallback(
    (targetVariant: ResumeVariantId) => {
      stopLoop();
      setVariant(targetVariant);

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
      startTimeRef.current = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTimeRef.current;
        const p = clamp01(elapsed / BUILD_DURATION_MS);
        setProgress(p);
        if (p >= 1) {
          rafRef.current = null;
          setPhase('complete');
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [stopLoop]
  );

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  // Escape key returns cleanly to the 3D desk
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

  const handleSelectVariant = (id: ResumeVariantId) => {
    startBuildSequence(id);
  };

  const handleSwitchVariant = () => {
    const next: ResumeVariantId = variant === 'concise' ? 'normal' : 'concise';
    startBuildSequence(next);
  };

  // Choreographed phase curves
  const eff = phase === 'complete' ? 1 : progress;
  const wireframeFade =
    phase === 'complete'
      ? 0
      : eff < 0.08
      ? clamp01(eff / 0.08)
      : eff > 0.84
      ? clamp01((1 - eff) / 0.16)
      : 1;

  const headerTypeP = clamp01((eff - 0.10) / 0.24);
  const summaryTypeP = clamp01((eff - 0.18) / 0.26);
  const stackSnapP = clamp01((eff - 0.28) / 0.34);
  const expTypeP = clamp01((eff - 0.30) / 0.38);
  const projTypeP = clamp01((eff - 0.34) / 0.44);
  const polishP = clamp01((eff - 0.56) / 0.28);

  const stageLabel =
    eff < 0.25
      ? 'drawing layout grid & header'
      : eff < 0.65
      ? 'assembling sections in parallel'
      : 'running typographic polish';

  return (
    <div
      data-testid="notebook-resume-studio"
      className="fixed inset-0 z-50 flex flex-col bg-[#0a0a0a] text-[#ededef] font-sans overflow-hidden select-none"
    >
      {/* Top Minimalist Bar */}
      <header className="shrink-0 flex items-center justify-between px-5 sm:px-8 py-4 border-b border-[#1c1c20] bg-[#0a0a0a]">
        <button
          type="button"
          data-testid="resume-esc-back"
          onClick={() => {
            stopLoop();
            onClose();
          }}
          className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.1em] text-[#a1a1aa] hover:text-white transition-colors cursor-pointer"
        >
          <span className="rounded border border-[#2c2c34] bg-[#141418] px-1.5 py-0.5 text-[10px] text-[#e4e4e7]">
            ESC
          </span>
          <span>Back to Desk</span>
        </button>

        <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#71717a]">
          <span>NOTEBOOK // RESUME STUDIO</span>
          {phase !== 'select' && (
            <button
              type="button"
              onClick={() => {
                stopLoop();
                setPhase('select');
              }}
              className="hidden sm:inline-block rounded border border-[#26262c] bg-[#121216] px-2 py-0.5 text-[10px] text-[#d4d4d8] hover:border-[#52525b] cursor-pointer"
            >
              Formats
            </button>
          )}
        </div>
      </header>

      {/* STEP 1: Minimalist Format Selector */}
      {phase === 'select' && (
        <main
          data-testid="resume-selector-view"
          className="flex-1 flex flex-col items-center justify-center px-6 py-10 overflow-y-auto"
        >
          <div className="w-full max-w-4xl space-y-8">
            <div className="space-y-2 text-center sm:text-left">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#71717a]">
                Select Build Format
              </p>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Choose the resume you want assembled
              </h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(['concise', 'normal'] as ResumeVariantId[]).map((key) => {
                const item = RESUME_VARIANTS[key];
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`select-${item.id}-resume`}
                    onClick={() => handleSelectVariant(item.id)}
                    className="group text-left rounded-lg border border-[#242429] bg-[#101013] p-7 hover:border-[#52525b] hover:bg-[#141418] transition-colors cursor-pointer focus-visible:outline-none focus-visible:border-white"
                  >
                    <p className="font-mono text-xs tracking-[0.16em] text-[#a1a1aa] group-hover:text-white transition-colors">
                      {item.badgeLabel}
                    </p>
                    <p className="mt-4 text-base sm:text-lg font-medium leading-relaxed text-[#e4e4e7]">
                      {item.subtitle}
                    </p>
                    <div className="mt-6 flex items-center justify-between pt-4 border-t border-[#1e1e24] font-mono text-[11px] text-[#71717a] group-hover:text-[#d4d4d8]">
                      <span>
                        {item.id === 'concise'
                          ? '1-Page Executive Snapshot'
                          : 'Full Technical & Project CV'}
                      </span>
                      <span className="tracking-[0.12em] uppercase">Assemble →</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="text-center font-mono text-xs tracking-[0.06em] text-[#71717a]">
              You can switch between Concise and Normal anytime from the document controls.
            </p>
          </div>
        </main>
      )}

      {/* STEP 2 & COMPLETE: Document Assembly Canvas + Final Scrollable Resume */}
      {phase !== 'select' && (
        <main
          data-testid="resume-document-viewport"
          className="relative flex-1 overflow-y-auto px-4 sm:px-8 pt-8 pb-28 bg-[#0a0a0a]"
        >
          <div className="relative mx-auto w-full max-w-[820px]">
            {/* Agent Multi-Cursor Overlay (strictly scoped inside NotebookResumeStudio during building) */}
            {phase === 'building' && (
              <div
                data-testid="agent-cursors-layer"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-30 overflow-visible"
              >
                {AGENT_CURSORS.map((agent) => {
                  const pos = sampleCursorPath(agent.id, eff);
                  return (
                    <div
                      key={agent.id}
                      data-testid={`agent-cursor-${agent.id}`}
                      className="absolute left-0 top-0"
                      style={{
                        left: `${pos.xPct}%`,
                        top: `${pos.yPct}%`,
                        opacity: pos.opacity,
                        transform: 'translate(-2px, -2px)',
                      }}
                    >
                      {/* Figma / IDE Vector Cursor Arrow */}
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 18 18"
                        fill="none"
                        className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
                      >
                        <path
                          d="M2.2 1.8L15.2 7.4L9.2 9.5L7.1 15.4L2.2 1.8Z"
                          fill={agent.color}
                          stroke="#ffffff"
                          strokeWidth="1.2"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span
                        className="ml-3 -mt-1 inline-block whitespace-nowrap rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide shadow-sm"
                        style={{
                          backgroundColor: agent.color,
                          color: agent.textColor,
                        }}
                      >
                        {agent.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Centered Editorial Resume Sheet */}
            <article
              data-testid="resume-sheet"
              className="relative rounded-md border border-[#27272a] bg-[#fafaf9] text-[#111114] px-6 sm:px-11 py-8 sm:py-10 shadow-[0_20px_60px_rgba(0,0,0,0.75)] select-text"
            >
              {/* 1. Header Block */}
              <WireframeBlock
                active={phase === 'building'}
                fadeOpacity={wireframeFade}
                label="Header Grid"
                accentColor="#7c3aed"
                dimensions="720 × 96"
              >
                <header className="pb-5 border-b border-[#e4e4e7] text-center sm:text-left">
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                    <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#09090b] min-h-[2.25rem]">
                      {sliceTyping(resume.header.name, headerTypeP)}
                    </h2>
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#52525b]">
                      {variant === 'concise' ? 'Concise Snapshot' : 'Detailed CV'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#27272a] min-h-[1.25rem]">
                    {sliceTyping(resume.header.roleLine, clamp01((headerTypeP - 0.15) / 0.85))}
                  </p>
                  <div
                    className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-xs text-[#52525b]"
                    style={{ opacity: clamp01((headerTypeP - 0.35) / 0.65) }}
                  >
                    <span>{resume.header.location}</span>
                    <span>•</span>
                    <span>{resume.header.phone}</span>
                    <span>•</span>
                    <a
                      href={`mailto:${resume.header.email}`}
                      className="text-[#111114] underline decoration-[#d4d4d8] hover:decoration-[#111114]"
                    >
                      {resume.header.email}
                    </a>
                    <span>•</span>
                    <a
                      href={resume.header.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#111114] underline decoration-[#d4d4d8] hover:decoration-[#111114]"
                    >
                      {resume.header.github}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </header>
              </WireframeBlock>

              {/* 2. Summary */}
              <div className="mt-5">
                <WireframeBlock
                  active={phase === 'building'}
                  fadeOpacity={wireframeFade}
                  label="Summary"
                  accentColor="#0284c7"
                  dimensions="720 × 84"
                >
                  <section>
                    <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#52525b]">
                      Professional Summary
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#27272a] min-h-[3.5rem]">
                      {sliceTyping(resume.summary, summaryTypeP)}
                    </p>
                  </section>
                </WireframeBlock>
              </div>

              {/* 3. Tech Stack Alignment */}
              <div className="mt-6">
                <WireframeBlock
                  active={phase === 'building'}
                  fadeOpacity={wireframeFade}
                  label="Stack Align"
                  accentColor="#db2777"
                  dimensions="720 × 112"
                >
                  <section>
                    <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#52525b]">
                      Core Stack & Technical Skills
                    </h3>

                    {/* Monospace Snapped Tags */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {resume.coreStackTags.map((tag, idx) => {
                        const thresh = idx / resume.coreStackTags.length;
                        const visible = stackSnapP >= thresh * 0.85;
                        return (
                          <span
                            key={tag}
                            className="rounded border border-[#d4d4d8] bg-[#f4f4f5] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#18181b] transition-all duration-150"
                            style={{
                              opacity: visible ? 1 : 0,
                              transform: visible ? 'translateY(0)' : 'translateY(4px)',
                            }}
                          >
                            {tag}
                          </span>
                        );
                      })}
                    </div>

                    {/* Categorized Skill Lines */}
                    <div
                      className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-[#3f3f46]"
                      style={{ opacity: clamp01((stackSnapP - 0.3) / 0.7) }}
                    >
                      {resume.skillGroups.map((group) => (
                        <div key={group.category} className="leading-relaxed">
                          <span className="font-semibold text-[#111114]">{group.category}: </span>
                          {group.items.join(', ')}
                        </div>
                      ))}
                    </div>
                  </section>
                </WireframeBlock>
              </div>

              {/* 4. Experience Entries */}
              <div className="mt-6">
                <WireframeBlock
                  active={phase === 'building'}
                  fadeOpacity={wireframeFade}
                  label="Experience Block"
                  accentColor="#059669"
                  dimensions="340 × 120"
                >
                  <section>
                    <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#52525b]">
                      Experience
                    </h3>
                    <div className="mt-2.5 space-y-3">
                      {resume.experience.map((exp, idx) => {
                        const rowP = clamp01((expTypeP - idx * 0.22) / 0.56);
                        return (
                          <div
                            key={exp.organization}
                            className="border-l-2 border-[#d4d4d8] pl-3.5"
                            style={{ opacity: clamp01(rowP * 1.4) }}
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="text-sm font-semibold text-[#09090b]">
                                {sliceTyping(exp.organization, rowP)}
                              </span>
                              <span className="font-mono text-[11px] text-[#52525b]">
                                {exp.role} · {exp.period}
                              </span>
                            </div>
                            <ul className="mt-1 space-y-1 text-xs leading-relaxed text-[#3f3f46]">
                              {exp.bullets.map((bullet) => (
                                <li key={bullet} className="flex gap-2">
                                  <span className="text-[#71717a]">•</span>
                                  <span>{sliceTyping(bullet, rowP)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </WireframeBlock>
              </div>

              {/* 5. Projects Highlights */}
              <div className="mt-6">
                <WireframeBlock
                  active={phase === 'building'}
                  fadeOpacity={wireframeFade}
                  label="Projects Module"
                  accentColor="#d97706"
                  dimensions="720 × 240"
                >
                  <section>
                    <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#52525b]">
                      Selected Projects
                    </h3>
                    <div className="mt-2.5 space-y-3.5">
                      {resume.projects.map((proj, idx) => {
                        const pLocal = clamp01((projTypeP - idx * 0.14) / 0.52);
                        return (
                          <div key={proj.name} style={{ opacity: clamp01(pLocal * 1.5) }}>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div>
                                <span className="text-sm font-semibold text-[#09090b]">
                                  {sliceTyping(proj.name, pLocal)}
                                </span>
                                <span className="text-xs text-[#52525b]">
                                  {' — '}
                                  {proj.subtitle}
                                </span>
                              </div>
                              <span className="font-mono text-[10.5px] text-[#52525b]">
                                {proj.stack.join(' · ')}
                              </span>
                            </div>
                            <ul className="mt-1 space-y-1 text-xs leading-relaxed text-[#3f3f46]">
                              {proj.bullets.map((b) => (
                                <li key={b} className="flex gap-2">
                                  <span className="text-[#71717a]">•</span>
                                  <span>{sliceTyping(b, pLocal)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </WireframeBlock>
              </div>

              {/* 6. Education, Certifications & Leadership */}
              <div className="mt-6 pt-5 border-t border-[#e4e4e7]">
                <WireframeBlock
                  active={phase === 'building'}
                  fadeOpacity={wireframeFade}
                  label="Polish Pass"
                  accentColor="#2563eb"
                  dimensions="720 × 92"
                >
                  <section
                    className="grid grid-cols-1 sm:grid-cols-2 gap-5"
                    style={{ opacity: clamp01(polishP * 1.3) }}
                  >
                    <div>
                      <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#52525b]">
                        Education
                      </h3>
                      <p className="mt-1.5 text-sm font-semibold text-[#09090b]">
                        {resume.education.degree}
                      </p>
                      <p className="text-xs text-[#3f3f46]">
                        {resume.education.institution} ({resume.education.period})
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-[#52525b]">
                        {resume.education.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#52525b]">
                          Certifications
                        </h3>
                        <ul className="mt-1 space-y-1 text-xs text-[#3f3f46]">
                          {resume.certifications.map((c) => (
                            <li key={c}>• {c}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#52525b]">
                          Leadership & Hackathon
                        </h3>
                        <ul className="mt-1 space-y-1 text-xs text-[#3f3f46]">
                          {resume.leadership.map((l) => (
                            <li key={l}>• {l}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </section>
                </WireframeBlock>
              </div>
            </article>
          </div>
        </main>
      )}

      {/* Minimalist Floating Bottom Control Bar */}
      {phase !== 'select' && (
        <div
          data-testid="resume-bottom-bar"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[65] max-w-[calc(100vw-2rem)] flex flex-wrap items-center justify-center gap-2 rounded-lg border border-[#27272a] bg-[#121216] px-4 py-2 text-xs shadow-[0_12px_32px_rgba(0,0,0,0.75)]"
        >
          {phase === 'building' ? (
            <>
              <span
                data-testid="resume-build-status"
                className="font-mono text-[11px] tracking-[0.06em] text-[#d4d4d8]"
              >
                6 agents • {stageLabel} ({Math.round(eff * 100)}%)
              </span>
              <span className="h-3.5 w-px bg-[#27272a]" />
              <button
                type="button"
                data-testid="resume-skip-btn"
                onClick={finishBuildImmediately}
                className="inline-flex items-center gap-1.5 rounded border border-[#2e2e36] bg-[#1a1a20] px-2.5 py-1 font-mono text-[11px] text-white hover:border-[#52525b] cursor-pointer"
              >
                <FastForward className="h-3 w-3" />
                Skip Animation
              </button>
            </>
          ) : (
            <>
              <a
                href={resume.pdfUrl}
                download={resume.pdfFileName}
                data-testid="resume-download-pdf"
                className="inline-flex items-center gap-1.5 rounded border border-[#e4e4e7] bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#09090b] hover:bg-[#e4e4e7] transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </a>
              <button
                type="button"
                data-testid="resume-replay-btn"
                onClick={() => startBuildSequence(variant)}
                className="inline-flex items-center gap-1.5 rounded border border-[#2e2e36] bg-[#1a1a20] px-3 py-1 font-mono text-[11px] text-[#e4e4e7] hover:border-[#52525b] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Replay Build
              </button>
              <button
                type="button"
                data-testid="resume-switch-btn"
                onClick={handleSwitchVariant}
                className="inline-flex items-center gap-1.5 rounded border border-[#2e2e36] bg-[#1a1a20] px-3 py-1 font-mono text-[11px] text-[#e4e4e7] hover:border-[#52525b] cursor-pointer"
              >
                <ArrowLeftRight className="h-3 w-3" />
                {variant === 'concise' ? 'Switch to Normal' : 'Switch to Concise'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default NotebookResumeStudio;
