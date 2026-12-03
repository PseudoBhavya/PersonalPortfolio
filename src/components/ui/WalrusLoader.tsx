'use client';

/*
 * From Uiverse.io by mrhyddenn - https://uiverse.io/mrhyddenn/new-walrus-45
 * MIT License, Copyright (c) mrhyddenn
 */

import React from 'react';
import './WalrusLoader.css';

interface WalrusLoaderProps {
  text?: string;
}

export const WalrusLoader: React.FC<WalrusLoaderProps> = ({ text = 'Loading workspace...' }) => {
  return (
    <div
      className="flex flex-col items-center justify-center gap-6 select-none"
      role="status"
      aria-live="polite"
    >
      <div className="walrus-spinner">
        <div className="walrus-spinnerin" />
      </div>
      <p className="text-sm font-medium tracking-wide text-zinc-700">
        {text}
      </p>
    </div>
  );
};

export default WalrusLoader;
