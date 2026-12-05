import type { CharacterControllerSnapshot } from './CharacterInteractionController';
import { clamp } from './EyeTrackingController';

export interface FacialExpressionTargets {
  lidL: number;
  lidR: number;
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

  // Baseline open upper eyelids so golden eyeballs & black pupils stay cleanly visible
  let baseLidL = -0.36;
  let baseLidR = -0.36;
  let browLY = 0;
  let browRY = 0;
  let browLZ = 0;
  let browRZ = 0;

  if (!reducedMotion) {
    switch (state) {
      case 'idle':
      case 'cursorTracking': {
        browLY = 0.35 + Math.sin(elapsed * 0.85) * 0.15;
        browRY = 0.1 + Math.sin(elapsed * 0.85) * 0.1;
        break;
      }
      case 'greeting': {
        baseLidL = -0.48;
        baseLidR = -0.48;
        browLY = 1.45;
        browRY = 1.45;
        browLZ = 0.09;
        browRZ = -0.09;
        break;
      }
      case 'curious': {
        baseLidL = -0.52;
        baseLidR = -0.4;
        // Raise both brows with playful asymmetry
        browLY = 1.7;
        browRY = 0.85;
        browLZ = 0.15;
        browRZ = -0.05;
        break;
      }
      case 'typing': {
        const pulseAge = (nowMs - typingPulseAt) / 1000;
        const tapFlick = pulseAge >= 0 && pulseAge < 0.25 ? Math.sin((1 - pulseAge / 0.25) * Math.PI) * 0.45 : 0;
        baseLidL = -0.38;
        baseLidR = -0.38;
        browLY = 0.7 + tapFlick;
        browRY = 0.4 + tapFlick * 0.6;
        browLZ = 0.05;
        break;
      }
      case 'thinking': {
        baseLidL = -0.06;
        baseLidR = -0.22;
        // Classic raised left eyebrow, slightly lowered right brow
        browLY = 1.55 + Math.sin(elapsed * 1.6) * 0.22;
        browRY = -0.55;
        browLZ = 0.14;
        browRZ = 0.12;
        break;
      }
      case 'surprised': {
        baseLidL = -0.62;
        baseLidR = -0.62;
        browLY = 2.35;
        browRY = 2.35;
        browLZ = 0.14;
        browRZ = -0.14;
        break;
      }
      case 'proud': {
        baseLidL = -0.44;
        baseLidR = -0.44;
        browLY = 1.25;
        browRY = 1.25;
        browLZ = -0.06;
        browRZ = 0.06;
        break;
      }
      case 'confused': {
        baseLidL = -0.18;
        baseLidR = -0.46;
        // Asymmetric brow quirk
        browLY = -0.65;
        browRY = 1.6;
        browLZ = -0.16;
        browRZ = -0.12;
        break;
      }
      case 'responding': {
        baseLidL = -0.44;
        baseLidR = -0.44;
        const cadence = speechEnergy > 0.05 ? speechEnergy : 0.45 + 0.35 * Math.sin(elapsed * 4.5);
        const accent = Math.max(0, Math.sin(elapsed * 3.8)) * (0.65 + cadence * 0.75);
        browLY = 0.7 + accent;
        browRY = 0.65 + accent * 0.85;
        browLZ = 0.06;
        browRZ = -0.06;
        break;
      }
      case 'approving': {
        baseLidL = -0.44;
        baseLidR = -0.44;
        browLY = 1.1;
        browRY = 1.1;
        browLZ = 0.05;
        browRZ = -0.05;
        break;
      }
      case 'introducing': {
        baseLidL = -0.44;
        baseLidR = -0.44;
        const cadence = speechEnergy > 0.05 ? speechEnergy : 0.45 + 0.3 * Math.sin(elapsed * 4.2);
        const accent = Math.max(0, Math.sin(elapsed * 3.5)) * (0.55 + cadence * 0.7);
        browLY = 0.75 + accent;
        browRY = 0.65 + accent * 0.85;
        browLZ = 0.06;
        browRZ = -0.06;
        break;
      }
      case 'footballCelebration': {
        const ageSec = Math.max(0, (nowMs - snapshot.stateEnteredAt) / 1000);
        if (ageSec < 0.85) {
          // Surprised wide-eyed start on 5th tap
          baseLidL = -0.62;
          baseLidR = -0.62;
          browLY = 2.35;
          browRY = 2.35;
          browLZ = 0.14;
          browRZ = -0.14;
        } else {
          // Playful proud expression as ball returns and Pinky looks at visitor
          baseLidL = -0.46;
          baseLidR = -0.46;
          browLY = 1.45;
          browRY = 1.2;
          browLZ = 0.06;
          browRZ = -0.08;
        }
        break;
      }
    }
  } else {
    // Accessible reduced-motion subtle brow pose markers
    if (state === 'curious' || state === 'surprised') {
      browLY = 1.4;
      browRY = 1.2;
    } else if (state === 'thinking' || state === 'confused') {
      browLY = 1.2;
      browRY = -0.35;
    }
  }

  const blinkAmt = sampleBlink(blink, elapsed, state, reducedMotion);
  const closedAngle = 1.52;

  return {
    lidL: clamp(baseLidL + (closedAngle - baseLidL) * blinkAmt, -0.65, 1.55),
    lidR: clamp(baseLidR + (closedAngle - baseLidR) * blinkAmt, -0.65, 1.55),
    browLYOffset: clamp(browLY, -1.2, 2.6),
    browRYOffset: clamp(browRY, -1.2, 2.6),
    browLRotZ: clamp(browLZ, -0.24, 0.24),
    browRRotZ: clamp(browRZ, -0.24, 0.24),
  };
}
