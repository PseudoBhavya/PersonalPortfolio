'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Copy,
  Check,
  ExternalLink,
  Send,
  X,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { VendingItem } from './vendingConfig';
import { vendingAudio } from './vendingAudio';

interface VendingDeliveredCardProps {
  item: VendingItem | null;
  onClose: () => void;
}

export const VendingDeliveredCard: React.FC<VendingDeliveredCardProps> = ({
  item,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [messageSent, setMessageSent] = useState(false);

  if (!item) return null;

  const IconComponent = item.icon;

  const handleCopy = () => {
    navigator.clipboard.writeText(item.value);
    setCopied(true);
    vendingAudio.playKeypadBeep(1200);
    setTimeout(() => setCopied(false), 2200);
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
    vendingAudio.playCardChime();
    setTimeout(() => {
      setMessageSent(false);
      onClose();
    }, 2500);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
        {/* Backdrop click to dismiss */}
        <div className="absolute inset-0" onClick={onClose} />

        {/* Radiant Neon Purple/Fuchsia Border Shell */}
        <motion.div
          initial={{ opacity: 0, scale: 0.88, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.88, y: 20 }}
          transition={{ type: 'spring', damping: 26, stiffness: 340 }}
          className="relative z-10 w-full max-w-md p-[2.5px] rounded-3xl bg-gradient-to-br from-purple-500 via-fuchsia-500 to-indigo-600 shadow-[0_0_50px_rgba(168,85,247,0.55)] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Inner Card Container */}
          <div className="relative w-full bg-gradient-to-b from-[#1c0f33] via-[#10071e] to-[#07030e] rounded-[22px] p-6 sm:p-7 text-white overflow-hidden shadow-2xl">
            {/* Ambient Purple Blobs */}
            <div className="absolute -top-16 -left-16 w-48 h-48 bg-purple-600/30 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-fuchsia-600/25 rounded-full blur-2xl pointer-events-none" />

            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-[#24153d] border border-purple-500/40 hover:border-fuchsia-400 text-purple-300 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-md"
              aria-label="Close delivered card"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header & Product Icon */}
            <div className="flex items-center gap-4 mb-5">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center relative shadow-lg bg-gradient-to-br from-purple-600 to-fuchsia-600 text-white"
                style={{
                  border: `2px solid ${item.accentColor}`,
                  boxShadow: `0 0 25px ${item.glowColor}`,
                }}
              >
                <IconComponent size={28} />
                <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-white border-2 border-fuchsia-600 flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 text-black stroke-[3]" />
                </div>
              </div>

              <div className="flex-1 pr-6">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black tracking-wider bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/50 shadow-sm">
                    SLOT {item.slotCode || 'DELIVERED'}
                  </span>
                  <span className="font-mono text-[10px] text-purple-300 uppercase tracking-wider font-bold">
                    {item.badge}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  {item.name}
                </h3>
              </div>
            </div>

            <p className="text-xs text-purple-200/80 leading-relaxed mb-5 font-mono">
              {item.description}
            </p>

            {/* ========================================================== */}
            {/* TYPE 1: COPY TO CLIPBOARD (Email / Phone)                   */}
            {/* ========================================================== */}
            {item.type === 'copy' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#22133b] border-2 border-purple-500/40 flex items-center justify-between shadow-inner">
                  <span className="font-mono text-sm font-bold text-white select-all truncate">
                    {item.displayValue}
                  </span>
                  <button
                    onClick={handleCopy}
                    className="p-2 rounded-lg bg-purple-900/60 hover:bg-purple-800 text-purple-200 hover:text-white transition-all cursor-pointer border border-purple-400/40"
                    title="Copy to clipboard"
                    aria-label="Copy to clipboard"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={handleCopy}
                    className="py-3 px-4 rounded-xl font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_0_20px_rgba(217,70,239,0.5)] text-white bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-500 hover:from-purple-500 hover:to-pink-400 border border-white/20 active:scale-95"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-white stroke-[3]" />
                        <span>COPIED!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>COPY VALUE</span>
                      </>
                    )}
                  </button>

                  <a
                    href={
                      item.id === 'email'
                        ? `mailto:${item.value}`
                        : `tel:${item.value.replace(/\s+/g, '')}`
                    }
                    className="py-3 px-4 rounded-xl font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 bg-[#251640] hover:bg-[#321e54] text-purple-200 hover:text-white border border-purple-400/50 transition-all active:scale-95 shadow-md"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{item.id === 'email' ? 'OPEN CLIENT' : 'CALL NOW'}</span>
                  </a>
                </div>
              </div>
            )}

            {/* ========================================================== */}
            {/* TYPE 2: EXTERNAL LINK (GitHub, LinkedIn, WhatsApp, etc.)    */}
            {/* ========================================================== */}
            {item.type === 'link' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#22133b] border-2 border-purple-500/40 flex items-center justify-between shadow-inner">
                  <span className="font-mono text-xs text-purple-200 truncate font-bold">
                    {item.value}
                  </span>
                  <button
                    onClick={handleCopy}
                    className="p-1.5 rounded-md hover:bg-purple-800 text-purple-300 hover:text-white transition-colors cursor-pointer"
                    title="Copy URL"
                    aria-label="Copy URL"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <a
                  href={item.value}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => vendingAudio.playCardChime()}
                  className="w-full py-3.5 px-4 rounded-xl font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_0_25px_rgba(217,70,239,0.55)] text-white bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-500 hover:from-purple-500 hover:to-pink-400 border border-white/20 active:scale-95"
                >
                  <span>VISIT {item.name.toUpperCase()}</span>
                  <ExternalLink className="w-4 h-4 stroke-[3]" />
                </a>
              </div>
            )}

            {/* ========================================================== */}
            {/* TYPE 3: DIRECT MESSAGE FORM                                */}
            {/* ========================================================== */}
            {item.type === 'form' && (
              <form onSubmit={handleSendMessage} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Your Name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#22133b] border-2 border-purple-500/40 rounded-xl text-white placeholder-purple-300/40 focus:outline-none focus:border-fuchsia-400 transition-colors shadow-inner"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Your Email *"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#22133b] border-2 border-purple-500/40 rounded-xl text-white placeholder-purple-300/40 focus:outline-none focus:border-fuchsia-400 transition-colors shadow-inner"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Your Message *"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#22133b] border-2 border-purple-500/40 rounded-xl text-white placeholder-purple-300/40 focus:outline-none focus:border-fuchsia-400 transition-colors resize-none shadow-inner"
                />
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-500 hover:from-purple-500 hover:to-pink-400 text-white font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-[0_0_20px_rgba(217,70,239,0.5)] border border-white/20"
                >
                  <Send className="w-3.5 h-3.5 text-white stroke-[2.5]" />
                  <span>
                    {messageSent ? 'Mail Client Opened!' : 'Send Direct Message'}
                  </span>
                </button>
              </form>
            )}

            {/* Bottom Action Footer */}
            <div className="pt-4 mt-5 border-t border-purple-500/25 flex items-center justify-between text-[11px] font-mono">
              <button
                onClick={onClose}
                className="flex items-center gap-1.5 text-purple-300 hover:text-white font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>Vend Another Slot</span>
              </button>
              <span className="text-fuchsia-300 font-extrabold">STATUS: DELIVERED</span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
