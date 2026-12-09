'use client';

import React, { useState } from 'react';
import { Home, Bookmark, PlusCircle, User, Settings } from 'lucide-react';

export interface SpotlightNavItemConfig {
  id?: string;
  icon: React.ElementType;
  label: string;
  ariaLabel?: string;
  onClick?: () => void;
}

interface NavItemProps {
  icon: React.ElementType;
  label: string;
  ariaLabel?: string;
  isActive?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
  indicatorPosition: number;
  position: number;
}

const NavItem: React.FC<NavItemProps> = ({
  icon: Icon,
  label,
  ariaLabel,
  isActive = false,
  onClick,
  onMouseEnter,
  indicatorPosition,
  position,
}) => {
  const distance = Math.abs(indicatorPosition - position);
  const spotlightOpacity = isActive ? 1 : Math.max(0, 1 - distance * 0.6);

  return (
    <button
      type="button"
      aria-label={ariaLabel ?? label}
      title={label}
      className="relative flex flex-col items-center justify-center w-14 h-12 mx-1 cursor-pointer transition-all duration-300 focus-visible:outline-2 focus-visible:outline-white/70 rounded"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-20 bg-gradient-to-b from-white/40 to-transparent blur-lg rounded-full transition-opacity duration-300"
        style={{
          opacity: spotlightOpacity,
          transitionDelay: isActive ? '0.08s' : '0s',
        }}
      />
      <Icon
        className={`w-5 h-5 transition-colors duration-200 ${
          isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
        }`}
        strokeWidth={isActive ? 2.4 : 1.9}
      />
      <span
        className={`mt-0.5 text-[9px] font-medium tracking-wide transition-colors duration-200 ${
          isActive ? 'text-white' : 'text-zinc-400'
        }`}
      >
        {label}
      </span>
    </button>
  );
};

interface SpotlightDockProps {
  items: SpotlightNavItemConfig[];
  activeIndex: number;
  onActiveChange?: (index: number) => void;
  className?: string;
}

/**
 * Floating dark spotlight navigation dock adapted from spotlight-button.tsx
 * with an overhead sliding top beam and radial spotlight glow per item.
 */
export const SpotlightDock: React.FC<SpotlightDockProps> = ({
  items,
  activeIndex,
  onActiveChange,
  className = '',
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const indicatorIndex = hoveredIndex ?? activeIndex;

  return (
    <nav
      aria-label="Channel navigation dock"
      onMouseLeave={() => setHoveredIndex(null)}
      className={`relative flex items-center px-2 py-2 bg-black/90 backdrop-blur-sm rounded-lg shadow-lg border border-white/10 overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 h-[2px] bg-white transition-all duration-300 ease-in-out"
        style={{
          // Item width (w-14 = 56px) + horizontal margin (mx-1 = 8px) = 64px pitch; nav px-2 = 8px + 4px margin = 12px
          left: `${indicatorIndex * 64 + 12}px`,
          width: '48px',
        }}
      />
      {items.map((item, index) => (
        <NavItem
          key={item.id ?? item.label}
          icon={item.icon}
          label={item.label}
          ariaLabel={item.ariaLabel}
          isActive={indicatorIndex === index}
          onMouseEnter={() => setHoveredIndex(index)}
          onClick={() => {
            onActiveChange?.(index);
            item.onClick?.();
          }}
          indicatorPosition={indicatorIndex}
          position={index}
        />
      ))}
    </nav>
  );
};

/** Default standalone spotlight dock component matching shadcn ui export convention */
export const Component: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  const navItems: SpotlightNavItemConfig[] = [
    { icon: Home, label: 'Home' },
    { icon: Bookmark, label: 'Bookmarks' },
    { icon: PlusCircle, label: 'Add' },
    { icon: User, label: 'Profile' },
    { icon: Settings, label: 'Settings' },
  ];

  return (
    <SpotlightDock
      items={navItems}
      activeIndex={activeIndex}
      onActiveChange={setActiveIndex}
    />
  );
};
