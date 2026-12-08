'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, FastForward, Printer, RotateCcw, Sparkles } from 'lucide-react';
import { playSoftClickSound } from '@/lib/utils';
import { BHAVYA_EXACT_RESUME } from './resumeData';

interface NotebookResumeStudioProps {
  onClose: () => void;
}

type StudioPhase = 'building' | 'complete';

type AgentId = 'headers' | 'rules' | 'content' | 'skills' | 'projects' | 'credentials';

interface AgentMeta {
  id: AgentId;
  label: string;
  role: string;
  color: string;
  colorEnd: string;
}

const AGENTS: AgentMeta[] = [
  { id: 'headers', label: 'Headers', role: 'Titles', color: '#7c3aed', colorEnd: '#a855f7' },
  { id: 'rules', label: 'Layout', role: 'Dividers', color: '#0284c7', colorEnd: '#0ea5e9' },
  { id: 'content', label: 'Summary', role: 'Copy', color: '#0d9488', colorEnd: '#14b8a6' },
  { id: 'skills', label: 'Skills', role: 'Stacks', color: '#e11d48', colorEnd: '#f43f5e' },
  { id: 'projects', label: 'Projects', role: 'Builds', color: '#d97706', colorEnd: '#f59e0b' },
  { id: 'credentials', label: 'Creds', role: 'Details', color: '#4f46e5', colorEnd: '#6366f1' },
];

