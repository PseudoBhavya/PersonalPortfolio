'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Phone,
  Copy,
  Check,
  ExternalLink,
  Send,
  X,
  Sparkles,
  ArrowUpRight,
  Globe,
  MessageSquare,
  MessageCircle,
} from 'lucide-react';
import {
  FaGithub,
  FaLinkedin,
  FaInstagram,
  FaWhatsapp,
  FaXTwitter,
} from 'react-icons/fa6';
import { MdEmail, MdPhone } from 'react-icons/md';

interface CreonContactCardProps {
  onClose: () => void;
}

interface SocialChannel {
  id: string;
  name: string;
  type: 'copy' | 'link';
  value: string;
  displayValue: string;
  badge: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
}

const CHANNELS: SocialChannel[] = [
  {
    id: 'email',
    name: 'Email Address',
    type: 'copy',
    value: 'bhavyapandey446@gmail.com',
    displayValue: 'bhavyapandey446@gmail.com',
    badge: 'PRIMARY INBOX',
    icon: MdEmail,
  },
  {
    id: 'phone',
    name: 'Direct Phone',
    type: 'copy',
    value: '+91 8319549581',
    displayValue: '+91 8319549581',
    badge: 'VOICE / CALL',
    icon: MdPhone,
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    type: 'link',
    value: 'https://wa.me/918319549581',
    displayValue: '+91 8319549581',
    badge: 'INSTANT CHAT',
    icon: FaWhatsapp,
  },
  {
    id: 'github',
    name: 'GitHub',
    type: 'link',
    value: 'https://github.com/PseudoBhavya',
    displayValue: '@PseudoBhavya',
    badge: 'SOURCE CODE',
    icon: FaGithub,
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    type: 'link',
    value: 'https://linkedin.com/in/bhavyapandey',
    displayValue: 'Bhavya Pandey',
    badge: 'NETWORK',
    icon: FaLinkedin,
  },
  {
    id: 'portfolio',
    name: 'Live Portfolio',
    type: 'link',
    value: 'https://portfolio-2026-brown-two.vercel.app',
    displayValue: 'V3 Production',
    badge: 'DEPLOYMENT',
    icon: Globe,
  },
  {
    id: 'instagram',
    name: 'Instagram',
    type: 'link',
    value: 'https://instagram.com/bhavyapandey',
    displayValue: '@bhavyapandey',
    badge: 'VISUAL / SOCIAL',
    icon: FaInstagram,
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    type: 'link',
    value: 'https://x.com/PseudoBhavya',
    displayValue: '@PseudoBhavya',
    badge: 'DISPATCHES',
    icon: FaXTwitter,
  },
];

