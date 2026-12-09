import * as THREE from 'three';
import type { PinkPantherRig } from './PinkPantherModel';

export const PINKY_ANIMATION_KEYS = [
  'Idle',
  'Dance',
  'Arms folded',
  'Talking',
  'Nodding yes',
  'Shaking head no',
  'Death 3',
  'Hit 2',
  'Look around',
  'Standing',
  'Bow',
  'Laugh 2',
  'Peek',
] as const;

export type PinkyAnimationKey = (typeof PINKY_ANIMATION_KEYS)[number];

/** Continuous states loop smoothly; one-shot reactions play once and clamp until returning to Idle */
const CONTINUOUS_KEYS = new Set<PinkyAnimationKey>([
  'Idle',
  'Dance',
  'Arms folded',
  'Talking',
  'Standing',
]);

export interface ClipPlayOptions {
  /** Fade duration clamped into [0.25, 0.45]s for silky transitions */
  fadeDuration?: number;
  /** Restart one-shot or idle clip from t = 0 if needed */
  forceRestart?: boolean;
  /** Invoked once when a LoopOnce clip hits its final frame naturally */
  onFinished?: () => void;
}

interface BlendEntry {
  key: PinkyAnimationKey;
  action: THREE.AnimationAction;
  weight: number;
  target: number;
  speed: number;
}

function normalizeClipToken(name: string): string {
  return name.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}

function matchClip(clips: THREE.AnimationClip[], key: PinkyAnimationKey): THREE.AnimationClip | null {
  const target = normalizeClipToken(key);
  for (const clip of clips) {
    if (normalizeClipToken(clip.name) === target) return clip;
  }
  for (const clip of clips) {
    const candidate = normalizeClipToken(clip.name);
    if (candidate.includes(target) || target.includes(candidate)) return clip;
  }
  return null;
}

/**
 * Ensures every QuaternionKeyframeTrack within every clip maintains shortest-arc hemisphere
 * continuity frame-to-frame AND shares the same initial hemisphere as the resting Idle clip.
 * Prevents limb flipping / twisting artifacts when crossfading between any two clips.
 */
function prepareShortestPathClips(
  rawClips: THREE.AnimationClip[]
): Map<PinkyAnimationKey, THREE.AnimationClip> {
  const matched = new Map<PinkyAnimationKey, THREE.AnimationClip>();
  const idleRefQuats = new Map<string, [number, number, number, number]>();

  // Match clips and clone tracks so cached GLTF originals are never mutated
  for (const key of PINKY_ANIMATION_KEYS) {
    const src = matchClip(rawClips, key);
    if (!src) continue;
    const cloned = src.clone();

    // First fix consecutive quaternion sign flips inside each clip track
    for (const track of cloned.tracks) {
      if (!(track instanceof THREE.QuaternionKeyframeTrack)) continue;
      const v = track.values;
      for (let i = 4; i + 3 < v.length; i += 4) {
        const dot =
          v[i - 4] * v[i] +
          v[i - 3] * v[i + 1] +
          v[i - 2] * v[i + 2] +
          v[i - 1] * v[i + 3];
        if (dot < 0) {
          v[i] = -v[i];
          v[i + 1] = -v[i + 1];
          v[i + 2] = -v[i + 2];
          v[i + 3] = -v[i + 3];
        }
      }
    }

    matched.set(key, cloned);
  }

  // Capture Idle's frame-0 quaternion hemisphere for every bone track
  const idleClip = matched.get('Idle');
  if (idleClip) {
    for (const track of idleClip.tracks) {
      if (track instanceof THREE.QuaternionKeyframeTrack && track.values.length >= 4) {
        idleRefQuats.set(track.name, [
          track.values[0],
          track.values[1],
          track.values[2],
          track.values[3],
        ]);
      }
    }
  }

  // Align every other clip's track hemisphere to match Idle's frame-0 hemisphere
  for (const [key, clip] of matched) {
    if (key === 'Idle') continue;
    for (const track of clip.tracks) {
      if (!(track instanceof THREE.QuaternionKeyframeTrack) || track.values.length < 4) continue;
      const ref = idleRefQuats.get(track.name);
      if (!ref) continue;
      const v = track.values;
      const dot = ref[0] * v[0] + ref[1] * v[1] + ref[2] * v[2] + ref[3] * v[3];
      if (dot < 0) {
        for (let i = 0; i < v.length; i++) {
          v[i] = -v[i];
        }
      }
    }
  }

  return matched;
}

