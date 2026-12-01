'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Mail,
} from 'lucide-react';
import {
  BHAVYA_EMAIL,
  CORE_STACK_ITEMS,
  INTERNSHIP_HIGHLIGHTS,
  SHIPPED_BUILDS,
  useIstClock,
} from './bhavyaProfileData';

interface IosAboutPhoneModalProps {
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'bhavya' | 'visitor' | 'system';
  text: string;
  actionHref?: string;
  actionLabel?: string;
}

const TABS = [
  { id: 'bio', label: 'Bio' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'ping', label: 'Ping' },
] as const;

const STACK_NOTES: Record<string, string> = {
  'Next.js': 'I use App Router and server rendering for fast web interfaces and AI apps.',
  TypeScript: 'I write all frontend state and API payloads in strict TypeScript.',
  React: 'I build interactive 60fps UI views, canvases, and custom hooks in React.',
  'Node.js': 'I use Node and Express to run REST APIs and webhook handlers.',
  PostgreSQL: 'I design relational schemas and write fast SQL queries in Postgres.',
  'Gemini API': 'I connect Gemini API for resume scoring, code feedback, and task sorting.',
  AWS: 'I deploy production apps using EC2 and S3.',
};

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'init-1',
    sender: 'bhavya',
    text: "Hey, I'm Bhavya. Tap a prompt below or write a message to reach me.",
  },
];

