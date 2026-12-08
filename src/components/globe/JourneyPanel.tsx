'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface JourneyPanelProps {
  onClose: () => void;
}

interface TimelineEntry {
  year: string;
  title: string;
  body: string;
}

const TIMELINE_ENTRIES: TimelineEntry[] = [
  {
    year: '2025',
    title: 'CIT Coimbatore Hackathon',
    body: 'I finished in the top 5 nationally out of 24-hour sprint teams. I built GravitasAI with the Gemini API to sort incoming messages and rank daily work.',
  },
  {
    year: '2024',
    title: 'Class Representative',
    body: 'I represent over 60 undergraduate classmates in the Computer Science department at Christ University, Pune Lavasa. I carry student feedback to faculty and coordinate lab schedules.',
  },
  {
    year: '2024',
    title: 'Esports Lead & Event Director',
    body: 'I organize campus gaming tournaments from start to finish. I run brackets, scheduling, and live match operations.',
  },
  {
    year: '2023',
    title: 'Athletics',
    body: 'I compete in the 100m sprint and play on the college football team alongside my degree.',
  },
];

export const JourneyPanel: React.FC<JourneyPanelProps> = ({ onClose }) => {
  return (
    <div className="relative w-full h-full overflow-y-auto bg-[#0a0a0a] text-[#f4f4f5] px-6 sm:px-10 py-8 sm:py-10 pointer-events-auto">
      <div className="max-w-2xl mx-auto">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors cursor-pointer mb-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2a33a]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <h1
          className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-10 sm:mb-12"
          style={{ fontFamily: 'var(--font-display-typing), sans-serif' }}
        >
          Journey
        </h1>

        <ol className="relative">
          {TIMELINE_ENTRIES.map((entry, idx) => {
            const isLast = idx === TIMELINE_ENTRIES.length - 1;
            return (
              <li
                key={entry.title}
                className="grid grid-cols-[64px_1px_1fr] sm:grid-cols-[88px_1px_1fr] gap-x-6 sm:gap-x-8"
              >
                <span
                  className="text-xl sm:text-2xl font-bold tracking-tight text-[#f2a33a] leading-none pt-0.5 tabular-nums text-right"
                  style={{ fontFamily: 'var(--font-display-typing), sans-serif' }}
                >
                  {entry.year}
                </span>

                <div className="relative flex justify-center">
                  <span
                    aria-hidden="true"
                    className={`w-px bg-zinc-800 block ${isLast ? 'h-full' : 'h-full'}`}
                  />
                </div>

                <div className={isLast ? 'pb-4' : 'pb-9 sm:pb-10'}>
                  <h2
                    className="text-lg sm:text-xl font-bold tracking-tight text-white leading-snug"
                    style={{ fontFamily: 'var(--font-display-typing), sans-serif' }}
                  >
                    {entry.title}
                  </h2>
                  <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-zinc-300 max-w-prose">
                    {entry.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
};

export default JourneyPanel;
