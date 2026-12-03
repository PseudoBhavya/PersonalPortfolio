import * as THREE from 'three';

export interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

export interface EntranceStepResult {
  /** Whether an automated camera transition (entrance or R-reset) is currently driving the camera */
  cameraDriven: boolean;
  /** True on the exact frame the entrance flight finishes or is skipped */
  justCompletedEntrance: boolean;
  /** True while either overview-to-desk entrance or settle animation is still running */
  active: boolean;
  /** Normalized progress [0..1] of the full entrance choreography */
  progress: number;
  /** Warm lamp swell [0..1] synchronized to camera approach */
  lampRamp: number;
  /** Additional Y rotation (rad) on the Desk Globe that settles cleanly to 0 at landing */
  globeSpinOffset: number;
  /** Helper hint text opacity [0..1] trailing the final camera settle */
  hintOpacity: number;
  /** Atmospheric visual-effect curve [0..1] active mid-flight (sunbeams, motes, framing) */
  fxActivity: number;
  /** Soft peripheral cinema vignette [0..1] releasing as camera lands */
  vignetteOpacity: number;
  /** Renderer exposure curve warming smoothly from overview to settled desk */
  exposure: number;
  /** Subtle minimalist framing corner guide scale during lock-in */
  frameGuideScale: number;
  /** X position (meters) of sweeping warm sunlight key highlight across desk */
  sweepLightX: number;
  /** Intensity of sweeping desk key highlight mid-flight */
  sweepLightIntensity: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

function easeOutQuint(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u * u * u;
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function quadBezier3(
  out: THREE.Vector3,
  a: THREE.Vector3,
  ctrl: THREE.Vector3,
  b: THREE.Vector3,
  t: number
): THREE.Vector3 {
  const u = 1 - t;
  const uu = u * u;
  const twoUT = 2 * u * t;
  const tt = t * t;
  out.set(
    uu * a.x + twoUT * ctrl.x + tt * b.x,
    uu * a.y + twoUT * ctrl.y + tt * b.y,
    uu * a.z + twoUT * ctrl.z + tt * b.z
  );
  return out;
}

/**
 * Exact high-angle studio overview pose matching the opening frame of the
 * reference recording and screenshot (rear wall prints, wood slats, shelf, clock,
 * side window, corner plant, floor lamp, right credenza, and rug-framed desk).
 */
export function getOverviewCameraPose(aspect: number): CameraPose {
  const safeAspect = Math.max(aspect, 0.42);
  const distScale = aspect < 1.48 ? Math.min(1.48 / safeAspect, 1.32) : 1;
  const mobileFovBoost = aspect < 0.9 ? (0.9 - safeAspect) * 28 : 0;
  return {
    position: new THREE.Vector3(0, 3.22 * (0.94 + 0.06 * distScale), Math.min(3.34 * distScale, 3.95)),
    target: new THREE.Vector3(0, 0.94, 0.14),
    fov: 43 + mobileFovBoost,
  };
}

/**
 * Settled front-facing desk hero pose where all 11 desk objects fill the frame
 * comfortably with zero clutter, matching the stopped end frame of the recording.
 */
export function getDeskHeroCameraPose(aspect: number): CameraPose {
  const safeAspect = Math.max(aspect, 0.42);
  const distScale = aspect < 1.48 ? Math.min(1.48 / safeAspect, 2.35) : 1;
  const mobileFovBoost = aspect < 0.9 ? (0.9 - safeAspect) * 32 : 0;
  return {
    position: new THREE.Vector3(
      0,
      1.56 * (0.95 + 0.05 * distScale),
      Math.min(1.58 * distScale, 3.68)
    ),
    target: new THREE.Vector3(0, 0.86, 0.05),
    fov: 41.2 + mobileFovBoost,
  };
}

const TOTAL_ENTRANCE_DURATION = 3.25; // seconds
const HOLD_FRACTION = 0.11; // ~0.35s establish on overview angle
const APPROACH_FRACTION = 0.74; // ~2.05s curved zoom-in toward desk
const RESET_GLIDE_DURATION = 0.65; // seconds for smooth 'R' camera reset

/**
 * Computes a warm specular highlight bell [0..1] passing left-to-right across
 * desk objects as the camera approaches and settles onto the tabletop.
 */
export function getObjectEntranceGleam(worldX: number, entranceProgress: number): number {
  if (entranceProgress <= 0.34 || entranceProgress >= 0.96) return 0;
  const sweepT = clamp01((entranceProgress - 0.36) / 0.56);
  const sweepX = THREE.MathUtils.lerp(-1.15, 1.2, easeInOutCubic(sweepT));
  const dist = Math.abs(worldX - sweepX);
  if (dist > 0.36) return 0;
  return Math.cos((dist / 0.36) * (Math.PI * 0.5)) ** 2;
}

/**
 * Evaluates a single interactive item's non-uniform reveal opacity [0..1] during
 * the final approach/settle phase so hotspots ripple across the desk as the camera locks in.
 */
export function getMarkerRevealFactor(
  entranceProgress: number,
  index: number,
  total: number
): number {
  if (entranceProgress >= 0.98) return 1;
  const span = Math.max(total - 1, 1);
  // Subtle non-uniform stagger spacing (lead objects appear first, intervals compress)
  const normIdx = index / span;
  const delay = 0.64 + Math.pow(normIdx, 0.85) * 0.22;
  const duration = 0.12;
  return easeOutCubic((entranceProgress - delay) / duration);
}

/**
 * Coordinates the multi-stage architectural camera entrance from overhead studio
 * overview down into the stopped close desk view, plus smooth interruptibility and reset glide.
 */
export class DeskEntranceController {
  private mode: 'waiting' | 'entrance' | 'resetting' | 'done' = 'waiting';
  private elapsed = 0;

  private readonly startPos = new THREE.Vector3();
  private readonly midCtrlPos = new THREE.Vector3();
  private readonly approachPos = new THREE.Vector3();
  private readonly endPos = new THREE.Vector3();

  private readonly startTarget = new THREE.Vector3();
  private readonly midTarget = new THREE.Vector3();
  private readonly endTarget = new THREE.Vector3();

  private startFov = 43;
  private endFov = 41.5;

  private resetFromPos = new THREE.Vector3();
  private resetFromTarget = new THREE.Vector3();
  private resetFromFov = 41.5;

  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpTarget = new THREE.Vector3();

  constructor(private readonly reducedMotion: boolean) {
    if (reducedMotion) {
      this.mode = 'done';
    }
  }

  public startEntrance(aspect: number): void {
    if (this.reducedMotion) {
      this.mode = 'done';
      return;
    }

    const overview = getOverviewCameraPose(aspect);
    const hero = getDeskHeroCameraPose(aspect);

    this.startPos.copy(overview.position);
    this.endPos.copy(hero.position);
    this.startFov = overview.fov;
    this.endFov = hero.fov;

    // Intermediate pause/approach waypoint before final pitch settle onto desk
    this.approachPos.set(
      0,
      hero.position.y + 0.18,
      hero.position.z + 0.24
    );
    // Gentle elevated Bezier arc control point sweeping softly down past room decor
    this.midCtrlPos.set(
      0.06,
      THREE.MathUtils.lerp(overview.position.y, this.approachPos.y, 0.42) + 0.12,
      THREE.MathUtils.lerp(overview.position.z, this.approachPos.z, 0.56)
    );

    this.startTarget.copy(overview.target);
    this.midTarget.set(0, 0.87, 0.05);
    this.endTarget.copy(hero.target);

    this.elapsed = 0;
    this.mode = 'entrance';
  }

  public skipToEnd(): void {
    this.mode = 'done';
  }

  public cancel(): void {
    if (this.mode === 'entrance' || this.mode === 'resetting' || this.mode === 'waiting') {
      this.mode = 'done';
    }
  }

  public triggerReset(
    camera: THREE.PerspectiveCamera,
    currentTarget: THREE.Vector3,
    aspect: number
  ): void {
    if (this.reducedMotion) {
      const hero = getDeskHeroCameraPose(aspect);
      camera.position.copy(hero.position);
      currentTarget.copy(hero.target);
      camera.fov = hero.fov;
      camera.updateProjectionMatrix();
      this.mode = 'done';
      return;
    }

    const hero = getDeskHeroCameraPose(aspect);
    this.resetFromPos.copy(camera.position);
    this.resetFromTarget.copy(currentTarget);
    this.resetFromFov = camera.fov;
    this.endPos.copy(hero.position);
    this.endTarget.copy(hero.target);
    this.endFov = hero.fov;
    this.elapsed = 0;
    this.mode = 'resetting';
  }

  public isDone(): boolean {
    return this.mode === 'done';
  }

  public step(
    dt: number,
    camera: THREE.PerspectiveCamera,
    controlsTarget: THREE.Vector3
  ): EntranceStepResult {
    if (this.mode === 'waiting') {
      return {
        cameraDriven: false,
        justCompletedEntrance: false,
        active: true,
        progress: 0,
        lampRamp: 0,
        globeSpinOffset: -1.05,
        hintOpacity: 0,
        fxActivity: 0.42,
        vignetteOpacity: 0.32,
        exposure: 0.96,
        frameGuideScale: 1.045,
        sweepLightX: -1.3,
        sweepLightIntensity: 0,
      };
    }

    if (this.mode === 'done') {
      return {
        cameraDriven: false,
        justCompletedEntrance: false,
        active: false,
        progress: 1,
        lampRamp: 1,
        globeSpinOffset: 0,
        hintOpacity: 1,
        fxActivity: 0,
        vignetteOpacity: 0,
        exposure: 1.06,
        frameGuideScale: 1.0,
        sweepLightX: 1.3,
        sweepLightIntensity: 0,
      };
    }

    if (this.mode === 'resetting') {
      this.elapsed += dt;
      const t = clamp01(this.elapsed / RESET_GLIDE_DURATION);
      const e = easeOutQuint(t);
      camera.position.lerpVectors(this.resetFromPos, this.endPos, e);
      controlsTarget.lerpVectors(this.resetFromTarget, this.endTarget, e);
      const nextFov = THREE.MathUtils.lerp(this.resetFromFov, this.endFov, e);
      if (Math.abs(camera.fov - nextFov) > 0.001) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
      if (t >= 1) {
        camera.position.copy(this.endPos);
        controlsTarget.copy(this.endTarget);
        camera.fov = this.endFov;
        camera.updateProjectionMatrix();
        this.mode = 'done';
        return {
          cameraDriven: false,
          justCompletedEntrance: true,
          active: false,
          progress: 1,
          lampRamp: 1,
          globeSpinOffset: 0,
          hintOpacity: 1,
          fxActivity: 0,
          vignetteOpacity: 0,
          exposure: 1.06,
          frameGuideScale: 1.0,
          sweepLightX: 1.3,
          sweepLightIntensity: 0,
        };
      }
      return {
        cameraDriven: true,
        justCompletedEntrance: false,
        active: false,
        progress: 1,
        lampRamp: 1,
        globeSpinOffset: 0,
        hintOpacity: 1,
        fxActivity: 0,
        vignetteOpacity: 0,
        exposure: 1.06,
        frameGuideScale: 1.0,
        sweepLightX: 1.3,
        sweepLightIntensity: 0,
      };
    }

    // Active entrance choreography
    this.elapsed += dt;
    const p = clamp01(this.elapsed / TOTAL_ENTRANCE_DURATION);

    if (p <= HOLD_FRACTION) {
      // Phase 1: Establish on overhead studio screenshot angle with subtle breath
      const sub = easeInOutCubic(p / HOLD_FRACTION);
      this.tmpPos.copy(this.startPos);
      this.tmpPos.y -= sub * 0.025;
      this.tmpPos.z -= sub * 0.03;
      camera.position.copy(this.tmpPos);
      controlsTarget.copy(this.startTarget);
      camera.fov = this.startFov - sub * 0.15;
      camera.updateProjectionMatrix();
    } else if (p <= APPROACH_FRACTION) {
      // Phase 2: Sweeping curved architectural zoom-in toward elevated desk approach
      const sub = (p - HOLD_FRACTION) / (APPROACH_FRACTION - HOLD_FRACTION);
      const pathEase = easeInOutCubic(sub);
      quadBezier3(this.tmpPos, this.startPos, this.midCtrlPos, this.approachPos, pathEase);
      this.tmpTarget.lerpVectors(this.startTarget, this.midTarget, easeOutCubic(sub));
      camera.position.copy(this.tmpPos);
      controlsTarget.copy(this.tmpTarget);
      camera.fov = THREE.MathUtils.lerp(this.startFov - 0.15, this.endFov + 0.45, pathEase);
      camera.updateProjectionMatrix();
    } else {
      // Phase 3: Final downward horizon pitch & feather ease-out to a crisp stop on the desk
      const sub = (p - APPROACH_FRACTION) / (1 - APPROACH_FRACTION);
      const settleEase = easeOutQuint(sub);
      camera.position.lerpVectors(this.approachPos, this.endPos, settleEase);
      controlsTarget.lerpVectors(this.midTarget, this.endTarget, settleEase);
      camera.fov = THREE.MathUtils.lerp(this.endFov + 0.45, this.endFov, settleEase);
      camera.updateProjectionMatrix();
    }

    const lampRamp = easeInOutCubic((p - 0.12) / 0.72);
    const globeSpinOffset = -1.05 * (1 - easeOutQuint((p - 0.1) / 0.84));
    const hintOpacity = easeOutCubic((p - 0.86) / 0.14);
    const fxBell = Math.sin(clamp01((p - 0.04) / 0.9) * Math.PI);
    const fxActivity = clamp01(0.4 * (1 - p) + fxBell * 0.9);
    const vignetteOpacity = 0.32 * (1 - easeOutCubic(p / 0.88));
    const exposure = THREE.MathUtils.lerp(0.96, 1.06, easeInOutCubic(p / 0.85));
    const frameGuideScale = THREE.MathUtils.lerp(1.045, 0.992, easeOutCubic(p / 0.92));

    const sweepT = clamp01((p - 0.28) / 0.64);
    const sweepLightX = THREE.MathUtils.lerp(-1.25, 1.25, easeInOutCubic(sweepT));
    const sweepLightIntensity = p > 0.25 && p < 0.95 ? Math.sin(sweepT * Math.PI) * 1.45 : 0;

    if (p >= 1) {
      camera.position.copy(this.endPos);
      controlsTarget.copy(this.endTarget);
      camera.fov = this.endFov;
      camera.updateProjectionMatrix();
      this.mode = 'done';
      return {
        cameraDriven: false,
        justCompletedEntrance: true,
        active: false,
        progress: 1,
        lampRamp: 1,
        globeSpinOffset: 0,
        hintOpacity: 1,
        fxActivity: 0,
        vignetteOpacity: 0,
        exposure: 1.06,
        frameGuideScale: 1.0,
        sweepLightX: 1.3,
        sweepLightIntensity: 0,
      };
    }

    return {
      cameraDriven: true,
      justCompletedEntrance: false,
      active: true,
      progress: p,
      lampRamp,
      globeSpinOffset,
      hintOpacity,
      fxActivity,
      vignetteOpacity,
      exposure,
      frameGuideScale,
      sweepLightX,
      sweepLightIntensity,
    };
  }
}
