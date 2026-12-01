'use client';

import React, { useMemo, useState } from 'react';
import { KeyWeight } from './soundEngine';

export interface KeyDef {
  id: string;
  code: string;
  label: string;
  sub?: string;
  width: number; // in u units (total 16u per row)
  char?: string;
  shiftChar?: string;
  weight?: KeyWeight;
  isBlocker?: boolean;
  alignLeft?: boolean;
}

const ROWS: KeyDef[][] = [
  [
    { id: 'esc', code: 'Escape', label: 'esc', width: 1, weight: 'mod' },
    { id: 'digit1', code: 'Digit1', label: '1', sub: '!', width: 1, char: '1', shiftChar: '!' },
    { id: 'digit2', code: 'Digit2', label: '2', sub: '@', width: 1, char: '2', shiftChar: '@' },
    { id: 'digit3', code: 'Digit3', label: '3', sub: '#', width: 1, char: '3', shiftChar: '#' },
    { id: 'digit4', code: 'Digit4', label: '4', sub: '$', width: 1, char: '4', shiftChar: '$' },
    { id: 'digit5', code: 'Digit5', label: '5', sub: '%', width: 1, char: '5', shiftChar: '%' },
    { id: 'digit6', code: 'Digit6', label: '6', sub: '^', width: 1, char: '6', shiftChar: '^' },
    { id: 'digit7', code: 'Digit7', label: '7', sub: '&', width: 1, char: '7', shiftChar: '&' },
    { id: 'digit8', code: 'Digit8', label: '8', sub: '*', width: 1, char: '8', shiftChar: '*' },
    { id: 'digit9', code: 'Digit9', label: '9', sub: '(', width: 1, char: '9', shiftChar: '(' },
    { id: 'digit0', code: 'Digit0', label: '0', sub: ')', width: 1, char: '0', shiftChar: ')' },
    { id: 'minus', code: 'Minus', label: '-', sub: '_', width: 1, char: '-', shiftChar: '_' },
    { id: 'equal', code: 'Equal', label: '=', sub: '+', width: 1, char: '=', shiftChar: '+' },
    { id: 'backspace', code: 'Backspace', label: 'bksp', width: 2, weight: 'backspace', alignLeft: true },
    { id: 'home', code: 'Home', label: 'home', width: 1, weight: 'mod' },
  ],
  [
    { id: 'tab', code: 'Tab', label: 'tab', width: 1.5, weight: 'mod', alignLeft: true },
    { id: 'q', code: 'KeyQ', label: 'Q', width: 1, char: 'q', shiftChar: 'Q' },
    { id: 'w', code: 'KeyW', label: 'W', width: 1, char: 'w', shiftChar: 'W' },
    { id: 'e', code: 'KeyE', label: 'E', width: 1, char: 'e', shiftChar: 'E' },
    { id: 'r', code: 'KeyR', label: 'R', width: 1, char: 'r', shiftChar: 'R' },
    { id: 't', code: 'KeyT', label: 'T', width: 1, char: 't', shiftChar: 'T' },
    { id: 'y', code: 'KeyY', label: 'Y', width: 1, char: 'y', shiftChar: 'Y' },
    { id: 'u', code: 'KeyU', label: 'U', width: 1, char: 'u', shiftChar: 'U' },
    { id: 'i', code: 'KeyI', label: 'I', width: 1, char: 'i', shiftChar: 'I' },
    { id: 'o', code: 'KeyO', label: 'O', width: 1, char: 'o', shiftChar: 'O' },
    { id: 'p', code: 'KeyP', label: 'P', width: 1, char: 'p', shiftChar: 'P' },
    { id: 'bracketleft', code: 'BracketLeft', label: '[', sub: '{', width: 1, char: '[', shiftChar: '{' },
    { id: 'bracketright', code: 'BracketRight', label: ']', sub: '}', width: 1, char: ']', shiftChar: '}' },
    { id: 'backslash', code: 'Backslash', label: '\\', sub: '|', width: 1.5, char: '\\', shiftChar: '|' },
    { id: 'pgup', code: 'PageUp', label: 'pgup', width: 1, weight: 'mod' },
  ],
  [
    { id: 'capslock', code: 'CapsLock', label: 'caps', width: 1.75, weight: 'mod', alignLeft: true },
    { id: 'a', code: 'KeyA', label: 'A', width: 1, char: 'a', shiftChar: 'A' },
    { id: 's', code: 'KeyS', label: 'S', width: 1, char: 's', shiftChar: 'S' },
    { id: 'd', code: 'KeyD', label: 'D', width: 1, char: 'd', shiftChar: 'D' },
    { id: 'f', code: 'KeyF', label: 'F', width: 1, char: 'f', shiftChar: 'F' },
    { id: 'g', code: 'KeyG', label: 'G', width: 1, char: 'g', shiftChar: 'G' },
    { id: 'h', code: 'KeyH', label: 'H', width: 1, char: 'h', shiftChar: 'H' },
    { id: 'j', code: 'KeyJ', label: 'J', width: 1, char: 'j', shiftChar: 'J' },
    { id: 'k', code: 'KeyK', label: 'K', width: 1, char: 'k', shiftChar: 'K' },
    { id: 'l', code: 'KeyL', label: 'L', width: 1, char: 'l', shiftChar: 'L' },
    { id: 'semicolon', code: 'Semicolon', label: ';', sub: ':', width: 1, char: ';', shiftChar: ':' },
    { id: 'quote', code: 'Quote', label: "'", sub: '"', width: 1, char: "'", shiftChar: '"' },
    { id: 'enter', code: 'Enter', label: 'return', width: 2.25, weight: 'enter', alignLeft: true },
    { id: 'pgdn', code: 'PageDown', label: 'pgdn', width: 1, weight: 'mod' },
  ],
  [
    { id: 'shiftleft', code: 'ShiftLeft', label: 'shift', width: 2.25, weight: 'mod', alignLeft: true },
    { id: 'z', code: 'KeyZ', label: 'Z', width: 1, char: 'z', shiftChar: 'Z' },
    { id: 'x', code: 'KeyX', label: 'X', width: 1, char: 'x', shiftChar: 'X' },
    { id: 'c', code: 'KeyC', label: 'C', width: 1, char: 'c', shiftChar: 'C' },
    { id: 'v', code: 'KeyV', label: 'V', width: 1, char: 'v', shiftChar: 'V' },
    { id: 'b', code: 'KeyB', label: 'B', width: 1, char: 'b', shiftChar: 'B' },
    { id: 'n', code: 'KeyN', label: 'N', width: 1, char: 'n', shiftChar: 'N' },
    { id: 'm', code: 'KeyM', label: 'M', width: 1, char: 'm', shiftChar: 'M' },
    { id: 'comma', code: 'Comma', label: ',', sub: '<', width: 1, char: ',', shiftChar: '<' },
    { id: 'period', code: 'Period', label: '.', sub: '>', width: 1, char: '.', shiftChar: '>' },
    { id: 'slash', code: 'Slash', label: '/', sub: '?', width: 1, char: '/', shiftChar: '?' },
    { id: 'shiftright', code: 'ShiftRight', label: 'shift', width: 1.75, weight: 'mod' },
    { id: 'arrowup', code: 'ArrowUp', label: '↑', width: 1, weight: 'mod' },
    { id: 'end', code: 'End', label: 'end', width: 1, weight: 'mod' },
  ],
  [
    { id: 'ctrl', code: 'ControlLeft', label: 'ctrl', width: 1.25, weight: 'mod' },
    { id: 'opt', code: 'AltLeft', label: 'opt', width: 1.25, weight: 'mod' },
    { id: 'cmdl', code: 'MetaLeft', label: 'cmd', width: 1.25, weight: 'mod' },
    { id: 'space', code: 'Space', label: '', width: 6.25, char: ' ', weight: 'space' },
    { id: 'cmdr', code: 'MetaRight', label: 'cmd', width: 1.25, weight: 'mod' },
    { id: 'fn', code: 'ContextMenu', label: 'fn', width: 1.25, weight: 'mod' },
    { id: 'blocker', code: 'Blocker', label: '', width: 0.5, isBlocker: true },
    { id: 'arrowleft', code: 'ArrowLeft', label: '←', width: 1, weight: 'mod' },
    { id: 'arrowdown', code: 'ArrowDown', label: '↓', width: 1, weight: 'mod' },
    { id: 'arrowright', code: 'ArrowRight', label: '→', width: 1, weight: 'mod' },
  ],
];

