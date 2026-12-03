'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type CharacterState =
  | 'idle'
  | 'curious'
  | 'thinking'
  | 'speaking'
  | 'celebrating';

export interface CharacterFocusTarget {
  /** Normalized horizontal screen focus [-1..1] (-1 = far left panel, +1 = far right) */
  x: number;
  /** Normalized vertical screen focus [-1..1] (-1 = bottom, +1 = top) */
  y: number;
}

export interface CharacterStateSnapshot {
  state: CharacterState;
  focusTarget: CharacterFocusTarget | null;
  speechEnergy: number;
}

/**
 * Central single-source-of-truth state controller synchronizing React UI,
 * chat lifecycle, guided introduction narration, and Three.js animation loop.
 */
export function useCharacterStateController() {
  const [state, setState] = useState<CharacterState>('idle');
  const [focusTarget, setFocusTarget] = useState<CharacterFocusTarget | null>(null);

  // Ref snapshot read directly at 60fps inside Three.js rAF without re-binding callbacks
  const snapshotRef = useRef<CharacterStateSnapshot>({
    state: 'idle',
    focusTarget: null,
    speechEnergy: 0,
  });

  const celebrateTimerRef = useRef<number | null>(null);

  const clearCelebrateTimer = useCallback(() => {
    if (celebrateTimerRef.current !== null) {
      window.clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearCelebrateTimer, [clearCelebrateTimer]);

  const setCharacterState = useCallback(
    (next: CharacterState, target: CharacterFocusTarget | null = null) => {
      clearCelebrateTimer();
      snapshotRef.current.state = next;
      snapshotRef.current.focusTarget = target;
      setState(next);
      setFocusTarget(target);
    },
    [clearCelebrateTimer]
  );

  const enterCurious = useCallback((target: CharacterFocusTarget) => {
    // Do not interrupt active thinking, speaking, or celebrating animations
    const cur = snapshotRef.current.state;
    if (cur === 'thinking' || cur === 'speaking' || cur === 'celebrating') return;
    snapshotRef.current.state = 'curious';
    snapshotRef.current.focusTarget = target;
    setState('curious');
    setFocusTarget(target);
  }, []);

  const exitCurious = useCallback(() => {
    if (snapshotRef.current.state !== 'curious') return;
    snapshotRef.current.state = 'idle';
    snapshotRef.current.focusTarget = null;
    setState('idle');
    setFocusTarget(null);
  }, []);

  const startThinking = useCallback(() => {
    setCharacterState('thinking', null);
  }, [setCharacterState]);

  const finishThinking = useCallback(
    (shouldSpeak = false) => {
      if (snapshotRef.current.state !== 'thinking') return;
      setCharacterState(shouldSpeak ? 'speaking' : 'idle', null);
    },
    [setCharacterState]
  );

  const startSpeaking = useCallback(() => {
    setCharacterState('speaking', null);
  }, [setCharacterState]);

  const stopSpeaking = useCallback(() => {
    snapshotRef.current.speechEnergy = 0;
    if (snapshotRef.current.state === 'speaking') {
      setCharacterState('idle', null);
    }
  }, [setCharacterState]);

  const triggerCelebrating = useCallback(
    (durationMs = 1150, returnTo: CharacterState = 'idle') => {
      clearCelebrateTimer();
      snapshotRef.current.state = 'celebrating';
      snapshotRef.current.focusTarget = null;
      setState('celebrating');
      setFocusTarget(null);

      celebrateTimerRef.current = window.setTimeout(() => {
        celebrateTimerRef.current = null;
        if (snapshotRef.current.state === 'celebrating') {
          snapshotRef.current.state = returnTo;
          setState(returnTo);
        }
      }, durationMs);
    },
    [clearCelebrateTimer]
  );

  const setSpeechEnergy = useCallback((energy: number) => {
    snapshotRef.current.speechEnergy = Math.max(0, Math.min(1, energy));
  }, []);

  return {
    state,
    focusTarget,
    snapshotRef,
    setCharacterState,
    enterCurious,
    exitCurious,
    startThinking,
    finishThinking,
    startSpeaking,
    stopSpeaking,
    triggerCelebrating,
    setSpeechEnergy,
  };
}

/**
 * Converts a hovered DOM element's client bounding box into normalized [-1, 1] viewport focus coords.
 */
export function getElementFocusTarget(el: HTMLElement): CharacterFocusTarget {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const w = Math.max(window.innerWidth, 1);
  const h = Math.max(window.innerHeight, 1);
  return {
    x: Math.max(-1, Math.min(1, (cx / w) * 2 - 1)),
    y: Math.max(-1, Math.min(1, -((cy / h) * 2 - 1))),
  };
}
