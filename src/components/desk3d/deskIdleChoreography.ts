import { animate, motionValue, type AnimationPlaybackControls, type MotionValue } from 'framer-motion';
import type { Desk3DObjectId } from './deskSceneConfig';

export interface ObjectIdleMotionChannel {
  x: MotionValue<number>;
  y: MotionValue<number>;
  rx: MotionValue<number>;
  ry: MotionValue<number>;
  rz: MotionValue<number>;
  sy: MotionValue<number>;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const EASE_IN_OUT: [number, number, number, number] = [0.77, 0, 0.175, 1];

/**
 * Coordinates physical attention-loop motions across 3D tabletop objects using Framer Motion
 * while the user rests on the desk overview before clicking an object.
 * Strictly transform-based (zero glow, emissive pulsing, or glitter particles).
 */
export class DeskIdleChoreographer {
  private readonly channels = new Map<Desk3DObjectId, ObjectIdleMotionChannel>();
  private readonly activeAnimations = new Set<AnimationPlaybackControls>();
  private readonly pendingTimers = new Set<ReturnType<typeof setTimeout>>();

  private running = false;
  private paused = false;
  private reducedMotion = false;
  private cycleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(ids: Desk3DObjectId[], reducedMotion = false) {
    this.reducedMotion = reducedMotion;
    for (const id of ids) {
      this.channels.set(id, {
        x: motionValue(0),
        y: motionValue(0),
        rx: motionValue(0),
        ry: motionValue(0),
        rz: motionValue(0),
        sy: motionValue(1),
      });
    }
  }