// Reverse lookup from character to physical key & whether Shift is needed
const CHAR_TO_KEY = new Map<string, { id: string; shiftSide?: 'shiftleft' | 'shiftright' }>();
const LEFT_HAND_IDS = new Set([
  'esc', 'digit1', 'digit2', 'digit3', 'digit4', 'digit5',
  'q', 'w', 'e', 'r', 't',
  'a', 's', 'd', 'f', 'g',
  'z', 'x', 'c', 'v', 'b',
]);

for (const row of ROWS) {
  for (const key of row) {
    if (key.char) {
      CHAR_TO_KEY.set(key.char, { id: key.id });
    }
    if (key.shiftChar) {
      const shiftSide = LEFT_HAND_IDS.has(key.id) ? 'shiftright' : 'shiftleft';
      CHAR_TO_KEY.set(key.shiftChar, { id: key.id, shiftSide });
    }
  }
}

export function getKeyWeightForCode(code: string): KeyWeight {
  if (code === 'Space') return 'space';
  if (code === 'Enter') return 'enter';
  if (code === 'Backspace') return 'backspace';
  if (
    code.startsWith('Shift') ||
    code.startsWith('Control') ||
    code.startsWith('Alt') ||
    code.startsWith('Meta') ||
    code === 'Tab' ||
    code === 'CapsLock' ||
    code === 'Escape'
  ) {
    return 'mod';
  }
  return 'alpha';
}

