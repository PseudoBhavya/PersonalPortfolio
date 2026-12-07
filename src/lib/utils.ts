import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const SELECT_SOUND_URL = "/assets/sounds/select-tactile.wav";

let sharedClickCtx: AudioContext | null = null;
let decodedClickBuffer: AudioBuffer | null = null;
let clickFetchPromise: Promise<AudioBuffer | null> | null = null;
let lastClickMs = 0;

function ensureClickAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedClickCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    sharedClickCtx = new AudioCtx();
  }
  if (sharedClickCtx.state === "suspended") {
    sharedClickCtx.resume().catch(() => {});
  }
  return sharedClickCtx;
}

function preloadClickBuffer(ctx: AudioContext): Promise<AudioBuffer | null> {
  if (decodedClickBuffer) return Promise.resolve(decodedClickBuffer);
  if (!clickFetchPromise) {
    clickFetchPromise = fetch(SELECT_SOUND_URL)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error("Audio fetch failed"))))
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        decodedClickBuffer = decoded;
        return decoded;
      })
      .catch(() => null);
  }
  return clickFetchPromise;
}

/**
 * Plays a warm mechanical tactile select click with zero-latency Web Audio buffering
 * and an HTMLAudio fallback when Web Audio hasn't warmed yet.
 */
export function playSoftClickSound(volume = 0.4, subtlePitchVariance = true): void {
  if (typeof window === "undefined") return;
  const now = performance.now();
  if (now - lastClickMs < 32) return;
  lastClickMs = now;

  const clampedVol = Math.min(Math.max(volume, 0), 1);

  try {
    const ctx = ensureClickAudioContext();
    if (ctx) {
      if (decodedClickBuffer) {
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = decodedClickBuffer;
        if (subtlePitchVariance) {
          src.playbackRate.value = 0.97 + Math.random() * 0.06;
        }
        gain.gain.value = clampedVol;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        return;
      }
      void preloadClickBuffer(ctx);
    }

    const audio = new Audio(SELECT_SOUND_URL);
    audio.volume = clampedVol;
    audio.play().catch(() => {});
  } catch {}
}
