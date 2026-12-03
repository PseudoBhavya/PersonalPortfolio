'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Send, Trash2, Volume2, Sparkles } from 'lucide-react';
import { SuggestedQuestions } from './SuggestedQuestions';
import { queryPinkyAssistant } from './bhavyaKnowledge';
import { PROJECTS_DATA } from '../panels/ProjectsPanel';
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
  onAIResponseArrived: (kind?: 'approving' | 'confused' | 'proud' | 'responding') => void;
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
  text: "Hey! I'm Pinky. Ask me about Bhavya's projects, stack, internships, or click \"Let Pinky introduce me.\" for an interactive tour.",
};

export const AssistantChat: React.FC<AssistantChatProps> = ({
  registerLookTarget,
  onHoverQuestion,
  onHoverLeave,
  onChatInputFocus,
  onChatInputBlur,
  onChatTyping,
  onChatSubmit,
  onAIResponseArrived,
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

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesBoxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const introBtnRef = useRef<HTMLButtonElement | null>(null);
  const projectLinksRef = useRef<HTMLDivElement | null>(null);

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
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isLoading) return;

      stopVoiceReply();
      setErrorText(null);

      const userMsg: AssistantMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: trimmed,
      };

      const historyPayload = messages
        .filter((m) => !m.error)
        .map((m) => ({
          role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
          content: m.text,
        }));

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsLoading(true);
      onChatSubmit();

      abortControllerRef.current?.abort();
      const ac = new AbortController();
      abortControllerRef.current = ac;

      try {
        const res = await queryPinkyAssistant(
          { message: trimmed, history: historyPayload },
          ac.signal
        );
        if (ac.signal.aborted) return;

        const botMsg: AssistantMessage = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: res.reply,
          featuredProjectIds: res.featuredProjectIds,
        };
        setMessages((prev) => [...prev, botMsg]);
        setIsLoading(false);

        const isConfusedFallback = res.reply.startsWith(
          'I answer specifically from Bhavya'
        );
        if (isConfusedFallback) {
          onAIResponseArrived('confused');
        } else if (res.featuredProjectIds && res.featuredProjectIds.length > 0) {
          onAIResponseArrived('approving');
        } else {
          onAIResponseArrived('approving');
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const msg =
          err instanceof Error ? err.message : 'Something went wrong while fetching a reply.';
        setErrorText(msg);
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            sender: 'bot',
            text: `I ran into an issue answering that (${msg}). You can try asking again or click one of the topics below.`,
            error: true,
          },
        ]);
        setIsLoading(false);
        onAIResponseArrived('confused');
      }
    },
    [isLoading, messages, onAIResponseArrived, onChatSubmit, stopVoiceReply]
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuery(input);
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    stopVoiceReply();
    setIsLoading(false);
    setErrorText(null);
    setMessages([WELCOME_MESSAGE]);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="pb-3.5 border-b border-zinc-800/90 flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              className="text-xl sm:text-2xl font-bold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display-typing), sans-serif' }}
            >
              Ask Pinky anything.
            </h2>
            <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed mt-1">
              Your little guide to Bhavya&apos;s world. Ask about projects, skills, experience or
              anything I&apos;ve built.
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
              <Trash2 className="w-3.5 h-3.5" />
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
          className="self-start inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-pink-400/50 bg-pink-500/10 hover:bg-pink-500/20 text-xs font-medium text-pink-200 hover:text-white transition-colors duration-150 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-pink-400" />
          <span>Let Pinky introduce me.</span>
        </button>
      </div>

      {/* Messages Feed */}
      <div
        ref={messagesBoxRef}
        className="flex-1 py-3.5 overflow-y-auto space-y-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                className={`max-w-[92%] text-[13.5px] leading-relaxed ${
                  msg.sender === 'user'
                    ? 'text-[#f2a33a] font-medium text-right'
                    : msg.error
                      ? 'text-rose-300/90 border-l border-rose-500/50 pl-3.5'
                      : 'text-zinc-200 border-l border-zinc-800 pl-3.5'
                }`}
              >
                <p>{msg.text}</p>

                {/* Inline project references linked to contextual gaze & proud/approving reactions */}
                {matchedProjects.length > 0 && (
                  <div ref={projectLinksRef} className="flex flex-wrap gap-1.5 mt-2">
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
                        className="text-[11px] font-mono text-pink-300/90 hover:text-white border border-zinc-800 hover:border-pink-400/60 bg-zinc-950/80 px-2 py-0.5 rounded transition-colors"
                      >
                        {proj.title} ↗
                      </a>
                    ))}
                  </div>
                )}

                {msg.sender === 'bot' && !msg.error && msg.id !== 'welcome' && (
                  <button
                    type="button"
                    onClick={() => playVoiceReply(msg.id, msg.text)}
                    className={`mt-1.5 inline-flex items-center gap-1 text-[10px] font-mono transition-colors cursor-pointer ${
                      speakingMsgId === msg.id
                        ? 'text-pink-400'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>{speakingMsgId === msg.id ? 'Stop voice' : 'Listen'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="border-l border-pink-400/50 pl-3.5 text-xs font-mono text-zinc-400"
          >
            Pinky is thinking...
          </div>
        )}

        {errorText && !isLoading && (
          <div className="text-[11px] font-mono text-rose-400/80 pl-3.5">{errorText}</div>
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
          className="flex-1 bg-transparent py-2 text-[14px] text-white placeholder:text-zinc-500 focus:outline-none disabled:opacity-60"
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
