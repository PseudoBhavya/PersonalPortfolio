'use client';

import React, { useState } from 'react';
import {
  Copy,
  Check,
  ExternalLink,
  Send,
  Mail,
  Sparkles,
} from 'lucide-react';
import { VENDING_ITEMS, VendingItem, getSlotCodeForIndex } from './vendingConfig';
import { vendingAudio } from './vendingAudio';

export const VendingAccessibleList: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [messageSent, setMessageSent] = useState(false);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    vendingAudio.playKeypadBeep(1100);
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
    vendingAudio.playCardChime();
    setTimeout(() => setMessageSent(false), 3000);
  };

  // Group items by shelf (3 per shelf)
  const shelves = [
    { title: 'SHELF A // DIRECT INBOX & VOICE', items: VENDING_ITEMS.slice(0, 3), gradient: 'from-purple-500/10 via-fuchsia-500/5 to-transparent' },
    { title: 'SHELF B // PROFILES & CODEBASES', items: VENDING_ITEMS.slice(3, 6), gradient: 'from-indigo-500/10 via-purple-500/5 to-transparent' },
    { title: 'SHELF C // SOCIALS & DIRECT INQUIRY', items: VENDING_ITEMS.slice(6, 9), gradient: 'from-fuchsia-500/10 via-pink-500/5 to-transparent' },
  ];

  return (
    <div className="space-y-6 overflow-y-auto pr-1 flex-1 select-none py-1">
      {shelves.map((shelf, shelfIdx) => (
        <div key={shelfIdx} className="space-y-2.5">
          <div className="flex items-center gap-2 px-1">
            <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-400" />
            <span className="font-mono text-[11px] font-black tracking-widest text-purple-300 uppercase">
              {shelf.title}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {shelf.items.map((item, itemIdx) => {
              const globalIndex = shelfIdx * 3 + itemIdx;
              const slotCode = getSlotCodeForIndex(globalIndex, item.slotCode);
              const IconComponent = item.icon;
              const isCopied = copiedId === item.id;

              if (item.type === 'form') {
                return (
                  <div
                    key={item.id}
                    className="relative group p-4 rounded-2xl bg-gradient-to-br from-[#200f38] via-[#140824] to-[#0d0417] border-2 border-purple-500/40 hover:border-fuchsia-400/80 shadow-[0_8px_24px_rgba(168,85,247,0.18)] hover:shadow-[0_12px_32px_rgba(217,70,239,0.35)] transition-all duration-300 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-fuchsia-600 text-white flex items-center justify-center shadow-[0_0_15px_rgba(217,70,239,0.5)]">
                          <IconComponent size={18} />
                        </div>
                        <div>
                          <span className="font-mono text-xs font-black text-white block">
                            {item.name}
                          </span>
                          <span className="text-[10px] text-fuchsia-300 font-mono font-bold">
                            SLOT {slotCode}
                          </span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-black bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/50">
                        FORM
                      </span>
                    </div>

                    <p className="text-[11px] text-purple-200/80 font-mono mb-3 leading-relaxed">
                      Instant message composer with mail client dispatch
                    </p>

                    <a
                      href="#direct-message-form"
                      className="w-full py-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-[0_0_16px_rgba(168,85,247,0.4)] active:scale-95"
                    >
                      <span>Jump to Form</span>
                      <Send className="w-3.5 h-3.5" />
                    </a>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className="relative group p-4 rounded-2xl bg-gradient-to-br from-[#1e0e36] via-[#130722] to-[#0c0316] border-2 border-purple-500/35 hover:border-fuchsia-400/80 shadow-[0_8px_24px_rgba(168,85,247,0.15)] hover:shadow-[0_12px_32px_rgba(217,70,239,0.35)] transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600/90 to-fuchsia-600/90 text-white flex items-center justify-center shadow-[0_0_14px_rgba(168,85,247,0.45)]">
                        <IconComponent size={18} />
                      </div>
                      <div>
                        <span className="font-mono text-xs font-black text-white block">
                          {item.name}
                        </span>
                        <span className="text-[10px] text-fuchsia-300 font-mono font-bold">
                          SLOT {slotCode}
                        </span>
                      </div>
                    </div>

                    {item.type === 'copy' ? (
                      <button
                        onClick={() => handleCopy(item.id, item.value)}
                        className="p-1.5 rounded-lg bg-purple-950/60 hover:bg-purple-800/80 text-purple-300 hover:text-white border border-purple-500/40 transition-colors cursor-pointer"
                        title={`Copy ${item.name}`}
                        aria-label={`Copy ${item.name}`}
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    ) : (
                      <a
                        href={item.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-purple-950/60 hover:bg-purple-800/80 text-purple-300 hover:text-white border border-purple-500/40 transition-colors"
                        title={`Open ${item.name}`}
                        aria-label={`Open ${item.name}`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  <p className="text-[11px] text-purple-200/80 font-mono mb-3 truncate">
                    {item.description}
                  </p>

                  {item.type === 'copy' ? (
                    <button
                      onClick={() => handleCopy(item.id, item.value)}
                      className={`w-full py-2 px-3 rounded-xl font-mono text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        isCopied
                          ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.7)]'
                          : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-[0_0_14px_rgba(168,85,247,0.3)]'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>COPIED!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span className="truncate">{item.displayValue}</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <a
                      href={item.value}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-purple-700 via-fuchsia-600 to-pink-600 hover:from-purple-600 hover:to-pink-500 text-white font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-[0_0_14px_rgba(217,70,239,0.4)] truncate"
                    >
                      <span className="truncate">VISIT {item.name.toUpperCase()}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Radiant Message Bay with Bright Purple Gradients */}
      <div
        id="direct-message-form"
        className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-[#24103d] via-[#160829] to-[#0c0316] border-2 border-purple-500/50 shadow-[0_12px_40px_rgba(168,85,247,0.3)]"
      >
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-sm font-mono font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-fuchsia-200 to-pink-200 uppercase tracking-wider flex items-center gap-2">
            <Mail className="w-4 h-4 text-fuchsia-400" />
            <span>SEND A DIRECT MESSAGE</span>
          </h4>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/40">
            DIRECT INBOX
          </span>
        </div>

        <form onSubmit={handleSendMessage} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Your Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#140b24] border-2 border-purple-500/40 rounded-xl text-white placeholder-purple-300/40 focus:outline-none focus:border-fuchsia-400 transition-colors shadow-inner"
            />
            <input
              type="email"
              required
              placeholder="Your Email *"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#140b24] border-2 border-purple-500/40 rounded-xl text-white placeholder-purple-300/40 focus:outline-none focus:border-fuchsia-400 transition-colors shadow-inner"
            />
          </div>
          <textarea
            required
            rows={3}
            placeholder="Your Message *"
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#140b24] border-2 border-purple-500/40 rounded-xl text-white placeholder-purple-300/40 focus:outline-none focus:border-fuchsia-400 transition-colors resize-none shadow-inner"
          />
          <button
            type="submit"
            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-500 hover:from-purple-500 hover:to-pink-400 text-white font-mono text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-[0_0_25px_rgba(217,70,239,0.55)] border border-white/20"
          >
            <Send className="w-4 h-4 text-white stroke-[2.5]" />
            <span>{messageSent ? 'Mail Client Opened!' : 'Send Direct Message'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