/**
 * Custom normalized-weight AnimationMixer engine managing all 13 baked skeletal clips:
 * - Explicit smooth weight ramps (instead of Three's fadeOut which hardcodes 1->0 and pops on interrupts)
 * - Quaternion hemisphere synchronization across all clips to eliminate limb-twisting transitions
 * - Single-sum weight normalization during multi-clip crossfades so posture never collapses
 * - Delta clamping (<= 0.05s) + Hips XZ locking so Pinky stays centered
 */
export class PinkPantherAnimationEngine {
  private readonly mixer: THREE.AnimationMixer;
  private readonly entries = new Map<PinkyAnimationKey, BlendEntry>();
  private readonly clipDurations = new Map<PinkyAnimationKey, number>();
  private readonly rig: PinkPantherRig;
  private readonly handleFinishedBound: (e: { action: THREE.AnimationAction }) => void;

  private activeKey: PinkyAnimationKey | null = null;
  private activeAction: THREE.AnimationAction | null = null;
  private onActiveFinished: (() => void) | null = null;
  private disposed = false;

  constructor(rig: PinkPantherRig) {
    this.rig = rig;
    this.mixer = new THREE.AnimationMixer(rig.modelRoot);

    const preparedClips = prepareShortestPathClips(rig.clips);
    for (const [key, clip] of preparedClips) {
      const action = this.mixer.clipAction(clip);
      const isContinuous = CONTINUOUS_KEYS.has(key);
      action.setLoop(
        isContinuous ? THREE.LoopRepeat : THREE.LoopOnce,
        isContinuous ? Infinity : 1
      );
      action.clampWhenFinished = !isContinuous;
      action.enabled = false;
      action.setEffectiveWeight(0);

      this.entries.set(key, {
        key,
        action,
        weight: 0,
        target: 0,
        speed: 3.0,
      });
      this.clipDurations.set(key, clip.duration);
    }

    this.handleFinishedBound = (event) => {
      if (this.disposed) return;
      if (event.action === this.activeAction && this.onActiveFinished) {
        const cb = this.onActiveFinished;
        this.onActiveFinished = null;
        cb();
      }
    };
    this.mixer.addEventListener('finished', this.handleFinishedBound);

    // Initialize resting Idle pose cleanly at full weight
    const idleEntry = this.entries.get('Idle');
    if (idleEntry) {
      idleEntry.weight = 1;
      idleEntry.target = 1;
      idleEntry.action.enabled = true;
      idleEntry.action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      this.activeKey = 'Idle';
      this.activeAction = idleEntry.action;
      this.mixer.update(0.016);
      this.lockHipsXZ();
    }
  }

  public getActiveKey(): PinkyAnimationKey | null {
    return this.activeKey;
  }

  public getClipDurationSec(key: PinkyAnimationKey): number {
    return this.clipDurations.get(key) ?? 2.5;
  }

