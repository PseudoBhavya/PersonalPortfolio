'use client';

import React, { useState } from 'react';
import {
  Mail,
  Phone,
  Copy,
  Check,
  ExternalLink,
  Send,
  X,
  Globe,
} from 'lucide-react';
import { GithubIcon } from '../icons/GithubIcon';

interface ContactPanelProps {
  onClose: () => void;
}

export const ContactPanel: React.FC<ContactPanelProps> = ({ onClose }) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [messageSent, setMessageSent] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });

  const email = 'bhavyapandey446@gmail.com';
  const phone = '+91 8319549581';
  const github = 'https://github.com/PseudoBhavya';
  const portfolio = 'https://portfolio-2026-brown-two.vercel.app';

  const copyToClipboard = (text: string, type: 'email' | 'phone') => {
    navigator.clipboard.writeText(text);
    if (type === 'email') {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } else {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.message) return;
    window.location.href = `mailto:${email}?subject=Message%20from%20${encodeURIComponent(
      formData.name || 'Portfolio Visitor'
    )}&body=${encodeURIComponent(formData.message)}%0A%0AFrom:%20${encodeURIComponent(
      formData.email
    )}`;
    setMessageSent(true);
    setTimeout(() => setMessageSent(false), 3000);
  };

  return (
    <div className="flex flex-col h-full text-white bg-[#09090B] p-6 sm:p-7 select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#1F222A] mb-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#F2A33A] uppercase tracking-wider mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F2A33A] animate-pulse" />
            <span>COMMUNICATION & INQUIRIES</span>
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-white">
            Socials & Contact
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
      <div className="space-y-4 overflow-y-auto pr-1 flex-1">
        {/* Contact Links Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Email Box */}
          <div className="p-3.5 rounded-xl bg-[#0E1015] border border-[#1F222A] flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#14161E] border border-[#272A36] text-[#F2A33A] flex items-center justify-center">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <span className="font-mono text-xs text-white font-semibold">EMAIL</span>
              </div>
              <button
                onClick={() => copyToClipboard(email, 'email')}
                className="p-1.5 rounded-md hover:bg-[#14161E] text-zinc-400 hover:text-white transition-colors cursor-pointer"
                title="Copy Email"
              >
                {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <a
              href={`mailto:${email}`}
              className="text-xs text-[#A1A1AA] hover:text-[#F2A33A] truncate font-mono transition-colors"
            >
              {email}
            </a>
          </div>

          {/* Phone Box */}
          <div className="p-3.5 rounded-xl bg-[#0E1015] border border-[#1F222A] flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#14161E] border border-[#272A36] text-[#F2A33A] flex items-center justify-center">
                  <Phone className="w-3.5 h-3.5" />
                </div>
                <span className="font-mono text-xs text-white font-semibold">PHONE</span>
              </div>
              <button
                onClick={() => copyToClipboard(phone, 'phone')}
                className="p-1.5 rounded-md hover:bg-[#14161E] text-zinc-400 hover:text-white transition-colors cursor-pointer"
                title="Copy Phone"
              >
                {copiedPhone ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <a
              href={`tel:${phone.replace(/\s+/g, '')}`}
              className="text-xs text-[#A1A1AA] hover:text-[#F2A33A] font-mono transition-colors"
            >
              {phone}
            </a>
          </div>

          {/* GitHub Box */}
          <div className="p-3.5 rounded-xl bg-[#0E1015] border border-[#1F222A] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#14161E] border border-[#272A36] text-white flex items-center justify-center">
                <GithubIcon className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="font-mono text-xs text-white font-semibold block">GITHUB</span>
                <span className="text-[11px] text-[#A1A1AA] font-mono">@PseudoBhavya</span>
              </div>
            </div>
            <a
              href={github}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-md hover:bg-[#14161E] text-zinc-400 hover:text-white transition-colors"
              title="Open GitHub"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Live Portfolio Link Box */}
          <div className="p-3.5 rounded-xl bg-[#0E1015] border border-[#1F222A] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#14161E] border border-[#272A36] text-[#F2A33A] flex items-center justify-center">
                <Globe className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="font-mono text-xs text-white font-semibold block">PORTFOLIO</span>
                <span className="text-[11px] text-[#A1A1AA] font-mono">V3 Production</span>
              </div>
            </div>
            <a
              href={portfolio}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-md hover:bg-[#14161E] text-zinc-400 hover:text-white transition-colors"
              title="Open Portfolio Link"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Message Bay */}
        <div className="p-4 sm:p-5 rounded-xl bg-[#0E1015] border border-[#1F222A]">
          <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider mb-3">
            SEND A DIRECT MESSAGE
          </h4>
          <form onSubmit={handleSendMessage} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Your Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono bg-[#14161E] border border-[#272A36] rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-[#F2A33A] transition-colors"
              />
              <input
                type="email"
                required
                placeholder="Your Email *"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono bg-[#14161E] border border-[#272A36] rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-[#F2A33A] transition-colors"
              />
            </div>
            <textarea
              required
              rows={3}
              placeholder="Your Message *"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono bg-[#14161E] border border-[#272A36] rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:border-[#F2A33A] transition-colors resize-none"
            />
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-white hover:bg-zinc-200 text-black font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-md"
            >
              <Send className="w-3.5 h-3.5 text-black" />
              <span>{messageSent ? 'Mail Client Opened!' : 'Send Direct Message'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Footer */}
      <div className="pt-3.5 border-t border-[#1F222A] mt-2 flex items-center justify-between text-xs font-mono text-[#A1A1AA]">
        <span>RESPONSE TIME</span>
        <span className="text-emerald-400">WITHIN 24 HOURS</span>
      </div>
    </div>
  );
};
