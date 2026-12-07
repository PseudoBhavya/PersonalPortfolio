import type { CharacterControllerSnapshot } from './CharacterInteractionController';
import { clamp } from './EyeTrackingController';

export interface FacialExpressionTargets {
  lidL: number;
  lidR: number;
  eyeScale: number;
  browLYOffset: number;
  browRYOffset: number;
  browLRotZ: number;
  browRRotZ: number;
}

export interface BlinkState {
  nextBlinkAt: number;
  blinkStartAt: number;
  isBlinking: boolean;
  doubleBlinkQueued: boolean;
}

export function createBlinkState(): BlinkState {
  return {
    nextBlinkAt: 2.4,
    blinkStartAt: -1,
    isBlinking: false,
    doubleBlinkQueued: false,
  };
}

/**
 * Evaluates smooth natural upper-eyelid blink curve [0 = open, 1 = closed]
 * using the spherical pink eyelid domes rather than distorting/squashing the eyeball.
 */
function sampleBlink(
  blink: BlinkState,
  elapsed: number,
  state: CharacterControllerSnapshot['state'],
  reducedMotion: boolean
): number {
  if (reducedMotion) return 0;

  if (!blink.isBlinking && elapsed >= blink.nextBlinkAt) {
    blink.isBlinking = true;
    blink.blinkStartAt = elapsed;
    blink.doubleBlinkQueued = state === 'surprised' || state === 'proud' || Math.random() < 0.14;
  }

  if (!blink.isBlinking) return 0;

  const dur = 0.18;
  const age = elapsed - blink.blinkStartAt;
  if (age >= dur) {
    blink.isBlinking = false;
    if (blink.doubleBlinkQueued) {
      blink.doubleBlinkQueued = false;
      blink.nextBlinkAt = elapsed + 0.12;
    } else {
      const interval =
        state === 'thinking' ? 2.2 + Math.random() * 1.5 : 3.2 + Math.random() * 3.0;
      blink.nextBlinkAt = elapsed + interval;
    }
    return 0;
  }

  const p = age / dur;
  return p < 0.42
    ? Math.sin((p / 0.42) * Math.PI * 0.5)
    : Math.cos(((p - 0.42) / 0.58) * Math.PI * 0.5);
}

/**
 * Evaluates independent left/right eyebrow height/tilt and upper-eyelid pose
 * for every expression preset while keeping bounds completely natural.
 */