interface Keyboard65Props {
  pressedCodes: Set<string>;
  expectedChar: string | null;
  onVirtualPress: (payload: { key: string; code: string; weight: KeyWeight }) => void;
  disabled?: boolean;
}

export const Keyboard65: React.FC<Keyboard65Props> = ({
  pressedCodes,
  expectedChar,
  onVirtualPress,
  disabled = false,
}) => {
  const [virtualShift, setVirtualShift] = useState(false);
  const [touchPressedId, setTouchPressedId] = useState<string | null>(null);

  const nextTargets = useMemo(() => {
    const targets = new Set<string>();
    if (!expectedChar || disabled) return targets;
    const mapped = CHAR_TO_KEY.get(expectedChar);
    if (mapped) {
      targets.add(mapped.id);
      if (mapped.shiftSide) targets.add(mapped.shiftSide);
    }
    return targets;
  }, [expectedChar, disabled]);

  const handlePointerDown = (key: KeyDef) => {
    if (key.isBlocker) return;
    setTouchPressedId(key.id);

    if (key.id === 'shiftleft' || key.id === 'shiftright') {
      setVirtualShift((s) => !s);
      onVirtualPress({ key: 'Shift', code: key.code, weight: 'mod' });
      return;
    }

    let outputKey = key.char ?? key.label;
    if (key.code === 'Space') outputKey = ' ';
    else if (key.code === 'Backspace') outputKey = 'Backspace';
    else if (key.code === 'Enter') outputKey = 'Enter';
    else if (key.code === 'Tab') outputKey = 'Tab';
    else if (key.code === 'Escape') outputKey = 'Escape';
    else if (virtualShift && key.shiftChar) {
      outputKey = key.shiftChar;
      setVirtualShift(false);
    }

    onVirtualPress({
      key: outputKey,
      code: key.code,
      weight: key.weight ?? 'alpha',
    });
  };

  const handlePointerUpOrLeave = () => {
    setTouchPressedId(null);
  };

  return (
    <div
      className="relative w-full max-w-[760px] mx-auto select-none"
      aria-label="Interactive 65% mechanical keyboard"
    >
      {/* Anodized CNC Aluminum 65% Keyboard Case */}
      <div
        className="relative rounded-[14px] sm:rounded-[18px] p-1.5 sm:p-2.5 border border-white/[0.08]"
        style={{
          background: 'linear-gradient(180deg, #121215 0%, #0d0d10 100%)',
          boxShadow:
            '0 28px 65px -16px rgba(0, 0, 0, 0.92), inset 0 1px 0 rgba(255, 255, 255, 0.09), inset 0 -2px 0 rgba(0, 0, 0, 0.7)',
        }}
      >
        {/* Recessed Switch Plate / Key Well */}
        <div
          className="rounded-[10px] sm:rounded-[12px] p-1 sm:p-1.5 flex flex-col gap-[4px] sm:gap-[6px]"
          style={{
            backgroundColor: '#070709',
            boxShadow: 'inset 0 2px 6px rgba(0, 0, 0, 0.9)',
          }}
        >
          {ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex w-full gap-[3px] sm:gap-[5px]">
              {row.map((key) => {
                if (key.isBlocker) {
                  return (
                    <div
                      key={key.id}
                      style={{ flexGrow: key.width, flexBasis: 0 }}
                      className="h-8 sm:h-10 md:h-11"
                      aria-hidden="true"
                    />
                  );
                }

                const isPressed =
                  pressedCodes.has(key.code) ||
                  touchPressedId === key.id ||
                  ((key.id === 'shiftleft' || key.id === 'shiftright') && virtualShift);

                const isNext = nextTargets.has(key.id) && !isPressed;
                const isHomeDash = key.id === 'f' || key.id === 'j';

                return (
                  <button
                    key={key.id}
                    type="button"
                    tabIndex={-1}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handlePointerDown(key);
                    }}
                    onPointerUp={handlePointerUpOrLeave}
                    onPointerLeave={handlePointerUpOrLeave}
                    onPointerCancel={handlePointerUpOrLeave}
                    style={{
                      flexGrow: key.width,
                      flexBasis: 0,
                      background: isPressed
                        ? 'linear-gradient(180deg, #1f1f24 0%, #17171b 100%)'
                        : isNext
                        ? 'linear-gradient(180deg, #1d1e24 0%, var(--tc-keycap) 100%)'
                        : 'linear-gradient(180deg, #1b1b1f 0%, var(--tc-keycap) 100%)',
                      transform: isPressed ? 'translateY(2.5px)' : 'translateY(0px)',
                      boxShadow: isPressed
                        ? '0 0.5px 0 #050507, inset 0 1px 0 rgba(255, 255, 255, 0.16), 0 0 10px rgba(255, 255, 255, 0.06)'
                        : isNext
                        ? '0 3px 0 #050507, inset 0 1px 0 rgba(242, 163, 58, 0.28), 0 0 0 1px rgba(242, 163, 58, 0.52)'
                        : '0 3px 0 #050507, inset 0 1px 0 rgba(255, 255, 255, 0.08)',
                    }}
                    className={`relative h-8 sm:h-10 md:h-11 rounded-[5px] sm:rounded-[7px] border border-white/[0.06] flex flex-col justify-between px-1 sm:px-1.5 py-0.5 sm:py-1 transition-[transform,box-shadow,background] duration-75 motion-reduce:transition-none cursor-pointer focus:outline-none ${
                      key.alignLeft ? 'items-start' : 'items-center'
                    }`}
                    aria-label={key.label || key.code}
                  >
                    {/* Keycap Legends */}
                    {key.sub ? (
                      <div className="w-full h-full flex flex-col justify-between items-start pl-0.5">
                        <span
                          className="text-[7px] sm:text-[8px] leading-none font-normal"
                          style={{
                            fontFamily: 'var(--font-jetbrains-mono), monospace',
                            color: isNext ? 'var(--tc-accent)' : 'var(--tc-muted)',
                          }}
                        >
                          {key.sub}
                        </span>
                        <span
                          className="text-[9px] sm:text-[11px] leading-none font-medium"
                          style={{
                            fontFamily: 'var(--font-jetbrains-mono), monospace',
                            color: isPressed || isNext ? 'var(--tc-text)' : '#d4d4d8',
                          }}
                        >
                          {key.label}
                        </span>
                      </div>
                    ) : (
                      <div
                        className={`w-full h-full flex items-center ${
                          key.alignLeft ? 'justify-start pl-0.5 sm:pl-1' : 'justify-center'
                        }`}
                      >
                        <span
                          className={`${
                            key.weight === 'mod' || key.weight === 'enter' || key.weight === 'backspace'
                              ? 'text-[8px] sm:text-[10px] tracking-tight'
                              : 'text-[10px] sm:text-[12px]'
                          } leading-none font-medium`}
                          style={{
                            fontFamily: 'var(--font-jetbrains-mono), monospace',
                            color:
                              isPressed || isNext
                                ? 'var(--tc-text)'
                                : key.weight === 'mod'
                                ? 'var(--tc-muted)'
                                : '#d4d4d8',
                          }}
                        >
                          {key.label}
                        </span>
                      </div>
                    )}

                    {/* Subtle F / J tactile homing scoop bars */}
                    {isHomeDash && (
                      <span
                        className="absolute bottom-[3px] left-1/2 -translate-x-1/2 w-2 sm:w-2.5 h-[1px] rounded-full opacity-45"
                        style={{ backgroundColor: 'var(--tc-muted)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
