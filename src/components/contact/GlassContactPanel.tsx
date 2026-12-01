'use client';

import React, { useState } from 'react';
import {
  Copy,
  Check,
  ExternalLink,
  Send,
  X,
  Mail,
  MessageSquare,
} from 'lucide-react';
import {
  FaGithub,
  FaLinkedin,
  FaInstagram,
  FaWhatsapp,
  FaXTwitter,
} from 'react-icons/fa6';

interface GlassContactPanelProps {
  onClose: () => void;
}

export const GlassContactPanel: React.FC<GlassContactPanelProps> = ({ onClose }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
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
    const emailRecipient = 'bhavyapandey446@gmail.com';
    window.location.href = `mailto:${emailRecipient}?subject=Message%20from%20${encodeURIComponent(
      formData.name || 'Portfolio Visitor'
    )}&body=${encodeURIComponent(formData.message)}%0A%0AFrom:%20${encodeURIComponent(
      formData.email
    )}`;
    setMessageSent(true);
    setTimeout(() => setMessageSent(false), 3000);
  };

  return (
    <div className="relative w-full max-w-[450px] max-h-[85vh] flex flex-col rounded-xl border border-zinc-800 bg-black/95 shadow-[0_0_50px_rgba(0,0,0,0.85)] text-zinc-200 select-none overflow-hidden animate-in fade-in zoom-in-95 duration-200 pointer-events-auto">
      {/* 1. Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-950/80">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <h3 className="font-sans text-xs font-semibold text-white tracking-tight uppercase">
            Contact & Inquiries
          </h3>
          <span className="text-zinc-600 font-mono text-xs">/</span>
          <span className="font-mono text-[10px] text-zinc-400">Connect</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-mono text-zinc-400 bg-zinc-900 border border-zinc-800">
            AVAILABLE
          </span>
          <button
            onClick={onClose}
            className="w-6 h-6 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-400 hover:text-white flex items-center justify-center transition-all cursor-pointer active:scale-95"
            aria-label="Close"
            title="Close (Esc)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Content Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {/* Primary Email Hero Card */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 hover:border-zinc-600 hover:bg-zinc-900/40 transition-all duration-150">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-500 font-semibold flex items-center gap-1.5">
              <Mail className="w-3 h-3 text-zinc-400" />
              Primary Inbox
            </span>
            <button
              onClick={() => handleCopy('email', 'bhavyapandey446@gmail.com')}
              className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 font-mono text-[9px] text-zinc-300 hover:text-white flex items-center gap-1 transition-all cursor-pointer active:scale-95"
              title="Copy email address"
            >
              {copiedId === 'email' ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400">COPIED</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 text-zinc-400" />
                  <span>COPY</span>
                </>
              )}
            </button>
          </div>
          <div className="font-sans text-xs font-semibold text-white select-all">
            bhavyapandey446@gmail.com
          </div>
          <p className="font-mono text-[10px] text-zinc-500 mt-1">
            Direct personal inbox • Responses within 24 hours
          </p>
        </div>

        {/* Social Channels Grid */}
        <div>
          <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-500 font-semibold block mb-2">
            Direct Channels
          </span>
          <div className="grid grid-cols-2 gap-2">
            {/* WhatsApp */}
            <a
              href="https://wa.me/918319549581"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-zinc-800/80 bg-zinc-950/50 p-2.5 hover:border-zinc-600 hover:bg-zinc-900/40 transition-all flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <FaWhatsapp className="w-3.5 h-3.5 text-zinc-400 group-hover:text-emerald-400 transition-colors" />
                <span className="text-xs font-medium text-zinc-300 group-hover:text-white">
                  WhatsApp
                </span>
              </div>
              <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
            </a>

            {/* LinkedIn */}
            <a
              href="https://linkedin.com/in/bhavyapandey"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-zinc-800/80 bg-zinc-950/50 p-2.5 hover:border-zinc-600 hover:bg-zinc-900/40 transition-all flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <FaLinkedin className="w-3.5 h-3.5 text-zinc-400 group-hover:text-sky-400 transition-colors" />
                <span className="text-xs font-medium text-zinc-300 group-hover:text-white">
                  LinkedIn
                </span>
              </div>
              <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
            </a>

            {/* GitHub */}
            <a
              href="https://github.com/PseudoBhavya"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-zinc-800/80 bg-zinc-950/50 p-2.5 hover:border-zinc-600 hover:bg-zinc-900/40 transition-all flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <FaGithub className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white transition-colors" />
                <span className="text-xs font-medium text-zinc-300 group-hover:text-white">
                  GitHub
                </span>
              </div>
              <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
            </a>

            {/* Twitter / X */}
            <a
              href="https://x.com/pseudobhavya"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-zinc-800/80 bg-zinc-950/50 p-2.5 hover:border-zinc-600 hover:bg-zinc-900/40 transition-all flex items-center justify-between group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <FaXTwitter className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white transition-colors" />
                <span className="text-xs font-medium text-zinc-300 group-hover:text-white">
                  Twitter / X
                </span>
              </div>
              <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
            </a>
          </div>
        </div>

        {/* Quick Message Form */}
        <div className="pt-1">
          <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-500 font-semibold block mb-2">
            Send Quick Note
          </span>
          <form onSubmit={handleSendMessage} className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Your Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 font-sans transition-colors"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 font-sans transition-colors"
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder="What would you like to discuss?"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 font-sans transition-colors resize-none"
            />
            <button
              type="submit"
              className="w-full bg-white hover:bg-zinc-200 text-black font-sans text-xs font-semibold py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98]"
            >
              <Send className="w-3 h-3" />
              <span>{messageSent ? 'Opening Mail Client...' : 'Send Message'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* 3. Footer */}
      <div className="px-4 py-2 border-t border-zinc-800 bg-zinc-950/80 flex items-center justify-between font-mono text-[10px] text-zinc-500">
        <span>Pune, Maharashtra (IST)</span>
        <span className="text-zinc-400">Response &lt; 24h</span>
      </div>
    </div>
  );
};

export default GlassContactPanel;
