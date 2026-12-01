'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Volume2, VolumeX, Check, Send } from 'lucide-react';
import { Keyboard65, getKeyWeightForCode } from '../typing/Keyboard65';
import { soundEngine, SwitchProfile, KeyWeight } from '../typing/soundEngine';
import { TYPING_SNIPPETS, classifySnippetTokens } from '../typing/snippets';

interface NotebookTypingPanelProps {
  onClose: () => void;
}

const TEST_DURATION_SECONDS = 15;
const EMAIL_ADDRESS = 'pseudobhavya@gmail.com';

const SWITCH_OPTIONS: { id: SwitchProfile; label: string }[] = [
  { id: 'thocky', label: 'Thocky' },
  { id: 'tactile', label: 'Tactile' },
  { id: 'clicky', label: 'Clicky' },
];

export const NotebookTypingPanel: React.FC<NotebookTypingPanelProps> = ({ onClose }) => {
  const prefersReducedMotion = useReducedMotion();

  // Snippet & typing state
  const [snippetIndex, setSnippetIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(TEST_DURATION_SECONDS);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [liveWpm, setLiveWpm] = useState(0);
  const [finalStats, setFinalStats] = useState<{ wpm: number; accuracy: number } | null>(null);

  // Audio & keyboard state
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [switchProfile, setSwitchProfile] = useState<SwitchProfile>('thocky');
  const [pressedCodes, setPressedCodes] = useState<Set<string>>(new Set());

  // Contact / Results drawer state
  const [showContact, setShowContact] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [noteEmail, setNoteEmail] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [noteSent, setNoteSent] = useState(false);

  const startTimestampRef = useRef<number | null>(null);
  const noteContainerRef = useRef<HTMLDivElement | null>(null);

  const activeSnippet = TYPING_SNIPPETS[snippetIndex];
  const tokenRoles = useMemo(
    () => classifySnippetTokens(activeSnippet.code),
    [activeSnippet.code]
  );

  // Expected character right at the caret
  const expectedChar =
    !finished && typed.length < activeSnippet.code.length
      ? activeSnippet.code[typed.length]
      : null;

  // Compute current matching correct count in buffer
  const computeCorrectInBuffer = useCallback(
    (buffer: string) => {
      let count = 0;
      const len = Math.min(buffer.length, activeSnippet.code.length);
      for (let i = 0; i < len; i++) {
        if (buffer[i] === activeSnippet.code[i]) count++;
      }
      return count;
    },
    [activeSnippet.code]
  );

  const finalizeTest = useCallback(
    (buffer: string, totalKeys: number, correctKeys: number, customElapsedSec?: number) => {
      const elapsedSec =
        customElapsedSec ??
        (startTimestampRef.current
          ? Math.max(1, (Date.now() - startTimestampRef.current) / 1000)
          : TEST_DURATION_SECONDS);
      const correctChars = computeCorrectInBuffer(buffer);
      const wpm = Math.max(0, Math.round((correctChars / 5) / (elapsedSec / 60)));
      const accuracy = totalKeys > 0 ? Math.round((correctKeys / totalKeys) * 100) : 100;

      setFinalStats({ wpm, accuracy });
      setLiveWpm(wpm);
      setFinished(true);
      setShowContact(true);
    },
    [computeCorrectInBuffer]
  );

  const resetTest = useCallback((nextIdx?: number) => {
    if (typeof nextIdx === 'number') {
      setSnippetIndex(nextIdx);
    }
    setTyped('');
    setStarted(false);
    setFinished(false);
    setTimeLeft(TEST_DURATION_SECONDS);
    setTotalKeystrokes(0);
    setCorrectKeystrokes(0);
    setLiveWpm(0);
    setFinalStats(null);
    startTimestampRef.current = null;
  }, []);

  // Countdown & Live WPM Ticker
  useEffect(() => {
    if (!started || finished) return;

    const interval = setInterval(() => {
      if (!startTimestampRef.current) return;
      const elapsed = (Date.now() - startTimestampRef.current) / 1000;
      const remaining = Math.max(0, TEST_DURATION_SECONDS - Math.floor(elapsed));
      setTimeLeft(remaining);

      // Update live WPM smoothly
      const correctChars = computeCorrectInBuffer(typed);
      const safeElapsed = Math.max(0.8, elapsed);
      setLiveWpm(Math.max(0, Math.round((correctChars / 5) / (safeElapsed / 60))));

      if (elapsed >= TEST_DURATION_SECONDS) {
        clearInterval(interval);
        finalizeTest(typed, totalKeystrokes, correctKeystrokes, TEST_DURATION_SECONDS);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [
    started,
    finished,
    typed,
    totalKeystrokes,
    correctKeystrokes,
    computeCorrectInBuffer,
    finalizeTest,
  ]);

  // Unified input character processor (supports both physical keyboard & on-screen tap)
  const processKeyInput = useCallback(
    (key: string, code: string, explicitWeight?: KeyWeight) => {
      if (key === 'Escape') {
        onClose();
        return;
      }

      if (key === 'Tab') {
        if (sfxEnabled) soundEngine.playKey(switchProfile, 'mod');
        resetTest((snippetIndex + 1) % TYPING_SNIPPETS.length);
        return;
      }

      // Modifier-only keys: play switch sound subtly without altering test buffer
      if (key === 'Shift' || key === 'Control' || key === 'Alt' || key === 'Meta' || key === 'CapsLock') {
        return;
      }

      if (finished) {
        if (key === 'Enter') {
          if (sfxEnabled) soundEngine.playKey(switchProfile, 'enter');
          resetTest();
        }
        return;
      }

      const weight = explicitWeight ?? getKeyWeightForCode(code);

      if (key === 'Backspace') {
        if (sfxEnabled) soundEngine.playKey(switchProfile, 'backspace');
        setTyped((prev) => prev.slice(0, -1));
        return;
      }

      // Accept printable single characters only
      if (key.length !== 1) return;

      if (!started) {
        startTimestampRef.current = Date.now();
        setStarted(true);
      }

      const currentPos = typed.length;
      if (currentPos >= activeSnippet.code.length) return;

      const isCorrect = key === activeSnippet.code[currentPos];
      if (sfxEnabled) {
        soundEngine.playKey(switchProfile, weight, !isCorrect);
      }

      const nextBuffer = typed + key;
      const nextTotal = totalKeystrokes + 1;
      const nextCorrect = correctKeystrokes + (isCorrect ? 1 : 0);

      setTyped(nextBuffer);
      setTotalKeystrokes(nextTotal);
      setCorrectKeystrokes(nextCorrect);

      // Update immediate WPM feedback on keypress
      const elapsedSec = startTimestampRef.current
        ? Math.max(0.5, (Date.now() - startTimestampRef.current) / 1000)
        : 0.5;
      const bufCorrect = computeCorrectInBuffer(nextBuffer);
      setLiveWpm(Math.max(0, Math.round((bufCorrect / 5) / (elapsedSec / 60))));

      // Auto-complete when full snippet has been typed
      if (nextBuffer.length >= activeSnippet.code.length) {
        finalizeTest(nextBuffer, nextTotal, nextCorrect, elapsedSec);
      }
    },
    [
      activeSnippet.code,
      computeCorrectInBuffer,
      correctKeystrokes,
      finalizeTest,
      finished,
      onClose,
      resetTest,
      sfxEnabled,
      snippetIndex,
      started,
      switchProfile,
      totalKeystrokes,
      typed,
    ]
  );

  // Physical Keyboard Listeners
  useEffect(() => {
    const isTypingInForm = () => {
      const activeEl = document.activeElement;
      if (!activeEl) return false;
      const tag = activeEl.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return true;
      return Boolean(noteContainerRef.current?.contains(activeEl));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Skip typing test capture if visitor is typing inside the inline NOTE box
      if (isTypingInForm()) {
        if (e.key === 'Escape') {
          (document.activeElement as HTMLElement | null)?.blur();
        }
        return;
      }

      // Allow Enter/Space to activate an explicitly keyboard-focused link or control
      const activeTag = document.activeElement?.tagName;
      if ((activeTag === 'A' || activeTag === 'BUTTON') && (e.key === 'Enter' || e.key === ' ')) {
        return;
      }

      if (e.key === 'Tab' || e.key === ' ' || e.key === 'Backspace' || e.key === 'Enter') {
        e.preventDefault();
      }

      // Track physically held keys for synchronized keycap sink animation
      if (!e.repeat) {
        setPressedCodes((prev) => {
          const next = new Set(prev);
          next.add(e.code);
          return next;
        });
        processKeyInput(e.key, e.code);
      } else if (e.key === 'Backspace' || e.key.length === 1) {
        processKeyInput(e.key, e.code);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      setPressedCodes((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    };

    const handleBlur = () => {
      setPressedCodes(new Set());
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [processKeyInput]);

  const handleVirtualPress = useCallback(
    ({ key, code, weight }: { key: string; code: string; weight: KeyWeight }) => {
      // Clear any active form focus when tapping the mechanical keyboard directly
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      processKeyInput(key, code, weight);
    },
    [processKeyInput]
  );

  const handleCopyEmail = async () => {
    if (sfxEnabled) soundEngine.playKey(switchProfile, 'alpha');
    try {
      await navigator.clipboard.writeText(EMAIL_ADDRESS);
    } catch {
      // Clipboard fallback ignored cleanly
    }
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  const handleSendNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteMessage.trim()) return;
    if (sfxEnabled) soundEngine.playKey(switchProfile, 'enter');
    setNoteSent(true);
    setTimeout(() => {
      setNoteMessage('');
      setNoteEmail('');
      setNoteSent(false);
      setShowNoteBox(false);
    }, 1800);
  };

  return (
    <div
      className="relative w-full h-full min-h-screen overflow-y-auto overflow-x-hidden flex flex-col justify-between select-none"
      style={
        {
          '--tc-bg': '#0a0a0a',
          '--tc-keycap': '#17171a',
          '--tc-text': '#f4f4f5',
          '--tc-muted': '#6e6f78',
          '--tc-accent': '#f2a33a',
          backgroundColor: 'var(--tc-bg)',
          color: 'var(--tc-text)',
          fontFamily: 'var(--font-jetbrains-mono), ui-monospace, monospace',
        } as React.CSSProperties
      }
    >
      {/* Caret blink CSS honoring prefers-reduced-motion */}
      <style>{`
        @keyframes tcCaretBlink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .tc-caret {
          animation: tcCaretBlink 1.05s step-end infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .tc-caret {
            animation: none;
            opacity: 1;
          }
        }
      `}</style>

      {/* Calm Generated Matte Studio Backdrop + Soft Keyboard Diffuser Glow */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="/images/typing-backdrop.jpg"
          alt=""
          className="w-full h-full object-cover opacity-75"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 56%, rgba(255,255,255,0.035) 0%, rgba(10,10,10,0.45) 55%, rgba(10,10,10,0.92) 100%)',
          }}
        />
      </div>

      {/* Top Chrome Bar: ESC Back Keycap (Left) + SFX & Switch Selector (Right) */}
      <header className="relative z-20 w-full max-w-[1040px] mx-auto px-4 sm:px-8 pt-4 sm:pt-6 flex items-center justify-between gap-2 sm:gap-4 shrink-0">
        {/* Top-Left Keycap Button: ESC Back to Desk */}
        <button
          type="button"
          onClick={onClose}
          className="group inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg border border-white/[0.08] text-xs whitespace-nowrap shrink-0 transition-all duration-100 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] active:translate-y-[1.5px]"
          style={{
            background: 'linear-gradient(180deg, #1b1b1f 0%, var(--tc-keycap) 100%)',
            boxShadow: '0 2px 0 #050507, inset 0 1px 0 rgba(255,255,255,0.08)',
          }}
          aria-label="Back to Desk"
        >
          <span
            className="px-1.5 py-0.5 rounded-[4px] border border-white/[0.09] text-[10px] font-semibold tracking-wider"
            style={{
              backgroundColor: '#0e0e11',
              color: 'var(--tc-text)',
            }}
          >
            ESC
          </span>
          <span
            className="text-[11px] font-medium tracking-wide group-hover:text-white transition-colors"
            style={{ color: 'var(--tc-muted)' }}
          >
            Back<span className="hidden sm:inline"> to Desk</span>
          </span>
        </button>

        {/* Top-Right Controls: SFX Toggle + Mechanical Switch Selector */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Tiny SFX Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = !sfxEnabled;
              setSfxEnabled(next);
              if (next) soundEngine.playKey(switchProfile, 'alpha');
            }}
            aria-pressed={sfxEnabled}
            aria-label={sfxEnabled ? 'Mute keystroke sound' : 'Enable keystroke sound'}
            className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border border-white/[0.08] text-[10px] tracking-wider uppercase whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] active:translate-y-[1px]"
            style={{
              backgroundColor: 'var(--tc-keycap)',
              color: sfxEnabled ? 'var(--tc-text)' : 'var(--tc-muted)',
              boxShadow: '0 2px 0 #050507, inset 0 1px 0 rgba(255,255,255,0.06)',
            }}
          >
            {sfxEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
            <span>SFX</span>
          </button>

          {/* Switch Selector: Thocky / Tactile / Clicky */}
          <div
            role="radiogroup"
            aria-label="Mechanical switch sound profile"
            className="inline-flex items-center p-0.5 rounded-lg border border-white/[0.08]"
            style={{
              backgroundColor: '#111114',
              boxShadow: '0 2px 0 #050507',
            }}
          >
            {SWITCH_OPTIONS.map((opt) => {
              const isSelected = switchProfile === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setSwitchProfile(opt.id);
                    if (sfxEnabled) soundEngine.playKey(opt.id, 'alpha');
                  }}
                  className="px-1.5 sm:px-2.5 py-1 rounded-[6px] text-[10px] tracking-wide whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)]"
                  style={{
                    backgroundColor: isSelected ? 'var(--tc-keycap)' : 'transparent',
                    color: isSelected ? 'var(--tc-text)' : 'var(--tc-muted)',
                    boxShadow: isSelected
                      ? 'inset 0 1px 0 rgba(255,255,255,0.09), 0 1px 2px rgba(0,0,0,0.6)'
                      : 'none',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Centered Three-Zone Workspace */}
      <main className="relative z-10 flex-1 w-full max-w-[820px] mx-auto px-4 sm:px-8 pt-4 pb-10 sm:py-6 flex flex-col items-center justify-center gap-6 sm:gap-8">
        {/* ============================================================== */}
        {/* ZONE 1: CODE SNIPPET + LIVE TIMER & WPM                        */}
        {/* ============================================================== */}
        <section
          aria-label="Developer typing snippet"
          className="w-full max-w-[740px] flex flex-col gap-4"
        >
          {/* Quiet Metadata Strip: Snippet Switcher, Live Timer/WPM, Skip to Contact */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] tracking-wide">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (sfxEnabled) soundEngine.playKey(switchProfile, 'mod');
                  resetTest((snippetIndex + 1) % TYPING_SNIPPETS.length);
                }}
                className="inline-flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] rounded px-1 -ml-1 hover:text-[var(--tc-text)]"
                style={{ color: 'var(--tc-muted)' }}
                title="Cycle code snippet (Tab)"
              >
                <span className="px-1.5 py-0.5 rounded border border-white/[0.08] text-[9px] uppercase">
                  TAB
                </span>
                <span>
                  {activeSnippet.label} 0{snippetIndex + 1} of 0{TYPING_SNIPPETS.length}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-4 tabular-nums">
              {started && !finished ? (
                <div className="flex items-center gap-3.5 text-xs font-medium">
                  <span style={{ color: 'var(--tc-muted)' }}>
                    WPM <strong style={{ color: 'var(--tc-text)' }}>{liveWpm}</strong>
                  </span>
                  <span style={{ color: 'var(--tc-accent)' }} className="font-semibold">
                    {timeLeft}s
                  </span>
                </div>
              ) : !finished ? (
                <span className="text-[11px]" style={{ color: 'var(--tc-muted)' }}>
                  Type to start (15s)
                </span>
              ) : null}

              {!showContact && (
                <button
                  type="button"
                  onClick={() => setShowContact(true)}
                  className="text-[11px] underline underline-offset-4 decoration-white/20 hover:decoration-white/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] rounded"
                  style={{ color: 'var(--tc-muted)' }}
                >
                  Skip to Contact
                </button>
              )}
            </div>
          </div>

          {/* Syntax-Highlighted Monospace Passage (No input box) */}
          <div
            className="relative py-2 text-[17px] sm:text-[21px] md:text-[23px] leading-[1.7] tracking-[-0.015em] break-words whitespace-pre-wrap"
            style={{
              fontFamily: 'var(--font-jetbrains-mono), monospace',
            }}
          >
            {activeSnippet.code.split('').map((expected, idx) => {
              const isTyped = idx < typed.length;
              const isCurrent = idx === typed.length && !finished;
              const isCorrect = isTyped && typed[idx] === expected;
              const isMistake = isTyped && typed[idx] !== expected;
              const role = tokenRoles[idx];

              // Strictly adheres to our 5 CSS variables + coral red exclusively for mistakes
              let charColor = 'var(--tc-muted)';
              let fontWeight = 400;

              if (isMistake) {
                charColor = '#ff6e6e';
              } else if (isCorrect) {
                charColor = role === 'keyword' ? 'var(--tc-accent)' : 'var(--tc-text)';
                fontWeight = role === 'keyword' ? 600 : 500;
              } else {
                // Untyped syntax structure stays within calm muted slate hierarchy
                charColor = role === 'keyword' ? '#8c92a4' : 'var(--tc-muted)';
                fontWeight = role === 'keyword' ? 500 : 400;
              }

              return (
                <span key={idx} className="relative inline">
                  {isCurrent && (
                    <span
                      aria-hidden="true"
                      className="tc-caret absolute left-0 top-[0.12em] w-[2px] h-[1.22em] -ml-[1px] rounded-full pointer-events-none"
                      style={{ backgroundColor: 'var(--tc-accent)' }}
                    />
                  )}
                  <span
                    style={{
                      color: charColor,
                      fontWeight,
                      textDecorationLine: isMistake ? 'underline' : 'none',
                      textDecorationColor: isMistake ? 'rgba(255, 110, 110, 0.7)' : 'transparent',
                      textUnderlineOffset: '5px',
                    }}
                  >
                    {expected}
                  </span>
                </span>
              );
            })}
            {!finished && typed.length === activeSnippet.code.length && (
              <span
                aria-hidden="true"
                className="tc-caret inline-block align-middle w-[2px] h-[1.15em] ml-[1px] rounded-full"
                style={{ backgroundColor: 'var(--tc-accent)' }}
              />
            )}
          </div>
        </section>

        {/* ============================================================== */}
        {/* ZONE 2: COMPACT 65% MECHANICAL KEYBOARD                        */}
        {/* ============================================================== */}
        <section aria-label="65 percent mechanical keyboard" className="w-full">
          <Keyboard65
            pressedCodes={pressedCodes}
            expectedChar={expectedChar}
            onVirtualPress={handleVirtualPress}
            disabled={finished}
          />
        </section>

        {/* ============================================================== */}
        {/* ZONE 3: RESULTS & CONTACT LINKS                                */}
        {/* ============================================================== */}
        <section
          aria-label="Typing results and developer contact links"
          className="w-full max-w-[740px] min-h-[112px] flex flex-col items-center justify-start gap-6"
        >
          <AnimatePresence>
            {(finished || showContact) && (
              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: 'easeOut' }}
                className="w-full flex flex-col items-center gap-6"
              >
                {/* Large Display Metrics when typing test completes */}
                {finished && finalStats && (
                  <div className="flex flex-wrap items-baseline justify-center gap-10 sm:gap-14">
                    <div className="flex flex-col items-center">
                      <span
                        className="text-5xl sm:text-6xl font-bold tracking-tight tabular-nums leading-none"
                        style={{
                          fontFamily: 'var(--font-display-typing), sans-serif',
                          color: 'var(--tc-text)',
                        }}
                      >
                        {finalStats.wpm}
                      </span>
                      <span
                        className="mt-1.5 text-[11px] uppercase tracking-[0.22em]"
                        style={{ color: 'var(--tc-muted)' }}
                      >
                        WPM
                      </span>
                    </div>

                    <div className="flex flex-col items-center">
                      <span
                        className="text-5xl sm:text-6xl font-bold tracking-tight tabular-nums leading-none"
                        style={{
                          fontFamily: 'var(--font-display-typing), sans-serif',
                          color: 'var(--tc-text)',
                        }}
                      >
                        {finalStats.accuracy}%
                      </span>
                      <span
                        className="mt-1.5 text-[11px] uppercase tracking-[0.22em]"
                        style={{ color: 'var(--tc-muted)' }}
                      >
                        Accuracy
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => resetTest()}
                      className="self-center px-3 py-1.5 rounded-lg border border-white/[0.09] text-[11px] uppercase tracking-wider hover:text-white transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] active:translate-y-[1px]"
                      style={{
                        backgroundColor: 'var(--tc-keycap)',
                        color: 'var(--tc-muted)',
                        boxShadow: '0 2px 0 #050507',
                      }}
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* Keycap-style Social & Contact Row: GH, IN, X, @, NOTE */}
                <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                  <a
                    href="https://github.com/PseudoBhavya"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center min-w-[48px] h-10 px-3.5 rounded-lg border border-white/[0.08] text-xs font-semibold tracking-wider hover:border-white/25 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] active:translate-y-[1.5px]"
                    style={{
                      background: 'linear-gradient(180deg, #1b1b1f 0%, var(--tc-keycap) 100%)',
                      color: 'var(--tc-text)',
                      boxShadow: '0 3px 0 #050507, inset 0 1px 0 rgba(255,255,255,0.08)',
                    }}
                    aria-label="GitHub profile"
                    title="GitHub"
                  >
                    GH
                  </a>

                  <a
                    href="https://linkedin.com/in/pseudobhavya"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center min-w-[48px] h-10 px-3.5 rounded-lg border border-white/[0.08] text-xs font-semibold tracking-wider hover:border-white/25 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] active:translate-y-[1.5px]"
                    style={{
                      background: 'linear-gradient(180deg, #1b1b1f 0%, var(--tc-keycap) 100%)',
                      color: 'var(--tc-text)',
                      boxShadow: '0 3px 0 #050507, inset 0 1px 0 rgba(255,255,255,0.08)',
                    }}
                    aria-label="LinkedIn profile"
                    title="LinkedIn"
                  >
                    IN
                  </a>

                  <a
                    href="https://x.com/pseudobhavya"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center min-w-[48px] h-10 px-3.5 rounded-lg border border-white/[0.08] text-xs font-semibold tracking-wider hover:border-white/25 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] active:translate-y-[1.5px]"
                    style={{
                      background: 'linear-gradient(180deg, #1b1b1f 0%, var(--tc-keycap) 100%)',
                      color: 'var(--tc-text)',
                      boxShadow: '0 3px 0 #050507, inset 0 1px 0 rgba(255,255,255,0.08)',
                    }}
                    aria-label="Twitter / X profile"
                    title="Twitter / X"
                  >
                    X
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center justify-center gap-1.5 min-w-[48px] h-10 px-3.5 rounded-lg border border-white/[0.08] text-xs font-semibold tracking-wider hover:border-white/25 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] active:translate-y-[1.5px]"
                    style={{
                      background: 'linear-gradient(180deg, #1b1b1f 0%, var(--tc-keycap) 100%)',
                      color: copiedEmail ? 'var(--tc-accent)' : 'var(--tc-text)',
                      boxShadow: '0 3px 0 #050507, inset 0 1px 0 rgba(255,255,255,0.08)',
                    }}
                    aria-label="Copy email address"
                    title={`Copy ${EMAIL_ADDRESS}`}
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <span>@</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (sfxEnabled) soundEngine.playKey(switchProfile, 'alpha');
                      setShowNoteBox((prev) => !prev);
                    }}
                    aria-expanded={showNoteBox}
                    className="inline-flex items-center justify-center min-w-[64px] h-10 px-3.5 rounded-lg border border-white/[0.08] text-xs font-semibold tracking-wider hover:border-white/25 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] active:translate-y-[1.5px]"
                    style={{
                      background: showNoteBox
                        ? '#1f2026'
                        : 'linear-gradient(180deg, #1b1b1f 0%, var(--tc-keycap) 100%)',
                      color: showNoteBox ? 'var(--tc-accent)' : 'var(--tc-text)',
                      boxShadow: showNoteBox
                        ? '0 1px 0 #050507, inset 0 1px 0 rgba(242,163,58,0.28)'
                        : '0 3px 0 #050507, inset 0 1px 0 rgba(255,255,255,0.08)',
                    }}
                    aria-label="Open inline note message box"
                  >
                    NOTE
                  </button>
                </div>

                {/* Inline Compact Message Box (Opens on NOTE) */}
                <AnimatePresence>
                  {showNoteBox && (
                    <motion.div
                      ref={noteContainerRef}
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="w-full max-w-[440px] rounded-xl border border-white/[0.09] p-3.5"
                      style={{
                        backgroundColor: '#111114',
                        boxShadow: '0 18px 40px rgba(0,0,0,0.85)',
                      }}
                    >
                      {noteSent ? (
                        <div className="py-4 text-center text-xs tracking-wide" style={{ color: 'var(--tc-accent)' }}>
                          Message received. I will reply soon.
                        </div>
                      ) : (
                        <form onSubmit={handleSendNote} className="flex flex-col gap-2.5">
                          <input
                            type="email"
                            value={noteEmail}
                            onChange={(e) => setNoteEmail(e.target.value)}
                            placeholder="your@email.com (optional)"
                            className="w-full px-3 py-2 rounded-lg text-xs border border-white/[0.08] bg-[#0a0a0c] text-[var(--tc-text)] placeholder:text-[var(--tc-muted)] focus:outline-none focus:border-[var(--tc-accent)]"
                          />
                          <div className="flex gap-2">
                            <textarea
                              rows={2}
                              value={noteMessage}
                              onChange={(e) => setNoteMessage(e.target.value)}
                              placeholder="Write a short note..."
                              className="flex-1 px-3 py-2 rounded-lg text-xs border border-white/[0.08] bg-[#0a0a0c] text-[var(--tc-text)] placeholder:text-[var(--tc-muted)] resize-none focus:outline-none focus:border-[var(--tc-accent)]"
                              autoFocus
                            />
                            <button
                              type="submit"
                              disabled={!noteMessage.trim()}
                              className="px-3.5 rounded-lg border border-white/[0.1] flex items-center justify-center transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent)] active:translate-y-[1px]"
                              style={{
                                backgroundColor: 'var(--tc-keycap)',
                                color: 'var(--tc-text)',
                              }}
                              aria-label="Send message"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </form>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
};

export default NotebookTypingPanel;
