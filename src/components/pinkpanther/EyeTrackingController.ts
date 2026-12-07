import type {
  CharacterControllerSnapshot,
  ScreenLookCoordinate,
} from './CharacterInteractionController';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export interface EyeTrackingState {
  pointerNormX: number;
  pointerNormY: number;
  prevPointerNormX: number;
  prevPointerNormY: number;
  lastMoveAt: number;
  /** Instantaneous cursor velocity spike [0..1]; causes brief natural lag on fast flicks */
  fastMoveLagFactor: number;
  smoothGazeX: number;
  smoothGazeY: number;
  hasPointer: boolean;
}

export function createEyeTrackingState(): EyeTrackingState {
  return {
    pointerNormX: -0.1,
    pointerNormY: 0.02,
    prevPointerNormX: -0.1,
    prevPointerNormY: 0.02,
    lastMoveAt: 0,
    fastMoveLagFactor: 0,
    smoothGazeX: -0.1,
    smoothGazeY: 0.02,
    hasPointer: false,
  };
}

/**
 * Updates cursor normalized direction relative to Pink Panther's resting face position
 * and tracks fast cursor flicks to produce natural brief lag + smooth catch-up.
 */
export function recordPointerMovement(
  tracker: EyeTrackingState,
  clientX: number,
  clientY: number,
  viewportW: number,
  viewportH: number,
  nowMs: number
): void {
  const isDesktop = viewportW >= 1024;
  // Screen anchor aligned with Pink Panther's face center (~70% X desktop, upper middle Y)
  const anchorX = viewportW * (isDesktop ? 0.7 : 0.5);
  const anchorY = viewportH * (isDesktop ? 0.48 : 0.25);

  const normX = clamp((clientX - anchorX) / Math.max(viewportW * 0.52, 1), -1, 1);
  const normY = clamp(-(clientY - anchorY) / Math.max(viewportH * 0.48, 1), -1, 1);

  const elapsedMs = Math.max(nowMs - tracker.lastMoveAt, 8);
  const moveDist = Math.hypot(normX - tracker.prevPointerNormX, normY - tracker.prevPointerNormY);
  const velocity = (moveDist / elapsedMs) * 1000; // normalized units per second

  // High velocity creates transient eye lag that catches up cleanly over ~250ms
  if (velocity > 1.8) {
    tracker.fastMoveLagFactor = Math.min(1, tracker.fastMoveLagFactor + Math.min(0.65, velocity * 0.14));
  }

  tracker.prevPointerNormX = tracker.pointerNormX;
  tracker.prevPointerNormY = tracker.pointerNormY;
  tracker.pointerNormX = normX;
  tracker.pointerNormY = normY;
  tracker.lastMoveAt = nowMs;
  tracker.hasPointer = true;
}

/**
 * Computes socket-clamped eye iris yaw & pitch angles in radians cleanly inside eye sockets.
 */
export function computeEyeGazeAngles(
  tracker: EyeTrackingState,
  snapshot: CharacterControllerSnapshot,
  longIdleWander: ScreenLookCoordinate | null,
  dt: number,
  elapsed: number,
  nowMs: number,
  reducedMotion: boolean
): {
  irisYaw: number;
  irisPitch: number;
  subtleCursorX: number;
  subtleCursorY: number;
} {
  if (reducedMotion) {
    tracker.smoothGazeX = 0;
    tracker.smoothGazeY = 0;
    return { irisYaw: 0, irisPitch: 0, subtleCursorX: 0, subtleCursorY: 0 };
  }

  tracker.fastMoveLagFactor = damp(tracker.fastMoveLagFactor, 0, 5.2, dt);

  const { state, contextualTarget, directVisitorEyeContact } = snapshot;

  // Map normalized [-1..1] screen coords -> character-relative look vector
  const toRelativeX = (screenX: number) => clamp(screenX - 0.34, -1, 1);

  let targetX = 0;
  let targetY = 0;

  if (state === 'footballCelebration') {
    // Follow the 5-second football juggle rhythm cleanly with eyes
    const ageSec = Math.max(0, (nowMs - snapshot.stateEnteredAt) / 1000);
    if (ageSec < 0.45) {
      targetX = 0.35;
      targetY = 0.45;
    } else if (ageSec < 4.55) {
      const juggleT = (ageSec - 0.45) / 0.68;
      const bounceH = Math.abs(Math.sin(juggleT * Math.PI));
      targetX = Math.sin(juggleT * Math.PI * 0.5) * 0.24;
      targetY = 0.26 + bounceH * 0.52;
    } else {
      targetX = 0.14;
      targetY = 0.12;
    }
  } else if (state === 'thinking') {
    // Fixed thoughtful upward glance (pauses cursor tracking while thinking)
    targetX = -0.32 + Math.sin(elapsed * 0.75) * 0.08;
    targetY = 0.42 + Math.cos(elapsed * 0.55) * 0.04;
  } else if (state === 'confused') {
    // Shifting sideways glance for puzzled expression
    targetX = 0.36 * Math.sin(elapsed * 1.4 + 0.5);
    targetY = -0.06;
  } else if (directVisitorEyeContact || state === 'greeting' || state === 'responding' || state === 'approving' || state === 'proud' || state === 'surprised') {
    // Look straight toward the visitor cleanly
    targetX = 0.08 + Math.sin(elapsed * 0.9) * 0.03;
    targetY = 0.04;
  } else if (contextualTarget) {
    // Directional glance toward hovered suggested question, chat input, project card, or link
    targetX = toRelativeX(contextualTarget.x);
    targetY = clamp(contextualTarget.y * 0.72, -0.8, 0.8);

    // Subtle scan micro-motion while actively typing
    if (state === 'typing') {
      const typingRecent = nowMs - snapshot.typingPulseAt < 500;
      targetX += typingRecent ? Math.sin(elapsed * 5.2) * 0.06 : 0;
      targetY -= 0.04;
    }
  } else if (longIdleWander) {
    // Long-idle ambient exploration when visitor has paused input
    targetX = longIdleWander.x;
    targetY = longIdleWander.y;
  } else if (tracker.hasPointer) {
    // Direct smooth cursor following with natural resting feel near the character
    targetX = tracker.pointerNormX;
    targetY = tracker.pointerNormY;
  } else {
    // Default eye contact toward visitor with gentle micro-saccades
    targetX = -0.08 + Math.sin(elapsed * 0.55) * 0.05;
    targetY = 0.03 + Math.cos(elapsed * 0.42) * 0.03;
  }

  // Slight intentional tracking delay & extra lag on fast cursor flicks
  const baseFollowSpeed =
    state === 'curious' || state === 'typing'
      ? 8.5
      : state === 'thinking'
        ? 4.0
        : 6.2 * (1 - tracker.fastMoveLagFactor * 0.62);

  tracker.smoothGazeX = damp(tracker.smoothGazeX, targetX, baseFollowSpeed, dt);
  tracker.smoothGazeY = damp(tracker.smoothGazeY, targetY, baseFollowSpeed, dt);

  // Socket-safe rotation limits so the front hemisphere iris stays sealed behind the lid rim
  const irisYaw = clamp(tracker.smoothGazeX * 0.21, -0.22, 0.22);
  const irisPitch = clamp(-tracker.smoothGazeY * 0.14, -0.15, 0.16);

  return {
    irisYaw,
    irisPitch,
    subtleCursorX: tracker.smoothGazeX,
    subtleCursorY: tracker.smoothGazeY,
  };
}
