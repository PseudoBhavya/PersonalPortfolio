'use client';

import React from 'react';
import {
  Flame,
  Users,
  Gamepad2,
  Activity,
  MapPin,
  X,
} from 'lucide-react';

interface JourneyPanelProps {
  onClose: () => void;
}

export const JourneyPanel: React.FC<JourneyPanelProps> = ({ onClose }) => {
  return (
    <div className="flex flex-col h-full text-white bg-[#09090B] p-6 sm:p-7 select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#1F222A] mb-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#F2A33A] uppercase tracking-wider mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F2A33A] animate-pulse" />
            <span>MILESTONES & LEADERSHIP</span>
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-white">
            My Journey & Leadership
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
        {/* Hackathon Achievement Bay */}
        <div className="p-4 sm:p-5 rounded-xl bg-[#0E1015] border border-[#F2A33A]/30">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-[#F2A33A]/10 text-[#F2A33A] flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-white">National Hackathon Finalist — CIT Coimbatore</h4>
          </div>
          <p className="text-xs text-[#A1A1AA] leading-relaxed mb-3">
            Engineered and demonstrated GravitasAI (multi-agent Gemini productivity engine) within a high-stakes 24-hour sprint against competitive engineering teams nationwide.
          </p>
          <div className="flex items-center justify-between pt-2 border-t border-[#1F222A]">
            <span className="font-mono text-[10px] text-[#F2A33A] tracking-wider font-semibold">
              NATIONAL FINALIST
            </span>
            <span className="font-mono text-[10px] text-zinc-400">CIT COIMBATORE</span>
          </div>
        </div>

        {/* Leadership Roles */}
        <div className="space-y-2.5">
          <div className="p-3.5 rounded-xl bg-[#0E1015] border border-[#1F222A] flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#14161E] border border-[#272A36] text-[#F2A33A] flex items-center justify-center shrink-0 mt-0.5">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h5 className="text-xs font-bold text-white">Class Representative (CR)</h5>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Department liaison across 60+ undergraduates; coordinated curriculum sync, lab workflows, and academic-faculty discussions.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0E1015] border border-[#1F222A] flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#14161E] border border-[#272A36] text-[#F2A33A] flex items-center justify-center shrink-0 mt-0.5">
              <Gamepad2 className="w-4 h-4" />
            </div>
            <div>
              <h5 className="text-xs font-bold text-white">Esports Head & Event Organizer</h5>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Directed high-throughput campus gaming tournaments; managed live broadcasting feeds, bracket management systems, and hardware setups.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0E1015] border border-[#1F222A] flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#14161E] border border-[#272A36] text-[#F2A33A] flex items-center justify-center shrink-0 mt-0.5">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h5 className="text-xs font-bold text-white">Inter-College Athletic Participant</h5>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Competed in regional 100m sprint and football events; developing high focus, rapid decision-making, and teamwork under pressure.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Location */}
      <div className="pt-3.5 border-t border-[#1F222A] mt-2 flex items-center justify-between text-xs font-mono text-[#A1A1AA]">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#F2A33A]" />
          <span>BASED IN PUNE, INDIA</span>
        </div>
        <span className="text-emerald-400">OPEN TO RELOCATION / REMOTE</span>
      </div>
    </div>
  );
};
