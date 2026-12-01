'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';

interface AboutPanelProps {
  onClose?: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
}

export const AboutPanel: React.FC<AboutPanelProps> = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const prevXRef = useRef<number | null>(null);
  const targetTimeRef = useRef<number>(0);
  const isSeekingRef = useRef<boolean>(false);

  // Chatbot state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Hey. Ask me about what I have built, what tools I use, or how to reach me.',
      timestamp: 'Just now',
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // SENSITIVITY per specification: 0.8
    const SENSITIVITY = 0.8;

    const handleMouseMove = (e: MouseEvent) => {
      const v = videoRef.current;
      if (!v || !v.duration || isNaN(v.duration)) return;

      if (prevXRef.current === null) {
        prevXRef.current = e.clientX;
        return;
      }

      const delta = e.clientX - prevXRef.current;
      prevXRef.current = e.clientX;

      // Convert delta to time offset based on window.innerWidth * SENSITIVITY * duration
      const timeOffset = (delta / window.innerWidth) * SENSITIVITY * v.duration;
      let nextTime = targetTimeRef.current + timeOffset;
      nextTime = Math.max(0, Math.min(v.duration, nextTime));
      targetTimeRef.current = nextTime;

      // Seek if not currently waiting on a seek response
      if (!isSeekingRef.current) {
        isSeekingRef.current = true;
        v.currentTime = nextTime;
      }
    };

    const handleMouseEnter = (e: MouseEvent) => {
      prevXRef.current = e.clientX;
    };

    const handleMouseLeave = () => {
      prevXRef.current = null;
    };

    // Mobile / touch support
    const handleTouchMove = (e: TouchEvent) => {
      const v = videoRef.current;
      if (!v || !v.duration || isNaN(v.duration) || e.touches.length === 0) return;

      const clientX = e.touches[0].clientX;
      if (prevXRef.current === null) {
        prevXRef.current = clientX;
        return;
      }

      const delta = clientX - prevXRef.current;
      prevXRef.current = clientX;

      const timeOffset = (delta / window.innerWidth) * SENSITIVITY * v.duration;
      let nextTime = targetTimeRef.current + timeOffset;
      nextTime = Math.max(0, Math.min(v.duration, nextTime));
      targetTimeRef.current = nextTime;

      if (!isSeekingRef.current) {
        isSeekingRef.current = true;
        v.currentTime = nextTime;
      }
    };

    const handleTouchEnd = () => {
      prevXRef.current = null;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseenter', handleMouseEnter);
    window.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseenter', handleMouseEnter);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  const handleSeeked = () => {
    const video = videoRef.current;
    if (!video || !video.duration) {
      isSeekingRef.current = false;
      return;
    }

    // Queue next seek if targetTime moved during previous seek to avoid seek-flooding
    if (Math.abs(video.currentTime - targetTimeRef.current) > 0.02) {
      video.currentTime = targetTimeRef.current;
    } else {
      isSeekingRef.current = false;
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    // Prime initial frame
    video.currentTime = 0.05;
    targetTimeRef.current = 0.05;
  };

  // Chat response generator
  const getBotResponse = (query: string): string => {
    const q = query.toLowerCase();

    if (q.includes('project') || q.includes('work') || q.includes('built') || q.includes('portfolio')) {
      return 'I have built DevDebug AI for resume checks, GravitasAI at the CIT Coimbatore hackathon, DilSeTadka with Spring Boot and MySQL, Sorted to visualize algorithms, and CubeSnap for solving a Rubik cube.';
    }

    if (q.includes('skill') || q.includes('stack') || q.includes('tech') || q.includes('language')) {
      return 'Most of my work uses TypeScript, React, Next.js, Node.js, Spring Boot, Java, Python, PostgreSQL, and the Gemini API.';
    }

    if (q.includes('contact') || q.includes('email') || q.includes('hire') || q.includes('reach') || q.includes('social')) {
      return 'You can email me at bhavyapandey446@gmail.com, check github.com/PseudoBhavya, or message me on linkedin.com/in/bhavyapandey.';
    }

    if (q.includes('about') || q.includes('who') || q.includes('bhavya') || q.includes('education') || q.includes('college')) {
      return 'I am Bhavya Pandey, a final-year BCA student at Christ University in Pune Lavasa. I build web apps and AI tools.';
    }

    if (q.includes('hi') || q.includes('hello') || q.includes('hey')) {
      return 'Hey there. What would you like to know about my work?';
    }

    return 'You can ask about my projects, the stack I use, my college background, or my email.';
  };

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: trimmed,
      timestamp: 'Now',
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const botReply = getBotResponse(trimmed);
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: botReply,
        timestamp: 'Now',
      };
      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 600);
  };

  return (
    <div className="relative w-full h-full min-h-screen overflow-hidden select-none bg-[#0a0a0a] font-sans">
      {/* Mouse-Scrub Controlled Character Video Aligned to the Right */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 flex items-center justify-end">
        <video
          ref={videoRef}
          src="/videos/blue-character.mp4"
          muted
          playsInline
          preload="auto"
          onSeeked={handleSeeked}
          onLoadedMetadata={handleLoadedMetadata}
          className="w-full h-full object-cover pointer-events-none select-none opacity-85"
          style={{
            transform: 'translateX(24vw)',
            maskImage: 'linear-gradient(to right, transparent 0%, black 22%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 22%)',
          }}
        />
      </div>

      {/* Left side: Plain Editorial Q&A directly on background (no bordered card boxes or blue dots) */}
      <div className="relative z-10 w-full h-full flex items-center justify-start pointer-events-auto p-6 sm:p-10 md:p-14 lg:p-16">
        <div className="w-full max-w-[420px] sm:max-w-[440px] h-[520px] max-h-[78vh] flex flex-col">
          {/* Header */}
          <div className="pb-4 border-b border-zinc-800">
            <h2
              className="text-xl font-bold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display-typing), sans-serif' }}
            >
              Ask me anything
            </h2>
          </div>

          {/* Messages Feed separated by whitespace and thin divider lines */}
          <div className="flex-1 py-4 overflow-y-auto space-y-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] text-[14px] leading-relaxed ${
                    msg.sender === 'user'
                      ? 'text-[#f2a33a] font-medium text-right'
                      : 'text-zinc-200 border-l border-zinc-800 pl-3.5'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="border-l border-zinc-800 pl-3.5 text-xs font-mono text-zinc-500">
                Typing...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSendMessage}
            className="pt-3 border-t border-zinc-800 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 bg-transparent py-2 text-[14px] text-white placeholder:text-zinc-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className={`p-2 transition-colors duration-150 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${
                input.trim() ? 'text-[#f2a33a] hover:text-white' : 'text-zinc-500'
              }`}
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