// 11.5-second crisp, deliberate choreography so every header, divider, skill row & project builds smoothly
const BUILD_DURATION_MS = 11500;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutSine(t: number): number {
  const c = clamp01(t);
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

function sliceTyping(text: string, p: number): string {
  const progress = clamp01(p);
  if (progress <= 0) return '';
  if (progress >= 1) return text;
  return text.slice(0, Math.max(1, Math.floor(text.length * progress)));
}

function LiveCaret({
  anchorId,
  registerAnchor,
  color,
  active,
}: {
  anchorId: string;
  registerAnchor: (id: string, el: HTMLElement | null) => void;
  color: string;
  active: boolean;
}) {
  return (
    <span
      ref={(el) => registerAnchor(anchorId, el)}
      aria-hidden="true"
      className={
        active
          ? 'ml-0.5 inline-block h-[0.92em] w-[2px] align-text-bottom'
          : 'inline-block w-0 h-0 overflow-hidden'
      }
      style={
        active
          ? {
              backgroundColor: color,
              boxShadow: `0 0 6px ${color}`,
            }
          : undefined
      }
    />
  );
}

interface SectionHeadingBuildProps {
  title: string;
  titleP: number;
  ruleP: number;
  isBuilding: boolean;
  headerAnchorId: string;
  ruleAnchorId: string;
  registerAnchor: (id: string, el: HTMLElement | null) => void;
}

function SectionHeadingBuild({
  title,
  titleP,
  ruleP,
  isBuilding,
  headerAnchorId,
  ruleAnchorId,
  registerAnchor,
}: SectionHeadingBuildProps) {
  const visible = titleP > 0.01;
  const typing = isBuilding && titleP > 0.01 && titleP < 0.99;
  const rulePct = easeOutCubic(ruleP) * 100;

  return (
    <div style={{ opacity: visible ? 1 : 0 }}>
      <div className="flex items-center">
        <h2
          className="text-[12.5px] font-extrabold uppercase tracking-[0.09em] text-[#09090b] min-h-[1.15rem]"
          style={{
            transform: isBuilding && visible && titleP < 1 ? 'translateY(0)' : undefined,
          }}
        >
          <span>{sliceTyping(title, titleP)}</span>
          <LiveCaret
            anchorId={headerAnchorId}
            registerAnchor={registerAnchor}
            color="#7c3aed"
            active={typing}
          />
        </h2>
      </div>
      {/* Structural horizontal rule drawn left-to-right by the Layout cursor */}
      <div className="relative mt-1 h-[1.5px] w-full bg-transparent overflow-visible">
        <div
          className="relative h-full bg-[#09090b]"
          style={{ width: `${rulePct.toFixed(2)}%` }}
        >
          <span
            ref={(el) => registerAnchor(ruleAnchorId, el)}
            aria-hidden="true"
            className="absolute right-0 top-1/2 -translate-y-1/2 w-0 h-0"
          />
        </div>
      </div>
    </div>
  );
}

interface CursorPose {
  x: number;
  y: number;
  vx: number;
  opacity: number;
  initialized: boolean;
}

export const NotebookResumeStudio: React.FC<NotebookResumeStudioProps> = ({ onClose }) => {
  const [phase, setPhase] = useState<StudioPhase>('building');
  const [progress, setProgress] = useState(0);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const accumMsRef = useRef<number>(0);
  const viewportRef = useRef<HTMLElement | null>(null);
  const sheetRef = useRef<HTMLElement | null>(null);
  const userScrolledRef = useRef<boolean>(false);

  // Live DOM anchors (typing carets & divider rule tips) & cursor DOM elements
  const anchorsRef = useRef<Record<string, HTMLElement | null>>({});
  const cursorElsRef = useRef<Record<AgentId, HTMLDivElement | null>>({
    headers: null,
    rules: null,
    content: null,
    skills: null,
    projects: null,
    credentials: null,
  });
  const cursorPosesRef = useRef<Record<AgentId, CursorPose>>({
    headers: { x: 40, y: 20, vx: 0, opacity: 0, initialized: false },
    rules: { x: 40, y: 120, vx: 0, opacity: 0, initialized: false },
    content: { x: 40, y: 180, vx: 0, opacity: 0, initialized: false },
    skills: { x: 40, y: 310, vx: 0, opacity: 0, initialized: false },
    projects: { x: 40, y: 490, vx: 0, opacity: 0, initialized: false },
    credentials: { x: 40, y: 780, vx: 0, opacity: 0, initialized: false },
  });

  const registerAnchor = useCallback((id: string, el: HTMLElement | null) => {
    anchorsRef.current[id] = el;
  }, []);

  const resume = BHAVYA_EXACT_RESUME;

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const finishBuildImmediately = useCallback(() => {
    playSoftClickSound(0.32);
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

    for (const a of AGENTS) {
      cursorPosesRef.current[a.id].initialized = false;
      cursorPosesRef.current[a.id].opacity = 0;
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
      const dtMs = Math.min(50, Math.max(0, now - lastFrameRef.current));
      lastFrameRef.current = now;
      accumMsRef.current += dtMs;
      const p = clamp01(accumMsRef.current / BUILD_DURATION_MS);
      setProgress(p);

      const vp = viewportRef.current;
      if (vp && !userScrolledRef.current && p > 0.3) {
        const maxScroll = Math.max(0, vp.scrollHeight - vp.clientHeight);
        const scrollRatio = easeInOutSine((p - 0.3) / 0.64);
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

  useEffect(() => {
    const id = window.requestAnimationFrame(() => startBuildSequence());
    return () => {
      window.cancelAnimationFrame(id);
      stopLoop();
    };
  }, [startBuildSequence, stopLoop]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playSoftClickSound(0.3);
        stopLoop();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, stopLoop]);

  const eff = phase === 'complete' ? 1 : progress;
  const isBuilding = phase === 'building';

  // Exact timeline slices for headers, horizontal rules, summary, skills, projects & credentials
  const nameP = clamp01((eff - 0.01) / 0.07);
  const roleP = clamp01((eff - 0.06) / 0.06);
  const contactP = clamp01((eff - 0.09) / 0.06);
  const headerRuleP = clamp01((eff - 0.08) / 0.05);

  const summaryTitleP = clamp01((eff - 0.1) / 0.05);
  const summaryRuleP = clamp01((eff - 0.13) / 0.05);
  const summaryBodyP = clamp01((eff - 0.15) / 0.14);

  const skillsTitleP = clamp01((eff - 0.22) / 0.05);
  const skillsRuleP = clamp01((eff - 0.25) / 0.05);
  const skillsBodyP = clamp01((eff - 0.27) / 0.24);

  const projectsTitleP = clamp01((eff - 0.44) / 0.05);
  const projectsRuleP = clamp01((eff - 0.47) / 0.05);
  const projectsBodyP = clamp01((eff - 0.49) / 0.34);

  const eduTitleP = clamp01((eff - 0.78) / 0.04);
  const eduRuleP = clamp01((eff - 0.80) / 0.04);
  const eduBodyP = clamp01((eff - 0.81) / 0.08);

  const certTitleP = clamp01((eff - 0.82) / 0.04);
  const certRuleP = clamp01((eff - 0.84) / 0.04);
  const certBodyP = clamp01((eff - 0.85) / 0.09);

  const leadTitleP = clamp01((eff - 0.88) / 0.04);
  const leadRuleP = clamp01((eff - 0.90) / 0.04);
  const leadBodyP = clamp01((eff - 0.91) / 0.08);

  // Sync each dedicated cursor cleanly to the exact live DOM anchor it is building
  useEffect(() => {
    if (!isBuilding || !sheetRef.current) return;
    const sheetRect = sheetRef.current.getBoundingClientRect();

    // Determine which live anchor each specialized agent owns right now
    let headerAnchor: string | null = null;
    if (nameP > 0 && nameP < 1) headerAnchor = 'hdr-name';
    else if (roleP > 0 && roleP < 1) headerAnchor = 'hdr-role';
    else if (summaryTitleP > 0 && summaryTitleP < 1) headerAnchor = 'hdr-summary';
    else if (skillsTitleP > 0 && skillsTitleP < 1) headerAnchor = 'hdr-skills';
    else if (projectsTitleP > 0 && projectsTitleP < 1) headerAnchor = 'hdr-projects';
    else if (eduTitleP > 0 && eduTitleP < 1) headerAnchor = 'hdr-edu';
    else if (certTitleP > 0 && certTitleP < 1) headerAnchor = 'hdr-cert';
    else if (leadTitleP > 0 && leadTitleP < 1) headerAnchor = 'hdr-lead';
    else if (eff > 0.01 && eff < 0.95) {
      // Rest right at the most recently written section header
      if (leadTitleP >= 1) headerAnchor = 'hdr-lead';
      else if (certTitleP >= 1) headerAnchor = 'hdr-cert';
      else if (eduTitleP >= 1) headerAnchor = 'hdr-edu';
      else if (projectsTitleP >= 1) headerAnchor = 'hdr-projects';
      else if (skillsTitleP >= 1) headerAnchor = 'hdr-skills';
      else if (summaryTitleP >= 1) headerAnchor = 'hdr-summary';
      else headerAnchor = 'hdr-role';
    }

    let ruleAnchor: string | null = null;
    if (headerRuleP > 0 && headerRuleP < 0.99) ruleAnchor = 'rule-header';
    else if (summaryRuleP > 0 && summaryRuleP < 0.99) ruleAnchor = 'rule-summary';
    else if (skillsRuleP > 0 && skillsRuleP < 0.99) ruleAnchor = 'rule-skills';
    else if (projectsRuleP > 0 && projectsRuleP < 0.99) ruleAnchor = 'rule-projects';
    else if (eduRuleP > 0 && eduRuleP < 0.99) ruleAnchor = 'rule-edu';
    else if (certRuleP > 0 && certRuleP < 0.99) ruleAnchor = 'rule-cert';
    else if (leadRuleP > 0 && leadRuleP < 0.99) ruleAnchor = 'rule-lead';

    let contentAnchor: string | null = null;
    if (summaryBodyP > 0.01 && summaryBodyP < 0.99) contentAnchor = 'cnt-summary';

    let skillsAnchor: string | null = null;
    if (skillsBodyP > 0.01 && skillsBodyP < 0.99) {
      let activeIdx = 0;
      for (let i = 0; i < resume.skills.length; i++) {
        const rp = clamp01((skillsBodyP - i * 0.075) / 0.30);
        if (rp > 0.01 && rp < 0.99) activeIdx = i;
        else if (rp >= 0.99) activeIdx = Math.min(resume.skills.length - 1, i + 1);
      }
      skillsAnchor = `skill-${activeIdx}`;
    }

    let projectsAnchor: string | null = null;
    if (projectsBodyP > 0.01 && projectsBodyP < 0.99) {
      let activeKey = 'proj-0-title';
      for (let pIdx = 0; pIdx < resume.projects.length; pIdx++) {
        const proj = resume.projects[pIdx];
        const pp = clamp01((projectsBodyP - pIdx * 0.165) / 0.34);
        if (pp <= 0.01) break;
        if (pp < 0.22) {
          activeKey = `proj-${pIdx}-title`;
        } else {
          for (let bIdx = 0; bIdx < proj.bullets.length; bIdx++) {
            const bp = clamp01(
              (pp - 0.2 - bIdx * (0.5 / Math.max(1, proj.bullets.length))) / 0.3
            );
            if (bp > 0.01) activeKey = `proj-${pIdx}-b-${bIdx}`;
          }
        }
      }
      projectsAnchor = activeKey;
    }

    let credsAnchor: string | null = null;
    if (leadBodyP > 0.01 && leadBodyP < 0.99) credsAnchor = 'cred-lead';
    else if (certBodyP > 0.01 && certBodyP < 0.99) credsAnchor = 'cred-cert';
    else if (eduBodyP > 0.01 && eduBodyP < 0.99) credsAnchor = 'cred-edu';

    const targets: Record<AgentId, string | null> = {
      headers: headerAnchor,
      rules: ruleAnchor,
      content: contentAnchor,
      skills: skillsAnchor,
      projects: projectsAnchor,
      credentials: credsAnchor,
    };

    for (const agent of AGENTS) {
      const anchorKey = targets[agent.id];
      const el = cursorElsRef.current[agent.id];
      const pose = cursorPosesRef.current[agent.id];
      if (!el) continue;

      const anchorEl = anchorKey ? anchorsRef.current[anchorKey] : null;
      if (anchorEl && anchorKey) {
        const r = anchorEl.getBoundingClientRect();
        const tx = r.left - sheetRect.left + 2;
        const ty = r.top - sheetRect.top + r.height * 0.5;
        if (!pose.initialized) {
          pose.x = tx;
          pose.y = ty;
          pose.initialized = true;
        } else {
          const dx = tx - pose.x;
          const dy = ty - pose.y;
          pose.vx = dx;
          pose.x += dx * 0.42;
          pose.y += dy * 0.42;
        }
        pose.opacity = Math.min(1, pose.opacity + 0.25);
      } else {
        pose.opacity = Math.max(0, pose.opacity - 0.16);
      }

      const tilt = Math.max(-14, Math.min(14, pose.vx * 0.18));
      el.style.opacity = pose.opacity.toFixed(3);
      el.style.transform = `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;
    }
  }, [
    eff,
    isBuilding,
    nameP,
    roleP,
    headerRuleP,
    summaryTitleP,
    summaryRuleP,
    summaryBodyP,
    skillsTitleP,
    skillsRuleP,
    skillsBodyP,
    projectsTitleP,
    projectsRuleP,
    projectsBodyP,
    eduTitleP,
    eduRuleP,
    eduBodyP,
    certTitleP,
    certRuleP,
    certBodyP,
    leadTitleP,
    leadRuleP,
    leadBodyP,
    resume.skills.length,
    resume.projects,
  ]);

  const stageLabel =
    eff < 0.16
      ? 'Writing identity & summary'
      : eff < 0.46
      ? 'Populating technical skills'
      : eff < 0.80
      ? 'Drafting engineering projects'
      : 'Finalizing education, certifications & leadership';

  return (
    <div
      data-testid="notebook-resume-studio"
      className="fixed inset-0 z-50 flex flex-col bg-[#0b0c10] text-[#ededef] font-sans overflow-hidden select-none print:static print:overflow-visible print:bg-white print:text-black"
    >
      {/* Top Bar (Clean Sans Font, No Unwanted Banner) */}
      <header className="relative z-20 shrink-0 flex items-center justify-between px-5 sm:px-8 py-3.5 border-b border-[#1c1e26] bg-[#0b0c10] print:hidden">
        <button
          type="button"
          data-testid="resume-esc-back"
          onClick={() => {
            playSoftClickSound(0.32);
            stopLoop();
            onClose();
          }}
          className="group inline-flex items-center gap-2.5 text-sm font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-zinc-400 group-hover:text-white transition-transform duration-150 group-hover:-translate-x-0.5" />
          <span>Back to Desk</span>
          <span className="ml-0.5 rounded border border-zinc-700/80 bg-[#15171e] px-1.5 py-0.5 text-[11px] font-medium text-zinc-300 leading-none">
            Esc
          </span>
        </button>

        <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
          <span
            className={`h-2 w-2 rounded-full ${
              phase === 'building' ? 'bg-cyan-400 animate-pulse' : 'bg-emerald-400'
            }`}
            aria-hidden="true"
          />
          <span className="hidden sm:inline text-zinc-300">
            {phase === 'building' ? 'Assembling Resume...' : 'Resume Ready'}
          </span>
        </div>
      </header>

      {/* Scrollable Real White Editorial Resume Viewport */}
      <main
        ref={viewportRef}
        data-testid="resume-document-viewport"
        onWheel={() => {
          userScrolledRef.current = true;
        }}
        onTouchStart={() => {
          userScrolledRef.current = true;
        }}
        className="relative z-10 flex-1 overflow-y-auto px-3.5 sm:px-8 pt-6 pb-28 print:overflow-visible print:p-0"
      >
        <div className="relative mx-auto w-full max-w-[820px]">
          {/* Real Crisp White Resume Paper (Professional Plus Jakarta Sans Typography) */}
          <article
            ref={sheetRef}
            data-testid="resume-sheet"
            className="relative rounded-sm border border-[#d4d4d8] bg-[#ffffff] text-[#18181b] px-7 sm:px-12 py-9 sm:py-11 shadow-[0_24px_75px_rgba(0,0,0,0.8)] select-text print:border-0 print:shadow-none print:px-0 print:py-0"
            style={{
              fontFamily:
                'var(--font-plus-jakarta), var(--font-geist-sans), -apple-system, BlinkMacSystemFont, sans-serif',
            }}
          >
            {/* Dedicated Caret-Locked Animated Agent Cursors */}
            {isBuilding && (
              <div
                data-testid="agent-cursors-layer"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-30 overflow-visible print:hidden"
              >
                {AGENTS.map((agent) => (
                  <div
                    key={agent.id}
                    ref={(el) => {
                      cursorElsRef.current[agent.id] = el;
                    }}
                    data-testid={`agent-cursor-${agent.id}`}
                    className="absolute left-0 top-0 will-change-transform"
                    style={{ opacity: 0 }}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                      style={{
                        filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.28))',
                      }}
                    >
                      <path
                        d="M2.5 2L17 8.4L10.3 10.7L8 17.5L2.5 2Z"
                        fill={agent.color}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <div
                      className="ml-4 -mt-1 inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white shadow-md"
                      style={{
                        background: `linear-gradient(135deg, ${agent.color}, ${agent.colorEnd})`,
                      }}
                    >
                      <span>{agent.label}</span>
                      <span className="text-white/80 font-normal">· {agent.role}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 1. IDENTITY HEADER */}
            <header className="text-center pb-3">
              <h1 className="text-2xl sm:text-[29px] font-extrabold tracking-tight text-[#09090b] min-h-[2.2rem]">
                <span>{sliceTyping(resume.header.name, nameP)}</span>
                <LiveCaret
                  anchorId="hdr-name"
                  registerAnchor={registerAnchor}
                  color="#7c3aed"
                  active={isBuilding && nameP > 0 && nameP < 0.99}
                />
              </h1>

              <p className="mt-0.5 text-[13.5px] font-semibold text-[#27272a] min-h-[1.25rem]">
                <span>{sliceTyping(resume.header.roleLine, roleP)}</span>
                <LiveCaret
                  anchorId="hdr-role"
                  registerAnchor={registerAnchor}
                  color="#7c3aed"
                  active={isBuilding && roleP > 0 && roleP < 0.99}
                />
              </p>

              <div
                className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] font-medium text-[#3f3f46]"
                style={{ opacity: easeOutCubic(contactP) }}
              >
                <span>{resume.header.location}</span>
                <span className="text-[#a1a1aa]">|</span>
                <span>{resume.header.phone}</span>
                <span className="text-[#a1a1aa]">|</span>
                <a
                  href={`mailto:${resume.header.email}`}
                  className="text-[#09090b] underline decoration-[#a1a1aa] hover:decoration-[#09090b]"
                >
                  {resume.header.email}
                </a>
                <span className="text-[#a1a1aa]">|</span>
                <a
                  href={resume.header.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1d4ed8] underline decoration-[#93c5fd] hover:text-[#1e3a8a]"
                >
                  {resume.header.github}
                </a>
                <span className="text-[#a1a1aa]">|</span>
                <a
                  href={resume.header.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1d4ed8] underline decoration-[#93c5fd] hover:text-[#1e3a8a]"
                >
                  {resume.header.portfolio}
                </a>
              </div>

              {/* Header Structural Rule Drawn Live */}
              <div className="relative mt-3 h-[1px] w-full">
                <div
                  className="relative h-full bg-[#d4d4d8]"
                  style={{ width: `${(easeOutCubic(headerRuleP) * 100).toFixed(2)}%` }}
                >
                  <span
                    ref={(el) => registerAnchor('rule-header', el)}
                    aria-hidden="true"
                    className="absolute right-0 top-1/2 -translate-y-1/2 w-0 h-0"
                  />
                </div>
              </div>
            </header>

            {/* 2. PROFESSIONAL SUMMARY */}
            <section className="mt-3">
              <SectionHeadingBuild
                title="Professional Summary"
                titleP={summaryTitleP}
                ruleP={summaryRuleP}
                isBuilding={isBuilding}
                headerAnchorId="hdr-summary"
                ruleAnchorId="rule-summary"
                registerAnchor={registerAnchor}
              />
              <p
                className="mt-2 text-[13px] font-normal leading-[1.56] text-[#27272a] min-h-[4.2rem]"
                style={{ opacity: summaryBodyP > 0.01 ? 1 : 0 }}
              >
                <span>{sliceTyping(resume.summary, summaryBodyP)}</span>
                <LiveCaret
                  anchorId="cnt-summary"
                  registerAnchor={registerAnchor}
                  color="#0d9488"
                  active={isBuilding && summaryBodyP > 0.01 && summaryBodyP < 0.99}
                />
              </p>
            </section>

            {/* 3. TECHNICAL SKILLS */}
            <section className="mt-4">
              <SectionHeadingBuild
                title="Technical Skills"
                titleP={skillsTitleP}
                ruleP={skillsRuleP}
                isBuilding={isBuilding}
                headerAnchorId="hdr-skills"
                ruleAnchorId="rule-skills"
                registerAnchor={registerAnchor}
              />
              <div className="mt-2 space-y-1 text-[12.5px] leading-[1.48] text-[#27272a]">
                {resume.skills.map((row, idx) => {
                  const rowP = clamp01((skillsBodyP - idx * 0.075) / 0.30);
                  const rowActive = isBuilding && rowP > 0.01 && rowP < 0.99;
                  return (
                    <div
                      key={row.category}
                      style={{
                        opacity: rowP > 0.01 ? 1 : 0,
                        transform: rowP > 0.01 && rowP < 0.2 ? 'translateX(3px)' : 'none',
                        transition: 'transform 120ms ease-out',
                      }}
                    >
                      <span className="font-bold text-[#09090b]">{row.category}: </span>
                      <span>{sliceTyping(row.items, rowP)}</span>
                      <LiveCaret
                        anchorId={`skill-${idx}`}
                        registerAnchor={registerAnchor}
                        color="#e11d48"
                        active={rowActive}
                      />
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 4. PROJECTS */}
            <section className="mt-4">
              <SectionHeadingBuild
                title="Projects"
                titleP={projectsTitleP}
                ruleP={projectsRuleP}
                isBuilding={isBuilding}
                headerAnchorId="hdr-projects"
                ruleAnchorId="rule-projects"
                registerAnchor={registerAnchor}
              />
              <div className="mt-2.5 space-y-3.5">
                {resume.projects.map((proj, pIdx) => {
                  const projP = clamp01((projectsBodyP - pIdx * 0.165) / 0.34);
                  const visible = projP > 0.01;
                  const titleP = clamp01(projP / 0.22);
                  const stackP = clamp01((projP - 0.14) / 0.16);
                  return (
                    <div key={proj.name} style={{ opacity: visible ? 1 : 0 }}>
                      <div className="flex flex-wrap items-baseline gap-x-1.5 text-[13px] leading-snug text-[#09090b]">
                        <span className="font-bold">
                          <span>{sliceTyping(`${proj.name} — ${proj.tagline}`, titleP)}</span>
                          <LiveCaret
                            anchorId={`proj-${pIdx}-title`}
                            registerAnchor={registerAnchor}
                            color="#d97706"
                            active={isBuilding && titleP > 0.01 && titleP < 0.99}
                          />
                        </span>
                        {(proj.liveUrl || proj.githubUrl) && projP > 0.2 && (
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium">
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

                      <p
                        className="italic text-[12px] font-medium text-[#52525b] mt-0.5"
                        style={{ opacity: stackP > 0.01 ? 1 : 0 }}
                      >
                        {sliceTyping(proj.stackLine, stackP)}
                      </p>

                      <ul className="mt-1 space-y-0.5 text-[12.5px] leading-[1.46] text-[#27272a]">
                        {proj.bullets.map((bullet, bIdx) => {
                          const bP = clamp01(
                            (projP - 0.2 - bIdx * (0.5 / Math.max(1, proj.bullets.length))) /
                              0.3
                          );
                          const bActive = isBuilding && bP > 0.01 && bP < 0.99;
                          return (
                            <li
                              key={bullet}
                              className="flex gap-2"
                              style={{ opacity: bP > 0.01 || !isBuilding ? 1 : 0 }}
                            >
                              <span className="font-bold text-[#09090b]">•</span>
                              <span>
                                {sliceTyping(bullet, bP)}
                                <LiveCaret
                                  anchorId={`proj-${pIdx}-b-${bIdx}`}
                                  registerAnchor={registerAnchor}
                                  color="#d97706"
                                  active={bActive}
                                />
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

            {/* 5. EDUCATION, CERTIFICATIONS & LEADERSHIP (Coursework Removed) */}
            <div className="mt-5 space-y-4">
              <section>
                <SectionHeadingBuild
                  title="Education"
                  titleP={eduTitleP}
                  ruleP={eduRuleP}
                  isBuilding={isBuilding}
                  headerAnchorId="hdr-edu"
                  ruleAnchorId="rule-edu"
                  registerAnchor={registerAnchor}
                />
                <div className="mt-1.5" style={{ opacity: eduBodyP > 0.01 ? 1 : 0 }}>
                  <p className="text-[13px] font-bold text-[#09090b]">
                    {sliceTyping(resume.education.degree, clamp01(eduBodyP / 0.65))}
                  </p>
                  <p className="text-[12.5px] text-[#27272a]">
                    <span>
                      {sliceTyping(
                        resume.education.institution,
                        clamp01((eduBodyP - 0.35) / 0.65)
                      )}
                    </span>
                    <LiveCaret
                      anchorId="cred-edu"
                      registerAnchor={registerAnchor}
                      color="#4f46e5"
                      active={isBuilding && eduBodyP > 0.02 && eduBodyP < 0.99}
                    />
                  </p>
                </div>
              </section>

              <section>
                <SectionHeadingBuild
                  title="Certifications"
                  titleP={certTitleP}
                  ruleP={certRuleP}
                  isBuilding={isBuilding}
                  headerAnchorId="hdr-cert"
                  ruleAnchorId="rule-cert"
                  registerAnchor={registerAnchor}
                />
                <ul className="mt-1.5 space-y-0.5 text-[12.5px] leading-[1.46] text-[#27272a]">
                  {resume.certifications.map((cert, i) => {
                    const cp = clamp01((certBodyP - i * 0.22) / 0.56);
                    return (
                      <li
                        key={cert}
                        className="flex gap-2"
                        style={{ opacity: cp > 0.01 || !isBuilding ? 1 : 0 }}
                      >
                        <span className="font-bold text-[#09090b]">•</span>
                        <span>
                          {sliceTyping(cert, cp)}
                          {i === resume.certifications.length - 1 && (
                            <LiveCaret
                              anchorId="cred-cert"
                              registerAnchor={registerAnchor}
                              color="#4f46e5"
                              active={isBuilding && certBodyP > 0.02 && certBodyP < 0.99}
                            />
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section>
                <SectionHeadingBuild
                  title="Leadership & Activities"
                  titleP={leadTitleP}
                  ruleP={leadRuleP}
                  isBuilding={isBuilding}
                  headerAnchorId="hdr-lead"
                  ruleAnchorId="rule-lead"
                  registerAnchor={registerAnchor}
                />
                <ul className="mt-1.5 space-y-0.5 text-[12.5px] leading-[1.46] text-[#27272a]">
                  {resume.leadership.map((item, i) => {
                    const lp = clamp01((leadBodyP - i * 0.3) / 0.65);
                    return (
                      <li
                        key={item}
                        className="flex gap-2"
                        style={{ opacity: lp > 0.01 || !isBuilding ? 1 : 0 }}
                      >
                        <span className="font-bold text-[#09090b]">•</span>
                        <span>
                          {sliceTyping(item, lp)}
                          {i === resume.leadership.length - 1 && (
                            <LiveCaret
                              anchorId="cred-lead"
                              registerAnchor={registerAnchor}
                              color="#4f46e5"
                              active={isBuilding && leadBodyP > 0.02 && leadBodyP < 0.99}
                            />
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          </article>
        </div>
      </main>

      {/* Clean Bottom Control Dock */}
      <div
        data-testid="resume-bottom-bar"
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[65] max-w-[calc(100vw-2rem)] flex flex-wrap items-center justify-center gap-3 rounded-xl border border-zinc-800 bg-[#0e1017] px-4 py-2.5 text-xs shadow-[0_14px_40px_rgba(0,0,0,0.88)] print:hidden"
      >
        {phase === 'building' ? (
          <>
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {AGENTS.map((a) => (
                <span
                  key={a.id}
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: a.color }}
                />
              ))}
            </div>
            <span data-testid="resume-build-status" className="text-xs font-medium text-zinc-200">
              {stageLabel} · {Math.round(eff * 100)}%
            </span>
            <span className="h-3.5 w-px bg-zinc-700" />
            <button
              type="button"
              data-testid="resume-skip-btn"
              onClick={finishBuildImmediately}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#171a24] px-3 py-1.5 text-xs font-medium text-white hover:border-cyan-400 transition-colors cursor-pointer"
            >
              <FastForward className="h-3.5 w-3.5 text-cyan-400" />
              <span>Skip Build</span>
            </button>
          </>
        ) : (
          <>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Resume assembled</span>
            </span>
            <span className="hidden sm:inline h-3.5 w-px bg-zinc-700" />
            <button
              type="button"
              data-testid="resume-print-pdf"
              onClick={() => {
                playSoftClickSound(0.32);
                window.print();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#09090b] hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Save / Print PDF</span>
            </button>
            <button
              type="button"
              data-testid="resume-replay-btn"
              onClick={() => {
                playSoftClickSound(0.32);
                startBuildSequence();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#171a24] px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-purple-400 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-purple-400" />
              <span>Replay Build</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default NotebookResumeStudio;
