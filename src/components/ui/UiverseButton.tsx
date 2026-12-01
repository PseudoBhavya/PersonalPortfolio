'use client';

/* From Uiverse.io by Web-Potato - https://uiverse.io/Web-Potato/silent-ape-24 */
/* MIT License, Copyright (c) Web-Potato (Nick) */

import React from 'react';
import './UiverseButton.css';

interface UiverseButtonProps {
  label?: string;
  onClick?: () => void;
  className?: string;
  isPressed?: boolean;
}

export const UiverseButton: React.FC<UiverseButtonProps> = ({
  label = 'Welcome',
  onClick,
  className = '',
  isPressed = false,
}) => {
  return (
    <div className={`uiverse-btn-wrapper ${className}`}>
      <button
        type="button"
        className={`uiverse-btn ${isPressed ? 'is-active' : ''}`}
        onClick={onClick}
        aria-label={label}
      >
        <span>{label}</span>
      </button>
    </div>
  );
};
