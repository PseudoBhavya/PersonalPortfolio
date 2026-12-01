'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface EducationPanelProps {
  onClose: () => void;
}

export const EducationPanel: React.FC<EducationPanelProps> = ({ onClose }) => {
  return (
    <div className="flex flex-col h-full overflow-y-auto text-[#f4f4f5] bg-[#0a0a0a] px-6 sm:px-10 py-8 sm:py-10 select-none">
      <div className="max-w-2xl mx-auto w-full">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors cursor-pointer mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <h1
          className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-8"
          style={{ fontFamily: 'var(--font-display-typing), sans-serif' }}
        >
          Education
        </h1>

        <div className="pb-8 border-b border-zinc-800">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-lg font-bold text-white">
              Bachelor of Computer Applications
            </h2>
            <span className="font-mono text-sm text-[#f2a33a]">2023 to 2026</span>
          </div>
          <p className="text-sm text-zinc-300 mt-1">
            Christ University, Pune Lavasa
          </p>
          <p className="text-sm text-zinc-400 leading-relaxed mt-3">
            I study Data Structures, Algorithms, Database Management, Operating Systems, and AI software development. Coursework covers Advanced Java, Computer Networks, Algorithm Design, and Cloud Computing.
          </p>
        </div>

        <div className="pt-8">
          <h2 className="text-base font-bold text-white mb-5">Courses</h2>
          <div className="divide-y divide-zinc-800">
            {[
              {
                title: 'Full Stack Web Development and Modern React',
                issuer: 'Coursera and Meta',
                year: '2024',
              },
              {
                title: 'Data Structures and Algorithms in Java',
                issuer: 'NPTEL and IIT Kharagpur',
                year: '2024',
              },
              {
                title: 'Generative AI and Prompt Engineering',
                issuer: 'DeepLearning.AI',
                year: '2023',
              },
            ].map((cert) => (
              <div
                key={cert.title}
                className="py-3.5 flex items-baseline justify-between gap-4"
              >
                <div>
                  <h3 className="text-sm font-medium text-white">{cert.title}</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">{cert.issuer}</p>
                </div>
                <span className="font-mono text-xs text-zinc-400 shrink-0">
                  {cert.year}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
