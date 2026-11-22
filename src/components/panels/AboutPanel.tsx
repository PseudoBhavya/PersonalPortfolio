'use client';

import React, { useState, useEffect } from 'react';
import {
  Download,
  FileText,
  Mail,
  Code2,
  Cpu,
  ShieldCheck,
  MapPin,
  GraduationCap
} from 'lucide-react';
import { GithubIcon } from '../icons/GithubIcon';
import { LinkedinIcon } from '../icons/LinkedinIcon';
import { InstagramIcon } from '../icons/InstagramIcon';
import Lanyard from '../Lanyard';

interface AboutPanelProps {
  onClose?: () => void;
}

export const AboutPanel: React.FC<AboutPanelProps> = () => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <div className="relative w-full h-full min-h-screen bg-[#090a0d] text-zinc-100 overflow-x-hidden overflow-y-auto select-none">
      {/* ============================================================== */}
      {/* 3D LANYARD CANVAS: FULL-SCREEN (DRAGGABLE ANYWHERE ACROSS UI)   */}
      {/* ============================================================== */}
      <div className="absolute inset-0 w-full h-full z-10 pointer-events-auto">
        <Lanyard
          frontImage="/card-front.png"
          backImage="/card-back.png"
          strapImage="/band.png"
          imageFit="cover"
          cardColor="#ffffff"
          orientation="portrait"
          finish="glossy"
          cornerRadius={0.3}
          size={isMobile ? 0.6 : 0.62}
          anchor={isMobile ? 'center' : 'left'}
          strapLength={isMobile ? 0.38 : 0.46}
          strapColor="#111111"
          strapWidth={0.65}
          metal="silver"
          gravity={1}
          damping={0.5}
          elasticity={0.5}
          breeze={0.2}
          interactive={true}
          intro={false}
        />
      </div>

      {/* ============================================================== */}
      {/* CONTENT LAYER: CLEAR OF TOP ESC BUTTON (pt-24), BALANCED GRID   */}
      {/* ============================================================== */}
      <div className="relative z-20 w-full min-h-screen max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-10 flex items-center justify-between pointer-events-none">
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-14 items-center">
          {/* Left Column Spacer: Allows Lanyard to hang and swing freely */}
          <div className="h-[360px] md:h-full pointer-events-none" />

          {/* Right Column: Soft Tone Themed Card */}
          <div className="pointer-events-auto w-full max-w-md lg:max-w-lg mx-auto md:ml-auto bg-[#131418] border border-[#23242c] rounded-2xl p-6 sm:p-7 shadow-2xl space-y-4">
            {/* Header */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100">
                  Bhavya Pandey
                </h2>
                <span className="text-xs font-medium text-emerald-400 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  Available
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-amber-400">
                Full Stack Developer • React.js, Next.js & AI Systems
              </p>
              <div className="flex flex-wrap items-center gap-x-2.5 text-xs text-zinc-400 pt-0.5">
                <span className="flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-zinc-500" />
                  BCA 3rd Year (2023–2026)
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                  Pune, Maharashtra
                </span>
              </div>
            </div>

            {/* Narrative Bio */}
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed bg-[#171920] p-3.5 rounded-xl border border-[#22242e]">
              I build and ship full-stack web applications with complete end-to-end ownership. My focus centers on responsive React and Next.js interfaces, scalable REST API engines, and Gemini AI multi-agent workflows. Outside web stacks, I actively research computer vision operations and core security principles.
            </p>

            {/* Clean Feature Highlights */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-[#171920] border border-[#22242e] flex flex-col items-center gap-1">
                <Code2 className="w-4 h-4 text-amber-400" />
                <span className="text-[11px] font-medium text-zinc-200">Full Stack</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#171920] border border-[#22242e] flex flex-col items-center gap-1">
                <Cpu className="w-4 h-4 text-amber-400" />
                <span className="text-[11px] font-medium text-zinc-200">AI Systems</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#171920] border border-[#22242e] flex flex-col items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span className="text-[11px] font-medium text-zinc-200">Security</span>
              </div>
            </div>

            {/* Resume Options: Updated & Summarized */}
            <div className="space-y-2 pt-2 border-t border-[#1e2029]">
              <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider block">
                Resume
              </span>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Option 1: Updated Resume */}
                <a
                  href="/Bhavya_Pandey_Resume_Detailed.pdf"
                  download="Bhavya_Pandey_Resume_Updated.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between p-3 rounded-xl bg-[#171920] hover:bg-[#1f222c] border border-[#22242e] hover:border-amber-400/50 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-zinc-100 group-hover:text-amber-400 transition-colors">
                        Updated
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">2-Page</span>
                    </div>
                    <p className="text-[10px] text-zinc-400 leading-tight">
                      Full technical dossier with capstones & CV coursework.
                    </p>
                  </div>
                  <div className="mt-2 pt-1.5 border-t border-[#22242e] flex items-center justify-between text-xs font-medium text-zinc-300 group-hover:text-white">
                    <span>Download</span>
                    <Download className="w-3.5 h-3.5 text-amber-400 transition-transform duration-200 group-hover:translate-y-0.5" />
                  </div>
                </a>

                {/* Option 2: Summarized Resume */}
                <a
                  href="/Bhavya_Pandey_Resume.pdf"
                  download="Bhavya_Pandey_Resume_Summarized.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between p-3 rounded-xl bg-[#171920] hover:bg-[#1f222c] border border-[#22242e] hover:border-amber-400/50 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-zinc-100 group-hover:text-amber-400 transition-colors">
                        Summarized
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">1-Page</span>
                    </div>
                    <p className="text-[10px] text-zinc-400 leading-tight">
                      Recruiter format with core stack & production SaaS highlights.
                    </p>
                  </div>
                  <div className="mt-2 pt-1.5 border-t border-[#22242e] flex items-center justify-between text-xs font-medium text-zinc-300 group-hover:text-white">
                    <span>Download</span>
                    <FileText className="w-3.5 h-3.5 text-amber-400 transition-transform duration-200 group-hover:translate-y-0.5" />
                  </div>
                </a>
              </div>
            </div>

            {/* Social Icons Row (GitHub, Email, LinkedIn, Instagram) */}
            <div className="pt-2 border-t border-[#1e2029] flex items-center gap-2.5">
              <a
                href="https://github.com/PseudoBhavya"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub Profile"
                className="w-9 h-9 rounded-xl bg-[#171920] hover:bg-[#222530] border border-[#22242e] hover:border-zinc-500 text-zinc-400 hover:text-white flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 shadow-sm"
              >
                <GithubIcon className="w-4 h-4" />
              </a>

              <a
                href="mailto:bhavyapandey446@gmail.com"
                aria-label="Send Email"
                className="w-9 h-9 rounded-xl bg-[#171920] hover:bg-[#222530] border border-[#22242e] hover:border-zinc-500 text-zinc-400 hover:text-white flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 shadow-sm"
              >
                <Mail className="w-4 h-4" />
              </a>

              <a
                href="https://linkedin.com/in/bhavyapandey"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn Profile"
                className="w-9 h-9 rounded-xl bg-[#171920] hover:bg-[#222530] border border-[#22242e] hover:border-zinc-500 text-zinc-400 hover:text-white flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 shadow-sm"
              >
                <LinkedinIcon className="w-4 h-4" />
              </a>

              <a
                href="https://instagram.com/bhavya.pandey"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Profile"
                className="w-9 h-9 rounded-xl bg-[#171920] hover:bg-[#222530] border border-[#22242e] hover:border-zinc-500 text-zinc-400 hover:text-white flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 shadow-sm"
              >
                <InstagramIcon className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