  getChannel(id: Desk3DObjectId): ObjectIdleMotionChannel | undefined {
    return this.channels.get(id);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) {
      this.resetAllToRest();
    }
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      this.clearScheduledBeats();
      this.settleAllSmoothly();
    } else if (this.running && !this.reducedMotion) {
      this.scheduleNextCycle(1100);
    }
  }

  start(initialDelayMs = 1500): void {
    if (this.running) return;
    this.running = true;
    if (!this.paused && !this.reducedMotion) {
      this.scheduleNextCycle(initialDelayMs);
    }
  }

  dispose(): void {
    this.running = false;
    this.clearScheduledBeats();
    this.stopActiveAnimations();
  }

  private clearScheduledBeats(): void {
    if (this.cycleTimer !== null) {
      clearTimeout(this.cycleTimer);
      this.cycleTimer = null;
    }
    for (const t of this.pendingTimers) {
      clearTimeout(t);
    }
    this.pendingTimers.clear();
  }

  private stopActiveAnimations(): void {
    for (const ctrl of this.activeAnimations) {
      ctrl.stop();
    }
    this.activeAnimations.clear();
  }

  private resetAllToRest(): void {
    this.clearScheduledBeats();
    this.stopActiveAnimations();
    for (const ch of this.channels.values()) {
      ch.x.set(0);
      ch.y.set(0);
      ch.rx.set(0);
      ch.ry.set(0);
      ch.rz.set(0);
      ch.sy.set(1);
    }
  }

  private settleAllSmoothly(): void {
    this.stopActiveAnimations();
    for (const ch of this.channels.values()) {
      this.track(animate(ch.x, 0, { duration: 0.22, ease: EASE_OUT }));
      this.track(animate(ch.y, 0, { duration: 0.22, ease: EASE_OUT }));
      this.track(animate(ch.rx, 0, { duration: 0.22, ease: EASE_OUT }));
      this.track(animate(ch.ry, 0, { duration: 0.22, ease: EASE_OUT }));
      this.track(animate(ch.rz, 0, { duration: 0.22, ease: EASE_OUT }));
      this.track(animate(ch.sy, 1, { duration: 0.22, ease: EASE_OUT }));
    }
  }

  private track(ctrl: AnimationPlaybackControls): AnimationPlaybackControls {
    this.activeAnimations.add(ctrl);
    void ctrl.finished?.then(() => {
      this.activeAnimations.delete(ctrl);
    });
    return ctrl;
  }

  private scheduleBeat(delayMs: number, fn: () => void): void {
    const t = setTimeout(() => {
      this.pendingTimers.delete(t);
      if (!this.running || this.paused || this.reducedMotion) return;
      fn();
    }, delayMs);
    this.pendingTimers.add(t);
  }

  private scheduleNextCycle(delayMs: number): void {
    if (this.cycleTimer !== null) clearTimeout(this.cycleTimer);
    this.cycleTimer = setTimeout(() => {
      this.cycleTimer = null;
      if (!this.running || this.paused || this.reducedMotion) return;
      this.runWave();
      this.scheduleNextCycle(4100);
    }, delayMs);
  }

  private pulseValue(
    mv: MotionValue<number>,
    keyframes: number[],
    duration: number,
    ease: [number, number, number, number] = EASE_OUT
  ): void {
    this.track(animate(mv, keyframes, { duration, ease }));
  }

  private runWave(): void {
    // Beat 1: Playful left-center cluster (Rubik's Cube -> Controller -> Keyboard)
    const cube = this.channels.get('rubiks-cube');
    if (cube) {
      this.pulseValue(cube.y, [0, 0.017, 0.002, 0], 0.78);
      this.pulseValue(cube.rz, [0, 0.11, -0.075, 0], 0.78, EASE_IN_OUT);
      this.pulseValue(cube.ry, [0, 0.3, 0], 0.82, EASE_IN_OUT);
    }

    this.scheduleBeat(110, () => {
      const controller = this.channels.get('controller');
      if (!controller) return;
      this.pulseValue(controller.y, [0, 0.012, 0], 0.72);
      this.pulseValue(controller.rz, [0, -0.075, 0.055, 0], 0.74, EASE_IN_OUT);
      this.pulseValue(controller.rx, [0, -0.06, 0], 0.72);
    });

    this.scheduleBeat(210, () => {
      const keyboard = this.channels.get('keyboard');
      if (!keyboard) return;
      this.pulseValue(keyboard.y, [0, 0.0055, 0], 0.54);
      this.pulseValue(keyboard.rx, [0, -0.025, 0], 0.54);
    });

    // Beat 2: Audio groove (Headphones swivel + synchronized Studio Speakers & ECHO acoustic bounce)
    this.scheduleBeat(920, () => {
      const headphones = this.channels.get('headphones');
      if (headphones) {
        this.pulseValue(headphones.y, [0, 0.0065, 0], 0.76);
        this.pulseValue(headphones.ry, [0, 0.11, -0.085, 0], 0.78, EASE_IN_OUT);
        this.pulseValue(headphones.rz, [0, 0.036, -0.024, 0], 0.76, EASE_IN_OUT);
      }

      const leftSpk = this.channels.get('speaker-left');
      const rightSpk = this.channels.get('speaker-right');
      for (const spk of [leftSpk, rightSpk]) {
        if (!spk) continue;
        this.pulseValue(spk.sy, [1, 1.038, 0.985, 1.028, 1], 0.58);
        this.pulseValue(spk.y, [0, 0.0038, 0, 0.0026, 0], 0.58);
      }
    });

    this.scheduleBeat(1040, () => {
      const echo = this.channels.get('echo');
      if (!echo) return;
      this.pulseValue(echo.sy, [1, 1.032, 1], 0.48);
      this.pulseValue(echo.y, [0, 0.003, 0], 0.48);
    });

    // Beat 3: Right-mid productivity sweep (iPhone haptic rock -> Mouse cursor sweep -> Notebook -> MacBook)
    this.scheduleBeat(1860, () => {
      const phone = this.channels.get('phone');
      if (!phone) return;
      this.pulseValue(phone.y, [0, 0.009, 0], 0.68);
      this.pulseValue(phone.rz, [0, -0.075, 0.075, -0.05, 0.04, 0], 0.68, EASE_IN_OUT);
    });

    this.scheduleBeat(1970, () => {
      const mouse = this.channels.get('mouse');
      if (!mouse) return;
      this.pulseValue(mouse.x, [0, 0.0085, -0.005, 0], 0.64, EASE_IN_OUT);
      this.pulseValue(mouse.ry, [0, -0.095, 0.06, 0], 0.64, EASE_IN_OUT);
    });

    this.scheduleBeat(2080, () => {
      const notebook = this.channels.get('notebook');
      if (!notebook) return;
      this.pulseValue(notebook.y, [0, 0.0075, 0], 0.66);
      this.pulseValue(notebook.rx, [0, -0.045, 0], 0.66);
    });

    this.scheduleBeat(2160, () => {
      const laptop = this.channels.get('profile');
      if (!laptop) return;
      this.pulseValue(laptop.y, [0, 0.0045, 0], 0.62);
      this.pulseValue(laptop.rx, [0, -0.025, 0], 0.62);
    });
  }
}
