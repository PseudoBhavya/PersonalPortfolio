import type { ScreenLookCoordinate } from './CharacterInteractionController';

export interface IdleControllerState {
  nextLongIdleShiftAt: number;
  longIdleTarget: ScreenLookCoordinate | null;
  postureBiasYaw: number;
  postureBiasTilt: number;
  nextPostureShiftAt: number;
}

export function createIdleControllerState(): IdleControllerState {
  return {
    nextLongIdleShiftAt: 6.5,
    longIdleTarget: null,
    postureBiasYaw: 0,
    postureBiasTilt: 0,
    nextPostureShiftAt: 5.0,
  };
}

export interface IdleSample {
  breathScaleY: number;
  breathScaleXZ: number;
  floatPosY: number;
  swayRotY: number;
  swayRotZ: number;
  swayRotX: number;
  longIdleWander: ScreenLookCoordinate | null;
}

const NON_REPETITIVE_GAZE_SPOTS: ScreenLookCoordinate[] = [
  { x: -0.45, y: 0.22 },
  { x: 0.25, y: 0.16 },
  { x: -0.6, y: -0.18 },
  { x: 0.05, y: 0.3 },
  { x: -0.2, y: -0.05 },
  { x: 0.35, y: -0.15 },
];

/**
 * Generates subtle breathing scale, micro body sway, randomized idle posture variations,
 * and non-repetitive gaze wandering when visitor interaction pauses for > 6.5 seconds.
 */
export function sampleIdleBehaviour(
  idle: IdleControllerState,
  elapsed: number,
  idleSecondsWithoutInput: number,
  reducedMotion: boolean
): IdleSample {
  if (reducedMotion) {
    return {
      breathScaleY: 1,
      breathScaleXZ: 1,
      floatPosY: 0,
      swayRotY: 0,
      swayRotZ: 0,
      swayRotX: 0,
      longIdleWander: null,
    };
  }

  // Natural subtle chest breathing (~0.4% vertical scale + inverse volume compensation)
  const breathWave = Math.sin(elapsed * 1.35);
  const breathScaleY = 1 + breathWave * 0.004;
  const breathScaleXZ = 1 - breathWave * 0.002;
  const floatPosY = breathWave * 0.009;

  // Randomized occasional minor posture variations (smoothed in Animator)
  if (elapsed >= idle.nextPostureShiftAt) {
    idle.nextPostureShiftAt = elapsed + 4.5 + Math.random() * 5.0;
    idle.postureBiasYaw = (Math.random() - 0.5) * 0.065;
    idle.postureBiasTilt = (Math.random() - 0.5) * 0.032;
  }

  const swayRotY = idle.postureBiasYaw + Math.sin(elapsed * 0.62) * 0.018;
  const swayRotZ = idle.postureBiasTilt + Math.sin(elapsed * 0.88) * 0.014;
  const swayRotX = Math.cos(elapsed * 1.35) * 0.009;

  // Long-idle ambient curiosity after 6.5s of inactivity
  if (idleSecondsWithoutInput > 6.5) {
    if (elapsed >= idle.nextLongIdleShiftAt) {
      idle.nextLongIdleShiftAt = elapsed + 2.4 + Math.random() * 3.1;
      const pick =
        NON_REPETITIVE_GAZE_SPOTS[
          Math.floor(Math.random() * NON_REPETITIVE_GAZE_SPOTS.length)
        ];
      idle.longIdleTarget = pick;
    }
  } else {
    idle.longIdleTarget = null;
    idle.nextLongIdleShiftAt = elapsed + 3.0;
  }

  return {
    breathScaleY,
    breathScaleXZ,
    floatPosY,
    swayRotY,
    swayRotZ,
    swayRotX,
    longIdleWander: idle.longIdleTarget,
  };
}
