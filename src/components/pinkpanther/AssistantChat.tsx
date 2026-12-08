'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Send, Trash2, Volume2, Sparkles, RotateCcw } from 'lucide-react';
import { SuggestedQuestions } from './SuggestedQuestions';
import { streamPinkyChat } from './bhavyaKnowledge';
import { PROJECTS_DATA } from '@/data/channels';
import type { LookTargetInput, NamedLookTarget } from './CharacterInteractionController';

export interface AssistantMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  featuredProjectIds?: string[];
  error?: boolean;
}

interface AssistantChatProps {
  registerLookTarget: (name: NamedLookTarget, el: HTMLElement | null) => void;
  onHoverQuestion: (target: LookTargetInput) => void;
  onHoverLeave: () => void;
  onChatInputFocus: () => void;
  onChatInputBlur: () => void;
  onChatTyping: () => void;
  onChatSubmit: () => void;
  onChatStreamingStart?: () => void;
  onAIResponseArrived: (kind?: 'approving' | 'confused' | 'proud' | 'responding') => void;
  onChatReset?: () => void;
  onStartSpeaking: () => void;
  onStopSpeaking: () => void;
  onSpeechEnergy: (energy: number) => void;
  onProjectHover: (target: LookTargetInput) => void;
  onProjectClick: (target?: LookTargetInput) => void;
  onLinkClick: (target?: LookTargetInput) => void;
  onStartIntroduction: () => void;
}

const WELCOME_MESSAGE: AssistantMessage = {
  id: 'welcome',
  sender: 'bot',
  text: "Hey! I'm Pinky. What would you like to know?",
};