export function evaluateFacialExpression(
  snapshot: CharacterControllerSnapshot,
  blink: BlinkState,
  elapsed: number,
  nowMs: number,
  reducedMotion: boolean
): FacialExpressionTargets {
  const { state, speechEnergy, typingPulseAt } = snapshot;

  // Safe open upper eyelids keeping golden irises framed cleanly without rim clipping
  let baseLidL = -0.18;
  let baseLidR = -0.18;
  let eyeScale = 1.0;
  let browLY = 0;
  let browRY = 0;
  let browLZ = 0;
  let browRZ = 0;

  if (!reducedMotion) {
    switch (state) {
      case 'idle':
      case 'cursorTracking': {
        browLY = 0.15 + Math.sin(elapsed * 0.85) * 0.08;
        browRY = 0.05 + Math.sin(elapsed * 0.85) * 0.06;
        break;
      }
      case 'greeting': {
        baseLidL = -0.24;
        baseLidR = -0.24;
        browLY = 0.92;
        browRY = 0.92;
        browLZ = 0.07;
        browRZ = -0.07;
        break;
      }
      case 'curious': {
        baseLidL = -0.26;
        baseLidR = -0.20;
        browLY = 1.05;
        browRY = 0.45;
        browLZ = 0.12;
        browRZ = -0.04;
        break;
      }
      case 'typing': {
        const pulseAge = (nowMs - typingPulseAt) / 1000;
        const tapFlick =
          pulseAge >= 0 && pulseAge < 0.25 ? Math.sin((1 - pulseAge / 0.25) * Math.PI) * 0.26 : 0;
        baseLidL = -0.19;
        baseLidR = -0.19;
        browLY = 0.38 + tapFlick;
        browRY = 0.24 + tapFlick * 0.6;
        browLZ = 0.04;
        break;
      }
      case 'thinking': {
        baseLidL = -0.02;
        baseLidR = -0.12;
        // Asymmetric thinking brow: left raised, right gently furrowed
        browLY = 0.96 + Math.sin(elapsed * 1.5) * 0.12;
        browRY = -0.35;
        browLZ = 0.11;
        browRZ = 0.1;
        break;
      }
      case 'surprised': {
        baseLidL = -0.30;
        baseLidR = -0.30;
        eyeScale = 1.11;
        browLY = 1.3;
        browRY = 1.3;
        browLZ = 0.11;
        browRZ = -0.11;
        break;
      }
      case 'proud': {
        baseLidL = -0.22;
        baseLidR = -0.22;
        browLY = 0.82;
        browRY = 0.82;
        browLZ = -0.05;
        browRZ = 0.05;
        break;
      }
      case 'confused': {
        baseLidL = -0.06;
        baseLidR = -0.24;
        // Opposite asymmetric brow + gaze quirk
        browLY = -0.4;
        browRY = 1.05;
        browLZ = -0.13;
        browRZ = -0.1;
        break;
      }
      case 'responding': {
        baseLidL = -0.22;
        baseLidR = -0.22;
        const cadence = speechEnergy > 0.05 ? speechEnergy : 0.45 + 0.35 * Math.sin(elapsed * 4.5);
        const accent = Math.max(0, Math.sin(elapsed * 3.8)) * (0.4 + cadence * 0.5);
        browLY = 0.45 + accent;
        browRY = 0.4 + accent * 0.85;
        browLZ = 0.05;
        browRZ = -0.05;
        break;
      }
      case 'approving': {
        baseLidL = -0.22;
        baseLidR = -0.22;
        browLY = 0.72;
        browRY = 0.72;
        browLZ = 0.04;
        browRZ = -0.04;
        break;
      }
      case 'introducing': {
        baseLidL = -0.22;
        baseLidR = -0.22;
        const cadence = speechEnergy > 0.05 ? speechEnergy : 0.45 + 0.3 * Math.sin(elapsed * 4.2);
        const accent = Math.max(0, Math.sin(elapsed * 3.5)) * (0.38 + cadence * 0.48);
        browLY = 0.45 + accent;
        browRY = 0.4 + accent * 0.85;
        browLZ = 0.05;
        browRZ = -0.05;
        break;
      }
      case 'footballCelebration': {
        const ageSec = Math.max(0, (nowMs - snapshot.stateEnteredAt) / 1000);
        const juggleBeat = Math.abs(Math.sin(ageSec * 4.6));
        baseLidL = -0.28;
        baseLidR = -0.28;
        eyeScale = ageSec < 0.7 ? 1.08 : 1.04;
        browLY = 0.85 + juggleBeat * 0.38;
        browRY = 0.85 + juggleBeat * 0.38;
        browLZ = 0.08;
        browRZ = -0.08;
        break;
      }
    }
  } else {
    if (state === 'curious' || state === 'surprised') {
      browLY = 0.85;
      browRY = 0.75;
      if (state === 'surprised') eyeScale = 1.08;
    } else if (state === 'thinking' || state === 'confused') {
      browLY = 0.8;
      browRY = -0.28;
    }
  }

  const blinkAmt = sampleBlink(blink, elapsed, state, reducedMotion);
  const closedAngle = 1.38;

  return {
    lidL: clamp(baseLidL + (closedAngle - baseLidL) * blinkAmt, -0.34, 1.42),
    lidR: clamp(baseLidR + (closedAngle - baseLidR) * blinkAmt, -0.34, 1.42),
    eyeScale,
    browLYOffset: clamp(browLY, -0.5, 1.4),
    browRYOffset: clamp(browRY, -0.5, 1.4),
    browLRotZ: clamp(browLZ, -0.18, 0.18),
    browRRotZ: clamp(browRZ, -0.18, 0.18),
  };
}