  public play(requestedKey: PinkyAnimationKey, options: ClipPlayOptions = {}): void {
    if (this.disposed) return;

    const targetKey: PinkyAnimationKey = this.entries.has(requestedKey) ? requestedKey : 'Idle';
    const nextEntry = this.entries.get(targetKey);
    if (!nextEntry) return;

    const isAlreadyActive = this.activeKey === targetKey;
    const isOneShot = !CONTINUOUS_KEYS.has(targetKey);

    if (isAlreadyActive && (!options.forceRestart || !isOneShot)) {
      this.onActiveFinished = options.onFinished ?? null;
      return;
    }

    const fadeSec = Math.min(0.45, Math.max(0.25, options.fadeDuration ?? 0.34));
    const speed = 1 / fadeSec;

    // Schedule all other clips to smoothly fade down from their ACTUAL current weight (zero pops)
    for (const entry of this.entries.values()) {
      if (entry.key === targetKey) continue;
      entry.target = 0;
      entry.speed = speed;
    }

    const nextAction = nextEntry.action;
    nextAction.enabled = true;
    nextAction.paused = false;
    nextAction.setLoop(
      CONTINUOUS_KEYS.has(targetKey) ? THREE.LoopRepeat : THREE.LoopOnce,
      CONTINUOUS_KEYS.has(targetKey) ? Infinity : 1
    );
    nextAction.clampWhenFinished = !CONTINUOUS_KEYS.has(targetKey);

    // Only reset playback cursor when inactive or finished, avoiding any mid-clip frame-0 snap
    if (nextEntry.weight < 0.02 || nextAction.paused) {
      nextAction.reset();
    }
    nextAction.setEffectiveTimeScale(1);
    nextAction.play();

    nextEntry.target = 1;
    nextEntry.speed = speed;
    // Kick tiny epsilon so the mixer evaluates this track right away without a 1-frame snap
    if (nextEntry.weight <= 0) {
      nextEntry.weight = 0.001;
    }

    this.activeKey = targetKey;
    this.activeAction = nextAction;
    this.onActiveFinished = options.onFinished ?? null;
  }

  public update(rawDeltaSec: number, reducedMotion: boolean): void {
    if (this.disposed) return;

    const dt = Math.min(Math.max(rawDeltaSec, 0), 0.05);
    const stepDt = dt;

    // 1. Advance every clip's blend weight smoothly toward its target
    let totalWeight = 0;
    for (const entry of this.entries.values()) {
      if (entry.weight !== entry.target) {
        const diff = entry.target - entry.weight;
        const maxStep = entry.speed * stepDt;
        if (Math.abs(diff) <= maxStep) {
          entry.weight = entry.target;
        } else {
          entry.weight += Math.sign(diff) * maxStep;
        }
      }

      if (entry.weight <= 0.0005 && entry.target === 0) {
        entry.weight = 0;
        if (entry.action.enabled) {
          entry.action.stop();
          entry.action.enabled = false;
          entry.action.setEffectiveWeight(0);
        }
      } else {
        totalWeight += entry.weight;
      }
    }

    // 2. Normalize active weights so bone transforms always sum to 1.0 during any crossfade
    if (totalWeight > 0.0001) {
      const inv = 1 / totalWeight;
      for (const entry of this.entries.values()) {
        if (entry.weight > 0) {
          entry.action.setEffectiveWeight(entry.weight * inv);
        }
      }
    }

    // 3. Advance AnimationMixer safely with clamped delta & lock Hips XZ center
    const animDt = reducedMotion ? dt * 0.25 : dt;
    this.mixer.update(animDt);
    this.lockHipsXZ();
  }

  private lockHipsXZ(): void {
    const hips = this.rig.hipsBone;
    if (!hips) return;
    hips.position.x = this.rig.restHipsPos.x;
    hips.position.z = this.rig.restHipsPos.z;
    // Clamp vertical Hips motion around rest so every clip stays strictly framed chest-up:
    // legs never enter the bottom edge and ears never clip the top edge.
    if (this.activeKey !== 'Death 3') {
      const minHipsY = this.rig.restHipsPos.y - 0.02;
      const maxHipsY = this.rig.restHipsPos.y + 0.03;
      if (hips.position.y < minHipsY) {
        hips.position.y = minHipsY;
      } else if (hips.position.y > maxHipsY) {
        hips.position.y = maxHipsY;
      }
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.onActiveFinished = null;
    this.mixer.removeEventListener('finished', this.handleFinishedBound);
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.rig.modelRoot);
    this.entries.clear();
  }
}