function renderFormattedMessage(text: string): React.ReactNode {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code key={idx} className="rounded bg-[#161822] px-1 py-0.5 text-[13px] text-zinc-200 font-mono">
          {token.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-pink-300 underline decoration-pink-400/50 hover:text-white transition-colors"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export const AssistantChat: React.FC<AssistantChatProps> = ({
  registerLookTarget,
  onHoverQuestion,
  onHoverLeave,
  onChatInputFocus,
  onChatInputBlur,
  onChatTyping,
  onChatSubmit,
  onChatStreamingStart,
  onAIResponseArrived,
  onChatReset,
  onStartSpeaking,
  onStopSpeaking,
  onSpeechEnergy,
  onProjectHover,
  onProjectClick,
  onLinkClick,
  onStartIntroduction,
}) => {
  const [messages, setMessages] = useState<AssistantMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [failedQuery, setFailedQuery] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesBoxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const introBtnRef = useRef<HTMLButtonElement | null>(null);
  const projectLinksRef = useRef<HTMLDivElement | null>(null);
  const interactionIdRef = useRef<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const speakTimerRef = useRef<number | null>(null);
  const fallbackSpeakTimerRef = useRef<number | null>(null);

  useEffect(() => {
    registerLookTarget('conversationMessages', messagesBoxRef.current);
    registerLookTarget('chatInput', inputRef.current);
    registerLookTarget('introductionButton', introBtnRef.current);
    registerLookTarget('projectLinks', projectLinksRef.current);

    return () => {
      registerLookTarget('conversationMessages', null);
      registerLookTarget('chatInput', null);
      registerLookTarget('introductionButton', null);
      registerLookTarget('projectLinks', null);
    };
  }, [registerLookTarget]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const stopVoiceReply = useCallback(() => {
    if (speakTimerRef.current !== null) {
      window.clearInterval(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (fallbackSpeakTimerRef.current !== null) {
      window.clearTimeout(fallbackSpeakTimerRef.current);
      fallbackSpeakTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cleanup cancel errors
      }
    }
    setSpeakingMsgId(null);
    onSpeechEnergy(0);
    onStopSpeaking();
  }, [onSpeechEnergy, onStopSpeaking]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      stopVoiceReply();
    };
  }, [stopVoiceReply]);

  const playVoiceReply = useCallback(
    (msgId: string, text: string) => {
      if (speakingMsgId === msgId) {
        stopVoiceReply();
        return;
      }

      stopVoiceReply();
      setSpeakingMsgId(msgId);
      onStartSpeaking();

      let tick = 0;
      speakTimerRef.current = window.setInterval(() => {
        tick += 0.55;
        onSpeechEnergy(0.42 + 0.45 * Math.abs(Math.sin(tick)));
      }, 90);

      if (
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        'SpeechSynthesisUtterance' in window
      ) {
        try {
          const utter = new SpeechSynthesisUtterance(text);
          utter.rate = 1.02;
          utter.onend = () => stopVoiceReply();
          utter.onerror = () => stopVoiceReply();
          window.speechSynthesis.speak(utter);
          return;
        } catch {
          // Fall back to timed visual speaking cadence
        }
      }

      const fallbackMs = Math.min(Math.max(text.length * 42, 2200), 6500);
      fallbackSpeakTimerRef.current = window.setTimeout(() => {
        stopVoiceReply();
      }, fallbackMs);
    },
    [onSpeechEnergy, onStartSpeaking, speakingMsgId, stopVoiceReply]
  );

  const submitQuery = useCallback(
    async (rawText: string, options?: { isRetry?: boolean }) => {
      const trimmed = rawText.trim();
      if (!trimmed || isLoading) return;

      stopVoiceReply();
      setErrorText(null);
      setFailedQuery(null);

      const historyPayload = messages
        .filter((m) => !m.error && m.id !== 'welcome')
        .slice(-12)
        .map((m) => ({
          role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
          content: m.text,
        }));

      if (!options?.isRetry) {
        const userMsg: AssistantMessage = {
          id: `u-${Date.now()}`,
          sender: 'user',
          text: trimmed,
        };
        setMessages((prev) => [...prev, userMsg]);
        setInput('');
      } else {
        setMessages((prev) => prev.filter((m) => !m.error));
      }

      setIsLoading(true);
      onChatSubmit();

      abortControllerRef.current?.abort();
      const ac = new AbortController();
      abortControllerRef.current = ac;

      const botMsgId = `b-${Date.now()}`;
      let botMessageCreated = false;
      let streamedText = '';

      try {
        await streamPinkyChat(
          {
            message: trimmed,
            previousInteractionId: interactionIdRef.current,
            history: historyPayload,
          },
          {
            onMeta: (nextId) => {
              if (!ac.signal.aborted && nextId) {
                interactionIdRef.current = nextId;
              }
            },
            onDelta: (chunk) => {
              if (ac.signal.aborted || !chunk) return;
              streamedText += chunk;
              if (!botMessageCreated) {
                botMessageCreated = true;
                onChatStreamingStart?.();
                setMessages((prev) => [
                  ...prev,
                  { id: botMsgId, sender: 'bot', text: streamedText },
                ]);
              } else {
                const nextSnapshot = streamedText;
                setMessages((prev) =>
                  prev.map((m) => (m.id === botMsgId ? { ...m, text: nextSnapshot } : m))
                );
              }
            },
            onDone: (doneMeta) => {
              if (ac.signal.aborted) return;
              if (doneMeta.interactionId) {
                interactionIdRef.current = doneMeta.interactionId;
              }
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === botMsgId
                    ? { ...m, featuredProjectIds: doneMeta.featuredProjectIds }
                    : m
                )
              );
              setIsLoading(false);
              onAIResponseArrived(doneMeta.mood);
            },
          },
          ac.signal
        );
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const msg =
          err instanceof Error ? err.message : 'Something went wrong while fetching a reply.';
        setErrorText(msg);
        setFailedQuery(trimmed);
        if (botMessageCreated) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId ? { ...m, text: `${m.text}\n\n(${msg})`, error: true } : m
            )
          );
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: `e-${Date.now()}`,
              sender: 'bot',
              text: msg,
              error: true,
            },
          ]);
        }
        setIsLoading(false);
        onAIResponseArrived('confused');
      }
    },
    [isLoading, messages, onAIResponseArrived, onChatStreamingStart, onChatSubmit, stopVoiceReply]
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuery(input);
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    stopVoiceReply();
    interactionIdRef.current = null;
    setIsLoading(false);
    setErrorText(null);
    setFailedQuery(null);
    setMessages([WELCOME_MESSAGE]);
    onChatReset?.();
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="pb-4 border-b border-zinc-800 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              className="text-[34px] sm:text-[38px] font-bold tracking-tight text-white leading-[1.1]"
              style={{ fontFamily: 'var(--font-geist-sans), var(--font-plus-jakarta), sans-serif' }}
            >
              Ask Pinky anything.
            </h2>
            <p className="text-[15px] sm:text-[16px] font-medium text-zinc-400 leading-snug mt-1.5">
              Your guide to Bhavya&apos;s world.
            </p>
          </div>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear conversation"
              title="Clear conversation"
              className="p-1.5 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Interactive Introduction Primary CTA */}
        <button
          ref={introBtnRef}
          type="button"
          onMouseEnter={() => onHoverQuestion('introductionButton')}
          onFocus={() => onHoverQuestion('introductionButton')}
          onMouseLeave={onHoverLeave}
          onBlur={onHoverLeave}
          onClick={onStartIntroduction}
          className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-md border border-zinc-700 bg-[#15171e] hover:bg-[#1c1f29] hover:border-pink-400/60 text-[14px] font-semibold text-zinc-100 hover:text-white transition-colors duration-150 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-pink-400" />
          <span>Meet Bhavya with Pinky</span>
        </button>
      </div>

      {/* Messages Feed */}
      <div
        ref={messagesBoxRef}
        className="flex-1 py-4 overflow-y-auto space-y-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {messages.map((msg) => {
          const matchedProjects = msg.featuredProjectIds
            ? PROJECTS_DATA.filter((p) => msg.featuredProjectIds?.includes(p.id))
            : [];

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[94%] text-[15px] sm:text-[16px] font-medium leading-relaxed ${
                  msg.sender === 'user'
                    ? 'text-[#f2a33a] text-right'
                    : msg.error
                      ? 'text-rose-300 border-l-2 border-rose-500/60 pl-3.5'
                      : 'text-zinc-100 border-l-2 border-zinc-800 pl-3.5'
                }`}
              >
                <p className="whitespace-pre-line">{renderFormattedMessage(msg.text)}</p>

                {/* Inline project references linked to contextual gaze & proud/approving reactions */}
                {matchedProjects.length > 0 && (
                  <div ref={projectLinksRef} className="flex flex-wrap gap-2 mt-2.5">
                    {matchedProjects.map((proj) => (
                      <a
                        key={proj.id}
                        href={proj.githubUrl || proj.liveUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          onProjectClick(e.currentTarget);
                          onLinkClick(e.currentTarget);
                        }}
                        onMouseEnter={(e) => onProjectHover(e.currentTarget)}
                        onMouseLeave={onHoverLeave}
                        className="text-[12px] font-medium text-pink-300 hover:text-white border border-zinc-800 hover:border-zinc-600 bg-[#121318] px-2.5 py-1 rounded transition-colors"
                      >
                        {proj.title} ↗
                      </a>
                    ))}
                  </div>
                )}

                {msg.sender === 'bot' &&
                  !msg.error &&
                  msg.id !== 'welcome' &&
                  !(isLoading && msg === messages[messages.length - 1]) && (
                  <button
                    type="button"
                    onClick={() => playVoiceReply(msg.id, msg.text)}
                    className={`mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                      speakingMsgId === msg.id
                        ? 'text-pink-400'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{speakingMsgId === msg.id ? 'Stop voice' : 'Listen'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && messages[messages.length - 1]?.sender !== 'bot' && (
          <div
            role="status"
            aria-live="polite"
            className="border-l-2 border-pink-400/60 pl-3.5 text-[14px] font-medium text-zinc-400"
          >
            Pinky is thinking...
          </div>
        )}

        {errorText && !isLoading && failedQuery && (
          <div className="flex flex-wrap items-center gap-3 pl-3.5 text-[12px] font-medium text-rose-400">
            <button
              type="button"
              data-testid="pinky-retry-btn"
              onClick={() => submitQuery(failedQuery, { isRetry: true })}
              className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-[#191418] px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:border-rose-400 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions */}
      <SuggestedQuestions
        disabled={isLoading}
        registerLookTarget={registerLookTarget}
        onHoverQuestion={onHoverQuestion}
        onLeaveQuestion={onHoverLeave}
        onSelectQuestion={submitQuery}
      />

      {/* Input Bar */}
      <form
        onSubmit={handleFormSubmit}
        className="pt-2.5 border-t border-zinc-800/90 flex items-center gap-2.5"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onFocus={onChatInputFocus}
          onBlur={onChatInputBlur}
          onChange={(e) => {
            setInput(e.target.value);
            onChatTyping();
          }}
          disabled={isLoading}
          placeholder="Ask Pinky a question..."
          aria-label="Ask Pinky a question"
          className="flex-1 bg-transparent py-2.5 text-[15px] sm:text-[16px] font-medium text-white placeholder:text-zinc-500 focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          aria-label="Send message"
          className={`p-2 transition-colors duration-150 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${
            input.trim() && !isLoading ? 'text-[#f2a33a] hover:text-white' : 'text-zinc-500'
          }`}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
