'use client';

import Cube from 'cubejs';

let isSolverInitialized = false;
let initPromise: Promise<void> | null = null;

export async function initCubeSolver(): Promise<void> {
  if (isSolverInitialized) return;
  if (initPromise) return initPromise;

  initPromise = new Promise<void>((resolve) => {
    // Run in microtask or requestIdleCallback to not block initial render
    setTimeout(() => {
      try {
        Cube.initSolver();
        isSolverInitialized = true;
      } catch (err) {
        console.warn('Failed to initialize Cube solver:', err);
      }
      resolve();
    }, 50);
  });

  return initPromise;
}

export function generateWcaScramble(length = 20): string[] {
  const faces = ['U', 'D', 'L', 'R', 'F', 'B'];
  const modifiers = ['', "'", '2'];
  const scramble: string[] = [];
  let lastFace = '';
  let secondLastFace = '';

  const opposite: Record<string, string> = {
    U: 'D',
    D: 'U',
    L: 'R',
    R: 'L',
    F: 'B',
    B: 'F',
  };

  while (scramble.length < length) {
    const face = faces[Math.floor(Math.random() * faces.length)];
    if (face === lastFace) continue;
    if (face === secondLastFace && lastFace === opposite[face]) continue;

    const mod = modifiers[Math.floor(Math.random() * modifiers.length)];
    scramble.push(face + mod);
    secondLastFace = lastFace;
    lastFace = face;
  }

  return scramble;
}

export function invertMove(move: string): string {
  if (move.endsWith("'")) return move.slice(0, -1);
  if (move.endsWith('2')) return move;
  return move + "'";
}

export function invertAlgorithm(moves: string[]): string[] {
  return [...moves].reverse().map(invertMove);
}

export function solveFromFaceletString(faceletStr: string): string[] {
  try {
    if (!isSolverInitialized) {
      Cube.initSolver();
      isSolverInitialized = true;
    }
    const cube = Cube.fromString(faceletStr);
    if (cube.isSolved()) return [];
    const solutionStr = cube.solve();
    if (!solutionStr || solutionStr.trim() === '') return [];
    return solutionStr.trim().split(/\s+/).filter(Boolean);
  } catch (err) {
    console.error('Error solving cube from facelet string:', err);
    return [];
  }
}

export function isCubeSolved(faceletStr: string): boolean {
  if (faceletStr.length !== 54) return false;
  // In a solved cube, every face of 9 characters must have the exact same character
  for (let i = 0; i < 54; i += 9) {
    const faceChar = faceletStr[i];
    for (let j = 1; j < 9; j++) {
      if (faceletStr[i + j] !== faceChar) return false;
    }
  }
  return true;
}
