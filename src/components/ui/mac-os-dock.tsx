'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';

export interface MacOsDockNavItem {
  id: string;
  icon: React.ElementType;
  label: string;
  ariaLabel?: string;
  onClick?: () => void;
}

const Tooltip: React.FC<{ children: React.ReactNode; content: string }> = ({
  children,
  content,
}) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative">
      <div
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
      >
        {children}
      </div>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs font-medium text-white bg-zinc-950 border border-white/15 rounded shadow-lg whitespace-nowrap z-50"
        >
          {content}
        </motion.div>
      )}
    </div>
  );
};

const DockItem: React.FC<{ children: React.ReactNode; tooltip: string }> = ({
  children,
  tooltip,
}) => {
  return (
    <motion.div
      whileHover={{ scale: 1.2, y: -8 }}
      whileTap={{ scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      className="relative"
    >
      <Tooltip content={tooltip}>{children}</Tooltip>
    </motion.div>
  );
};

const Separator: React.FC = () => (
  <div className="w-px h-8 bg-white/15 mx-1.5" />
);

export interface MacOsDeskDockProps {
  items: MacOsDockNavItem[];
  activeIndex: number;
  className?: string;
}

/**
 * Floating black macOS-style dock adapted from mac-os-dock.tsx for the 3D Desk
 * channel controls (Ch-, Ch+ | View, Guide, GitHub).
 */
export const MacOsDeskDock: React.FC<MacOsDeskDockProps> = ({
  items,
  activeIndex,
  className = '',
}) => {
  const navActions = items.slice(0, 2);
  const channelViews = items.slice(2);

  const renderButton = (item: MacOsDockNavItem, index: number) => {
    const Icon = item.icon;
    const isActive = activeIndex === index;
    return (
      <DockItem key={item.id} tooltip={item.label}>
        <button
          type="button"
          onClick={item.onClick}
          aria-label={item.ariaLabel ?? item.label}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            isActive
              ? 'bg-white/15 text-white'
              : 'bg-transparent text-zinc-300 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Icon className="w-4 h-4" />
        </button>
      </DockItem>
    );
  };

  return (
    <motion.nav
      aria-label="Channel navigation dock"
      initial={{ opacity: 0, y: 36 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className={`flex items-center gap-1 px-4 py-2.5 bg-black/90 backdrop-blur-lg border border-white/15 rounded-2xl shadow-lg text-white ${className}`}
    >
      {navActions.map((item, idx) => renderButton(item, idx))}
      {channelViews.length > 0 && <Separator />}
      {channelViews.map((item, idx) => renderButton(item, navActions.length + idx))}
    </motion.nav>
  );
};
