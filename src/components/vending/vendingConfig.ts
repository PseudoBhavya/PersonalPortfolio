import React from 'react';
import {
  FaGithub,
  FaLinkedin,
  FaInstagram,
  FaWhatsapp,
  FaXTwitter,
} from 'react-icons/fa6';
import { MdEmail, MdPhone, MdSend, MdLanguage } from 'react-icons/md';

export interface VendingItem {
  id: string;
  name: string;
  slotCode?: string; // Optional: auto-assigned if omitted (A1, A2, A3, B1, B2...)
  category: 'contact' | 'social' | 'portfolio' | 'action';
  type: 'copy' | 'link' | 'form';
  value: string; // The raw email, phone number, or URL
  displayValue: string; // User-facing clean label
  description: string;
  badge: string;
  accentColor: string; // Amber/gold or secondary tint
  glowColor: string;
  icon: React.ComponentType<{ className?: string; size?: number; style?: React.CSSProperties }>;
}

// ============================================================================
// SINGLE CONFIG ARRAY — EDIT YOUR SOCIALS & CONTACT CHANNELS HERE
// Adding a new entry automatically assigns a slot code (A1, A2... C3, D1...)
// and dynamically creates a 3D slot item and accessible list entry.
// ============================================================================
export const VENDING_ITEMS: VendingItem[] = [
  // --- SHELF A: DIRECT CONTACT CHANNELS ---
  {
    id: 'email',
    name: 'Email Address',
    slotCode: 'A1',
    category: 'contact',
    type: 'copy',
    value: 'bhavyapandey446@gmail.com',
    displayValue: 'bhavyapandey446@gmail.com',
    description: 'Direct inbox • Replies within 24 hours',
    badge: 'DIRECT INBOX',
    accentColor: '#F2A33A', // Amber/gold accent
    glowColor: 'rgba(242, 163, 58, 0.45)',
    icon: MdEmail,
  },
  {
    id: 'phone',
    name: 'Phone / Signal',
    slotCode: 'A2',
    category: 'contact',
    type: 'copy',
    value: '+91 8319549581',
    displayValue: '+91 8319549581',
    description: 'Voice call or direct phone inquiry',
    badge: 'VOICE / CALL',
    accentColor: '#F2A33A',
    glowColor: 'rgba(242, 163, 58, 0.45)',
    icon: MdPhone,
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    slotCode: 'A3',
    category: 'contact',
    type: 'link',
    value: 'https://wa.me/918319549581',
    displayValue: '+91 8319549581 (Chat)',
    description: 'Instant direct messaging on WhatsApp',
    badge: 'INSTANT CHAT',
    accentColor: '#25D366', // WhatsApp green
    glowColor: 'rgba(37, 211, 102, 0.45)',
    icon: FaWhatsapp,
  },

  // --- SHELF B: PROFESSIONAL & CODE PROFILES ---
  {
    id: 'github',
    name: 'GitHub Profile',
    slotCode: 'B1',
    category: 'social',
    type: 'link',
    value: 'https://github.com/PseudoBhavya',
    displayValue: '@PseudoBhavya',
    description: 'Open source repos, architectures & algorithms',
    badge: 'SOURCE CODE',
    accentColor: '#E2E8F0', // Clean silver/white
    glowColor: 'rgba(226, 232, 240, 0.4)',
    icon: FaGithub,
  },
  {
    id: 'linkedin',
    name: 'LinkedIn Network',
    slotCode: 'B2',
    category: 'social',
    type: 'link',
    value: 'https://linkedin.com/in/bhavyapandey', // Placeholder for user
    displayValue: 'Bhavya Pandey',
    description: 'Professional experience, recommendations & career',
    badge: 'CAREER & NETWORK',
    accentColor: '#0A66C2', // LinkedIn blue
    glowColor: 'rgba(10, 102, 194, 0.45)',
    icon: FaLinkedin,
  },
  {
    id: 'portfolio',
    name: 'Live Portfolio',
    slotCode: 'B3',
    category: 'portfolio',
    type: 'link',
    value: 'https://portfolio-2026-brown-two.vercel.app', // Placeholder constant for current live URL
    displayValue: 'V3 Production Build',
    description: 'Current live production portfolio deployment',
    badge: 'LIVE DEPLOYMENT',
    accentColor: '#F2A33A',
    glowColor: 'rgba(242, 163, 58, 0.45)',
    icon: MdLanguage,
  },

  // --- SHELF C: SOCIALS & DIRECT ACTION ---
  {
    id: 'instagram',
    name: 'Instagram',
    slotCode: 'C1',
    category: 'social',
    type: 'link',
    value: 'https://instagram.com/bhavyapandey', // Placeholder for user
    displayValue: '@bhavyapandey',
    description: 'Creative designs, visual captures & lifestyle',
    badge: 'VISUAL / SOCIAL',
    accentColor: '#E1306C', // Instagram pink/magenta
    glowColor: 'rgba(225, 48, 108, 0.45)',
    icon: FaInstagram,
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    slotCode: 'C2',
    category: 'social',
    type: 'link',
    value: 'https://x.com/PseudoBhavya', // Placeholder for user
    displayValue: '@PseudoBhavya',
    description: 'Tech thoughts, rapid updates & AI musings',
    badge: 'RAPID DISPATCH',
    accentColor: '#38BDF8', // Twitter/X sky tint
    glowColor: 'rgba(56, 189, 248, 0.45)',
    icon: FaXTwitter,
  },
  {
    id: 'message',
    name: 'Send a Message',
    slotCode: 'C3',
    category: 'action',
    type: 'form',
    value: 'form:direct-message',
    displayValue: 'Direct Inquiry Form',
    description: 'Compose an immediate email message directly',
    badge: 'INQUIRY FORM',
    accentColor: '#F2A33A',
    glowColor: 'rgba(242, 163, 58, 0.5)',
    icon: MdSend,
  },
];

// Helper to determine slot code for an index (A1, A2, A3, B1, B2, B3, C1...)
export function getSlotCodeForIndex(index: number, override?: string): string {
  if (override) return override;
  const rowLetters = 'ABCDEFGH';
  const rowIdx = Math.floor(index / 3);
  const colIdx = (index % 3) + 1;
  const letter = rowLetters[rowIdx] || 'X';
  return `${letter}${colIdx}`;
}
