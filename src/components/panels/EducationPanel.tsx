'use client';

import React from 'react';
import {
  GraduationCap,
  FileCheck2,
  X,
  Award,
} from 'lucide-react';

interface EducationPanelProps {
  onClose: () => void;
}

export const EducationPanel: React.FC<EducationPanelProps> = ({ onClose }) => {
  return (
    <div className="flex flex-col h-full text-white bg-[#09090B] p-6 sm:p-7 select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#1F222A] mb-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#F2A33A] uppercase tracking-wider mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F2A33A] animate-pulse" />
            <span>CREDENTIALS & EDUCATION</span>
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-white">
            Education & Certifications
          </h3>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-lg bg-[#0E1015] border border-[#1F222A] hover:border-[#27272A] text-zinc-400 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-sm active:scale-95"
          aria-label="Close"
          title="Close (Esc)"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Content */}
      <div className="space-y-3.5 overflow-y-auto pr-1 flex-1">
        {/* Degree Bay */}
        <div className="p-4 sm:p-5 rounded-xl bg-[#0E1015] border border-[#1F222A]">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#14161E] border border-[#272A36] text-[#F2A33A] flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-base font-bold text-white">Bachelor of Computer Applications (BCA)</h4>
              <p className="font-mono text-xs text-[#A1A1AA]">3rd Year (Final Year)</p>
            </div>
          </div>
          <p className="text-xs font-mono text-[#F2A33A] mb-2.5">
            CHRIST (Deemed to be University), Pune Lavasa Campus
          </p>
          <p className="text-xs text-[#A1A1AA] leading-relaxed mb-3">
            Comprehensive foundation covering Data Structures, Algorithms, Relational Database Management Systems (RDBMS), Operating Systems, Software Engineering, and AI Integration.
          </p>

          <div className="pt-2.5 border-t border-[#1F222A]">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA] block mb-1.5">
              SPECIALIZED HIGHER-LEVEL COURSEWORK:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {['Advanced Java Programming', 'Computer Networks & Security', 'Design & Analysis of Algorithms', 'Cloud & Virtualization'].map((course) => (
                <span
                  key={course}
                  className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#14161E] border border-[#272A36] text-zinc-300"
                >
                  {course}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Certifications Bay */}
        <div className="p-4 rounded-xl bg-[#0E1015] border border-[#1F222A]">
          <div className="flex items-center gap-2 text-white font-bold text-sm mb-3 pb-2 border-b border-[#1F222A]">
            <Award className="w-4 h-4 text-[#F2A33A]" />
            <span>Industry Credentials & Verifications</span>
          </div>

          <div className="space-y-2.5">
            {[
              {
                title: 'Full Stack Web Development & Modern React',
                issuer: 'Coursera / Meta Specialization',
                year: '2024',
              },
              {
                title: 'Data Structures & Algorithms in Java',
                issuer: 'NPTEL / IIT Kharagpur',
                year: '2024',
              },
              {
                title: 'Applied Generative AI & Prompt Engineering',
                issuer: 'DeepLearning.AI',
                year: '2023',
              },
            ].map((cert) => (
              <div
                key={cert.title}
                className="flex items-center justify-between p-2.5 rounded-lg bg-[#14161E] border border-[#272A36]"
              >
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <div>
                    <h5 className="text-xs font-semibold text-white">{cert.title}</h5>
                    <p className="font-mono text-[10px] text-[#A1A1AA]">{cert.issuer}</p>
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[#F2A33A] bg-[#0E1015] px-2 py-0.5 rounded border border-[#1F222A]">
                  {cert.year}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="pt-3.5 border-t border-[#1F222A] mt-2 flex items-center justify-between text-xs font-mono text-[#A1A1AA]">
        <span>VERIFIED CREDENTIALS</span>
        <span className="text-emerald-400">ACTIVE • 2026</span>
      </div>
    </div>
  );
};
