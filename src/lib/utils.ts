import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Plays the subtle tactile UI click sound without breaking when audio playback is blocked.
 */
export function playSoftClickSound(volume = 0.4): void {
  try {
    const audio = new Audio("/assets/sounds/click-soft.mp3");
    audio.volume = volume;
    audio.play().catch(() => {});
  } catch {}
}