export const IosAboutPhoneModal: React.FC<IosAboutPhoneModalProps> = ({ onClose }) => {
  const prefersReducedMotion = useReducedMotion();
  const { time24, dateStr } = useIstClock();

  const [activeTab, setActiveTab] = useState<number>(0);
  const [selectedBuild, setSelectedBuild] = useState<string>(SHIPPED_BUILDS[0].name);
  const [selectedTool, setSelectedTool] = useState<string>(CORE_STACK_ITEMS[0]);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const container = chatScrollRef.current;
    if (!container || activeTab !== 2) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [messages, activeTab, prefersReducedMotion]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(BHAVYA_EMAIL);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = BHAVYA_EMAIL;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {
        // Mailto link handles restricted clipboards cleanly.
      }
      document.body.removeChild(textarea);
    }
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2200);
  };

  const handlePresetClick = async (preset: 'ai' | 'roles' | 'email') => {
    const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (preset === 'ai') {
      setMessages((prev) => [
        ...prev,
        { id: `v-${uid}`, sender: 'visitor', text: 'Tell me about your AI projects' },
        {
          id: `b-${uid}`,
          sender: 'bhavya',
          text: 'I built DevDebug AI with Next.js, TypeScript, and the Gemini API to review resumes and suggest concrete edits. I also built GravitasAI at CIT Coimbatore where it sorted messages into daily tasks.',
        },
      ]);
      return;
    }

    if (preset === 'roles') {
      setMessages((prev) => [
        ...prev,
        { id: `v-${uid}`, sender: 'visitor', text: 'Are you open to internships or roles?' },
        {
          id: `b-${uid}`,
          sender: 'bhavya',
          text: 'Yes, I am open to Full-Stack, Software Engineering, and AI internships or roles. I am studying Computer Science at Christ University, Pune Lavasa and previously interned at IIR, Suvidha Foundation, and Labmentix.',
        },
      ]);
      return;
    }

    await handleCopyEmail();
    setMessages((prev) => [
      ...prev,
      { id: `v-${uid}`, sender: 'visitor', text: 'Copy email' },
      {
        id: `s-${uid}`,
        sender: 'system',
        text: `Copied ${BHAVYA_EMAIL} to clipboard.`,
        actionHref: `mailto:${BHAVYA_EMAIL}?subject=Hello%20Bhavya`,
        actionLabel: 'Open Mail App',
      },
    ]);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const encodedBody = encodeURIComponent(trimmed);
    setMessages((prev) => [
      ...prev,
      { id: `v-${uid}`, sender: 'visitor', text: trimmed },
      {
        id: `b-${uid}`,
        sender: 'bhavya',
        text: 'Got your note. Click below to send it straight to my inbox.',
        actionHref: `mailto:${BHAVYA_EMAIL}?subject=${encodeURIComponent('Portfolio Note')}&body=${encodedBody}`,
        actionLabel: `Send to ${BHAVYA_EMAIL}`,
      },
    ]);
    setDraft('');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, textarea')) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!swipeStartRef.current) return;
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      if (dx < 0) {
        setActiveTab((prev) => Math.min(TABS.length - 1, prev + 1));
      } else {
        setActiveTab((prev) => Math.max(0, prev - 1));
      }
    }
  };

  return (
    <div
      className="relative w-full h-full bg-[#0a0a0a] flex flex-col items-center justify-between px-3 pt-3 pb-4 sm:p-6 overflow-hidden select-none"
      role="dialog"
      aria-label="About Bhavya Interactive iPhone View"
    >
      {/* Top Bar: Plain Back Text Link with Arrow */}
      <div className="relative z-30 w-full shrink-0 flex items-center justify-start sm:absolute sm:top-6 sm:left-6 sm:w-auto pb-2 sm:pb-0">
        <button
          type="button"
          onClick={onClose}
          className="group inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2a33a]"
        >
          <ArrowLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
          <span>Back to Desk</span>
        </button>
      </div>

      {/* Centered Minimalist Dark-Mode iPhone Frame */}
      <div className="relative z-10 flex-1 min-h-0 w-full flex items-center justify-center">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: 14, scale: 0.98 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-[388px] h-[min(750px,100%)] sm:h-[min(785px,calc(100dvh-5rem))]"
        >
          {/* Side Hardware Buttons */}
          <div className="pointer-events-none absolute -left-[2.5px] top-[106px] h-7 w-[2.5px] rounded-l bg-zinc-700" />
          <div className="pointer-events-none absolute -left-[2.5px] top-[148px] h-12 w-[2.5px] rounded-l bg-zinc-700" />
          <div className="pointer-events-none absolute -left-[2.5px] top-[204px] h-12 w-[2.5px] rounded-l bg-zinc-700" />
          <div className="pointer-events-none absolute -right-[2.5px] top-[168px] h-16 w-[2.5px] rounded-r bg-zinc-700" />

          {/* Titanium Hairline Bezel */}
          <div className="w-full h-full rounded-[48px] p-[9px] bg-[#161619] border border-zinc-800 shadow-[0_28px_80px_rgba(0,0,0,0.9)]">
            {/* OLED Screen Surface */}
            <div className="w-full h-full rounded-[40px] bg-[#0a0a0c] border border-zinc-900 overflow-hidden flex flex-col relative">
              {/* Top iOS Status Bar & Dynamic Island (Zero green status dots) */}
              <div className="shrink-0 px-5 pt-3 pb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-[68px]">
                  <span className="font-mono text-[12px] font-semibold tracking-tight text-white tabular-nums">
                    {time24}
                  </span>
                  <span className="text-[9px] font-mono text-zinc-500">IST</span>
                </div>

                {/* Dynamic Island */}
                <div className="flex items-center justify-center rounded-full bg-black border border-zinc-800 px-3.5 py-1">
                  <span className="text-[10px] font-medium text-[#f2a33a] whitespace-nowrap">
                    Open to internships
                  </span>
                </div>

                {/* Monochrome Signal & Battery */}
                <div className="flex items-center justify-end gap-1.5 min-w-[68px]" aria-hidden="true">
                  <div className="flex items-end gap-[1.5px] h-2.5">
                    <span className="w-[2px] h-1 rounded-full bg-zinc-200" />
                    <span className="w-[2px] h-1.5 rounded-full bg-zinc-200" />
                    <span className="w-[2px] h-2 rounded-full bg-zinc-200" />
                    <span className="w-[2px] h-2.5 rounded-full bg-zinc-600" />
                  </div>
                  <div className="w-5 h-2.5 rounded-[3px] border border-zinc-500 p-[1.5px] flex items-center">
                    <div className="w-full h-full rounded-[1.5px] bg-white" />
                  </div>
                </div>
              </div>

              {/* Plain Segmented Tab Line (No cards inside cards) */}
              <div
                className="shrink-0 px-5 pt-1 pb-0 border-b border-zinc-800 grid grid-cols-3"
                role="tablist"
                aria-label="iPhone About Me Widgets"
              >
                {TABS.map((tab, idx) => {
                  const isActive = activeTab === idx;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(idx)}
                      className={`py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2a33a] ${
                        isActive
                          ? 'border-[#f2a33a] text-white'
                          : 'border-transparent text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Horizontally Swipeable 3-Widget Track */}
              <div
                className="flex-1 min-h-0 overflow-hidden relative"
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
              >
                <motion.div
                  className="flex h-full w-full"
                  animate={{ x: `-${activeTab * 100}%` }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 320, damping: 34 }
                  }
                >
                  {/* WIDGET 1: BIO & JOURNEY */}
                  <div
                    className={`w-full shrink-0 h-full overflow-y-auto px-5 py-4 space-y-5 select-text [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                      activeTab === 0 ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                    role="tabpanel"
                    aria-hidden={activeTab !== 0}
                    aria-label="Bio and Journey"
                  >
                    <div className="pb-4 border-b border-zinc-800">
                      <h2
                        className="text-xl font-bold tracking-tight text-white leading-tight"
                        style={{ fontFamily: 'var(--font-display-typing), sans-serif' }}
                      >
                        Bhavya Pandey
                      </h2>
                      <p className="text-xs text-[#f2a33a] font-medium mt-1">
                        Full Stack Developer
                      </p>
                      <p className="text-xs text-zinc-400 mt-1">
                        Pune, India ({dateStr})
                      </p>
                      <p className="mt-3 text-[13px] leading-relaxed text-zinc-200">
                        I build full-stack web apps and AI tools using Next.js, TypeScript, React, and Python.
                      </p>
                    </div>

                    <div className="pb-4 border-b border-zinc-800">
                      <h3 className="text-xs font-semibold text-zinc-400 mb-1">
                        Education
                      </h3>
                      <p className="text-sm font-semibold text-white">
                        Christ University, Pune Lavasa
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Bachelor of Computer Applications (2023 to 2026)
                      </p>
                    </div>

                    <div className="pb-4 border-b border-zinc-800">
                      <h3 className="text-xs font-semibold text-zinc-400 mb-3">
                        Internships
                      </h3>
                      <div className="space-y-3.5">
                        {INTERNSHIP_HIGHLIGHTS.map((item) => (
                          <div key={item.org}>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-[13px] font-semibold text-white">
                                {item.org}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#f2a33a] mt-0.5">
                              {item.role}
                            </p>
                            <p className="text-xs text-zinc-300 leading-snug mt-1">
                              {item.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-5 pt-1 text-xs font-medium">
                      <a
                        href="https://github.com/PseudoBhavya"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-zinc-200 underline underline-offset-4 decoration-zinc-700 hover:text-[#f2a33a]"
                      >
                        GitHub
                      </a>
                      <a
                        href="https://linkedin.com/in/bhavyapandey"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-zinc-200 underline underline-offset-4 decoration-zinc-700 hover:text-[#f2a33a]"
                      >
                        LinkedIn
                      </a>
                      <button
                        type="button"
                        onClick={() => setActiveTab(2)}
                        className="text-[#f2a33a] underline underline-offset-4 hover:text-white cursor-pointer"
                      >
                        Send a note
                      </button>
                    </div>
                  </div>

                  {/* WIDGET 2: SHIPPED & STACK */}
                  <div
                    className={`w-full shrink-0 h-full overflow-y-auto px-5 py-4 space-y-5 select-text [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                      activeTab === 1 ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                    role="tabpanel"
                    aria-hidden={activeTab !== 1}
                    aria-label="Shipped Builds and Core Stack"
                  >
                    <div className="divide-y divide-zinc-800">
                      {SHIPPED_BUILDS.map((build) => {
                        const isExpanded = selectedBuild === build.name;
                        return (
                          <div key={build.name} className="py-3.5 first:pt-0">
                            <button
                              type="button"
                              onClick={() => setSelectedBuild(build.name)}
                              className="w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2a33a]"
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span
                                  className={`text-sm font-semibold tracking-tight ${
                                    isExpanded ? 'text-[#f2a33a]' : 'text-white'
                                  }`}
                                >
                                  {build.name}
                                </span>
                                <span className="text-[11px] font-mono text-zinc-500">
                                  {build.stack.join(', ')}
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                                {build.summary}
                              </p>
                            </button>

                            {isExpanded && (
                              <div className="mt-2.5">
                                <a
                                  href={build.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-white underline underline-offset-4 decoration-zinc-600 hover:text-[#f2a33a]"
                                >
                                  <span>View code on GitHub</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-4 border-t border-zinc-800">
                      <h3 className="text-xs font-semibold text-zinc-400 mb-3">
                        Core stack
                      </h3>

                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {CORE_STACK_ITEMS.map((tool) => {
                          const active = selectedTool === tool;
                          return (
                            <button
                              key={tool}
                              type="button"
                              onClick={() => setSelectedTool(tool)}
                              className={`text-xs font-medium border-b transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#f2a33a] text-[#f2a33a]'
                                  : 'border-transparent text-zinc-300 hover:text-white'
                              }`}
                            >
                              {tool}
                            </button>
                          );
                        })}
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-zinc-300">
                        {STACK_NOTES[selectedTool]}
                      </p>
                    </div>
                  </div>

                  {/* WIDGET 3: PING BHAVYA (Direct iMessage Style, No Boxes Inside Boxes) */}
                  <div
                    className={`w-full shrink-0 h-full flex flex-col px-5 pt-3 pb-3 select-text ${
                      activeTab === 2 ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                    role="tabpanel"
                    aria-hidden={activeTab !== 2}
                    aria-label="Ping Bhavya iMessage Contact"
                  >
                    {/* Clean Contact Line */}
                    <div className="shrink-0 flex items-center justify-between pb-3 border-b border-zinc-800 mb-2">
                      <div>
                        <p className="text-sm font-semibold text-white leading-none">
                          Bhavya Pandey
                        </p>
                        <p className="text-[11px] text-zinc-400 mt-1 font-mono">
                          {BHAVYA_EMAIL}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 hover:text-[#f2a33a] transition-colors cursor-pointer"
                        aria-label="Copy email address"
                      >
                        {copiedEmail ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#f2a33a]" />
                            <span className="text-[#f2a33a]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Message Thread */}
                    <div
                      ref={chatScrollRef}
                      className="flex-1 min-h-0 overflow-y-auto space-y-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {messages.map((msg) => {
                        const isVisitor = msg.sender === 'visitor';
                        const isSystem = msg.sender === 'system';
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${
                              isVisitor ? 'items-end' : 'items-start'
                            }`}
                          >
                            <div
                              className={`max-w-[88%] text-xs leading-relaxed ${
                                isVisitor
                                  ? 'text-[#f2a33a] font-medium text-right'
                                  : isSystem
                                  ? 'text-white border-l-2 border-[#f2a33a] pl-2.5'
                                  : 'text-zinc-200 border-l border-zinc-800 pl-2.5'
                              }`}
                            >
                              <p>{msg.text}</p>
                              {msg.actionHref && msg.actionLabel && (
                                <a
                                  href={msg.actionHref}
                                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#f2a33a] underline underline-offset-4 hover:text-white transition-colors"
                                >
                                  <Mail className="w-3 h-3" />
                                  <span>{msg.actionLabel}</span>
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* One-Tap Plain Prompt Links */}
                    <div className="shrink-0 pt-2 pb-2 border-t border-zinc-800/80 flex flex-wrap gap-x-4 gap-y-1.5">
                      <button
                        type="button"
                        onClick={() => handlePresetClick('ai')}
                        className="text-[11px] text-zinc-300 underline underline-offset-4 decoration-zinc-700 hover:text-[#f2a33a] transition-colors cursor-pointer"
                      >
                        Tell me about your AI projects
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePresetClick('roles')}
                        className="text-[11px] text-zinc-300 underline underline-offset-4 decoration-zinc-700 hover:text-[#f2a33a] transition-colors cursor-pointer"
                      >
                        Are you open to internships or roles?
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePresetClick('email')}
                        className="text-[11px] text-[#f2a33a] underline underline-offset-4 hover:text-white transition-colors cursor-pointer"
                      >
                        {copiedEmail ? 'Email copied' : 'Copy email'}
                      </button>
                    </div>

                    {/* Direct Message Composer */}
                    <form
                      onSubmit={handleSendMessage}
                      className="shrink-0 flex items-center gap-2 pt-2 border-t border-zinc-800"
                    >
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Write a message..."
                        aria-label="Write a message to Bhavya"
                        className="flex-1 min-w-0 bg-transparent py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim()}
                        aria-label="Send message"
                        className="h-7 w-7 shrink-0 rounded-full bg-[#f2a33a] text-black flex items-center justify-center transition-opacity disabled:opacity-25 cursor-pointer disabled:cursor-default hover:opacity-90"
                      >
                        <ArrowUp className="w-3.5 h-3.5 stroke-[2.4]" />
                      </button>
                    </form>
                  </div>
                </motion.div>
              </div>

              {/* Bottom iOS Home Indicator */}
              <div className="shrink-0 pt-2 pb-3 flex items-center justify-center bg-[#0a0a0c] border-t border-zinc-900">
                <div className="w-28 h-1 rounded-full bg-zinc-700" aria-hidden="true" />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default IosAboutPhoneModal;