export const CreonContactCard: React.FC<CreonContactCardProps> = ({ onClose }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'message'>('all');
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [messageSent, setMessageSent] = useState(false);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.message) return;
    const recipient = 'bhavyapandey446@gmail.com';
    window.location.href = `mailto:${recipient}?subject=Message%20from%20${encodeURIComponent(
      formData.name || 'Portfolio Visitor'
    )}&body=${encodeURIComponent(formData.message)}%0A%0AFrom:%20${encodeURIComponent(
      formData.email
    )}`;
    setMessageSent(true);
    setTimeout(() => setMessageSent(false), 3500);
  };

  return (
    <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl overflow-hidden bg-gradient-to-br from-[#0c1f36] via-[#081628] to-[#040c17] border border-[#1b395a] shadow-[0_30px_100px_rgba(0,0,0,0.9)] text-white select-none">
      {/* Background Ambient Glow Accents (Deep Ocean Blue & Electric Mint) */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#0e3b68]/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-32 w-96 h-96 bg-[#4efa96]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 left-1/4 w-80 h-80 bg-[#164e63]/30 rounded-full blur-3xl pointer-events-none" />

      {/* ============================================================== */}
      {/* 1. TOP NAVIGATION / HEADER                                      */}
      {/* ============================================================== */}
      <div className="relative z-10 flex items-center justify-between px-6 sm:px-8 py-5 border-b border-[#183452]/80 backdrop-blur-md">
        <div className="flex items-center gap-6">
          {/* Brand Wordmark (Inspired by CREON header) */}
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm tracking-widest text-[#4efa96] font-bold">
              / 01
            </span>
            <span className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase">
              BHAVYA
            </span>
          </div>

          {/* Navigation Pill Badges */}
          <div className="hidden md:flex items-center gap-2">
            <span className="text-xs font-mono tracking-wider text-[#8fa8c2] uppercase">
              COMMUNICATIONS & INQUIRIES
            </span>
          </div>
        </div>

        {/* Right Header Controls */}
        <div className="flex items-center gap-3">
          {/* Active Status Pill */}
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#4efa96]/10 border border-[#4efa96]/30 text-[#4efa96] font-mono text-[11px] font-bold uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4efa96] animate-pulse" />
            <span>OPEN FOR FULL-TIME & COLLABS</span>
          </div>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#0d233c] border border-[#20436b] hover:border-[#4efa96] text-[#8fa8c2] hover:text-white flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-sm"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. MAIN BODY (SPLIT HERO & SOCIAL CHANNELS / FORM)            */}
      {/* ============================================================== */}
      <div className="relative z-10 flex-1 overflow-y-auto p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* ============================================================ */}
        {/* LEFT COLUMN: HERO HEADLINE, STATS & DIRECT CALL TO ACTION    */}
        {/* ============================================================ */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#112d4d] border border-[#234d7a] text-[#8fa8c2] text-xs font-mono font-medium mb-4">
              <Sparkles className="w-3.5 h-3.5 text-[#4efa96]" />
              <span>DIRECT CHANNELS</span>
            </div>

            {/* Massive Bold Headline matching Creon Reference Style */}
            <h2 className="text-4xl sm:text-5xl xl:text-6xl font-black uppercase tracking-tight text-white leading-[1.05] mb-5">
              CREATE <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#d9e6f2] to-[#8fa8c2]">
                & CONNECT
              </span>
            </h2>

            <p className="text-sm text-[#8fa8c2] leading-relaxed max-w-sm mb-6 font-sans">
              Have an exciting opportunity, engineering challenge, or multi-agent AI architecture to build? Send a note directly to my personal channels.
            </p>

            {/* Luminous Mint Green Action Button (matching reference 'START NOW' button) */}
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#message-composer"
                onClick={() => setActiveTab('message')}
                className="px-6 py-3 rounded-full bg-[#4efa96] hover:bg-[#5aff9f] text-[#051811] font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all shadow-[0_0_25px_rgba(78,250,150,0.45)] active:scale-95 cursor-pointer"
              >
                <span>START CONVERSATION</span>
                <ArrowUpRight className="w-4 h-4 stroke-[3]" />
              </a>

              <button
                onClick={() => handleCopy('quick-email', 'bhavyapandey446@gmail.com')}
                className="px-4 py-3 rounded-full bg-[#0d233c] hover:bg-[#133154] border border-[#20436b] text-[#8fa8c2] hover:text-white font-mono text-xs font-bold transition-all cursor-pointer active:scale-95"
              >
                {copiedId === 'quick-email' ? '✓ COPIED EMAIL' : 'COPY EMAIL'}
              </button>
            </div>
          </div>

          {/* Quantitative Metric Badges (matching reference '150+ Unique products') */}
          <div className="pt-6 border-t border-[#183452]/80 grid grid-cols-3 gap-3">
            <div>
              <div className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                &lt;24H
              </div>
              <div className="text-[11px] font-mono text-[#8fa8c2] uppercase">
                Response Time
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-[#4efa96] tracking-tight">
                100%
              </div>
              <div className="text-[11px] font-mono text-[#8fa8c2] uppercase">
                Inbox Delivery
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                8+
              </div>
              <div className="text-[11px] font-mono text-[#8fa8c2] uppercase">
                Live Channels
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* RIGHT COLUMN: SOCIALS GRID & SEND DIRECT MESSAGE COMPOSER    */}
        {/* ============================================================ */}
        <div className="lg:col-span-7 flex flex-col space-y-6">
          {/* Subheader / Mode Switcher */}
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold tracking-wider text-[#8fa8c2] uppercase">
              ACTIVE PROTOCOLS & SOCIALS
            </span>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0b1d33] border border-[#1b3c61]">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-[#4efa96] text-[#051811] shadow-[0_0_12px_rgba(78,250,150,0.3)]'
                    : 'text-[#8fa8c2] hover:text-white'
                }`}
              >
                All Socials
              </button>
              <button
                onClick={() => setActiveTab('message')}
                className={`px-3 py-1 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'message'
                    ? 'bg-[#4efa96] text-[#051811] shadow-[0_0_12px_rgba(78,250,150,0.3)]'
                    : 'text-[#8fa8c2] hover:text-white'
                }`}
              >
                Direct Message
              </button>
            </div>
          </div>

          {/* Social Channels 2x4 Grid */}
          {activeTab === 'all' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {CHANNELS.map((item) => {
                const IconComponent = item.icon;
                const isCopied = copiedId === item.id;

                return (
                  <div
                    key={item.id}
                    className="group relative p-3.5 rounded-2xl bg-[#091b30] hover:bg-[#0d2542] border border-[#1b3d63] hover:border-[#4efa96]/60 transition-all duration-300 flex flex-col justify-between shadow-md"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#0f2d4e] border border-[#234d78] text-[#4efa96] flex items-center justify-center group-hover:scale-105 transition-transform">
                          <IconComponent size={16} />
                        </div>
                        <div>
                          <span className="font-sans text-xs font-bold text-white block">
                            {item.name}
                          </span>
                          <span className="text-[10px] text-[#8fa8c2] font-mono">
                            {item.badge}
                          </span>
                        </div>
                      </div>

                      {item.type === 'copy' ? (
                        <button
                          onClick={() => handleCopy(item.id, item.value)}
                          className="p-1.5 rounded-lg bg-[#0e2744] hover:bg-[#16385e] text-[#8fa8c2] hover:text-white transition-colors cursor-pointer"
                          title={`Copy ${item.name}`}
                          aria-label={`Copy ${item.name}`}
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-[#4efa96] stroke-[3]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      ) : (
                        <a
                          href={item.value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-[#0e2744] hover:bg-[#16385e] text-[#8fa8c2] hover:text-white transition-colors"
                          title={`Open ${item.name}`}
                          aria-label={`Open ${item.name}`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {item.type === 'copy' ? (
                      <button
                        onClick={() => handleCopy(item.id, item.value)}
                        className="text-left font-mono text-xs text-[#8fa8c2] group-hover:text-[#4efa96] truncate transition-colors cursor-pointer"
                      >
                        {isCopied ? '✓ Copied to clipboard' : item.displayValue}
                      </button>
                    ) : (
                      <a
                        href={item.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs text-[#8fa8c2] group-hover:text-[#4efa96] truncate transition-colors"
                      >
                        {item.displayValue}
                      </a>
                    )}
                  </div>
                );
              })}
            </motion.div>
          )}

          {/* ============================================================ */}
          {/* SENDING MESSAGE BOX (Direct Message Form)                    */}
          {/* ============================================================ */}
          <div
            id="message-composer"
            className="p-5 sm:p-6 rounded-2xl bg-[#091b30] border border-[#1b3d63] shadow-lg flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#0e2c4c] border border-[#204975] text-[#4efa96] flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                    SEND A DIRECT MESSAGE
                  </h4>
                  <span className="text-[10px] text-[#8fa8c2] font-mono">
                    Instant mailto dispatch to Bhavya
                  </span>
                </div>
              </div>

              <span className="text-[10px] font-mono font-bold text-[#4efa96] bg-[#4efa96]/10 px-2.5 py-0.5 rounded-full border border-[#4efa96]/20">
                ACTIVE
              </span>
            </div>

            <form onSubmit={handleSendMessage} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Your Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#0c223a] border border-[#1e436b] rounded-xl text-white placeholder-[#5a7d9e] focus:outline-none focus:border-[#4efa96] transition-colors"
                />
                <input
                  type="email"
                  required
                  placeholder="Your Email *"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#0c223a] border border-[#1e436b] rounded-xl text-white placeholder-[#5a7d9e] focus:outline-none focus:border-[#4efa96] transition-colors"
                />
              </div>

              <textarea
                required
                rows={3}
                placeholder="Your Message *"
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#0c223a] border border-[#1e436b] rounded-xl text-white placeholder-[#5a7d9e] focus:outline-none focus:border-[#4efa96] transition-colors resize-none"
              />

              <button
                type="submit"
                className="w-full py-3 px-5 rounded-xl bg-[#4efa96] hover:bg-[#5aff9f] text-[#051811] font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(78,250,150,0.35)] active:scale-95 cursor-pointer"
              >
                <Send className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {messageSent ? 'Mail Client Opened!' : 'SEND DIRECT MESSAGE'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. FOOTER (Status and Response Guarantee)                     */}
      {/* ============================================================== */}
      <div className="relative z-10 px-6 sm:px-8 py-3.5 border-t border-[#183452]/80 bg-[#071424]/60 flex items-center justify-between text-xs font-mono text-[#8fa8c2]">
        <div className="flex items-center gap-2">
          <span>RESPONSE PROTOCOL</span>
          <span>•</span>
          <span className="hidden sm:inline">BHAVYA PANDEY DIRECT INBOX</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4efa96]" />
          <span className="text-[#4efa96] font-bold">WITHIN 24 HOURS</span>
        </div>
      </div>
    </div>
  );
};
