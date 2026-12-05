import type { CharacterControllerSnapshot } from './CharacterInteractionController';
import type { PinkPantherRig } from './PinkPantherModel';
import {
  computeEyeGazeAngles,
  damp,
  type EyeTrackingState,
} from './EyeTrackingController';
import {
  evaluateFacialExpression,
  type BlinkState,
} from './FacialExpressionController';
import {
  sampleIdleBehaviour,
  type IdleControllerState,
} from './CharacterIdleController';

/**
 * Coordinates Idle, EyeTracking, FacialExpression, and whole-character root transformations
 * purely around stored baseline transforms.
 * Strict Phase 1 compliance: NO mouth distortion, limb articulation, or skeletal simulation.
 */
export function stepPinkPantherAnimator(
  rig: PinkPantherRig,
  snapshot: CharacterControllerSnapshot,
  eyeTracker: EyeTrackingState,
  blinkState: BlinkState,
  idleState: IdleControllerState,
  elapsed: number,
  dt: number,
  nowMs: number,
  reducedMotion: boolean
): void {
  const { state, stateEnteredAt, greetingVariant, speechEnergy } = snapshot;
  const idleInactiveSec =
    eyeTracker.hasPointer && eyeTracker.lastMoveAt > 0
      ? (nowMs - eyeTracker.lastMoveAt) / 1000
      : elapsed;

  const idleSample = sampleIdleBehaviour(idleState, elapsed, idleInactiveSec, reducedMotion);
  const eyeAngles = computeEyeGazeAngles(
    eyeTracker,
    snapshot,
    state === 'idle' || state === 'cursorTracking' ? idleSample.longIdleWander : null,
    dt,
    elapsed,
    nowMs,
    reducedMotion
  );
  const face = evaluateFacialExpression(snapshot, blinkState, elapsed, nowMs, reducedMotion);

  // Base whole-character transform targets restored strictly from initial baseline
  let targetPosY = rig.base.pivotPos.y + idleSample.floatPosY;
  let targetRotX = rig.base.pivotRot.x + idleSample.swayRotX;
  let targetRotY = rig.base.pivotRot.y + idleSample.swayRotY;
  let targetRotZ = rig.base.pivotRot.z + idleSample.swayRotZ;

  // Time since entering current state for one-shot nods & bounces
  const stateAgeSec = Math.max(0, (nowMs - stateEnteredAt) / 1000);

  if (!reducedMotion) {
    switch (state) {
      case 'idle':
      case 'cursorTracking': {
        // Note: eyes do primary tracking; body gives only a very subtle follow hint so
        // cursor movement doesn't swing the whole character around unnecessarily.
        targetRotY += eyeAngles.subtleCursorX * 0.055;
        targetRotX += -eyeAngles.subtleCursorY * 0.02;
        break;
      }
      case 'greeting': {
        if (greetingVariant === 'revisit') {
          // Warm double-nod variation on section revisit
          const dblNod =
            stateAgeSec < 0.9 ? Math.max(0, Math.sin((stateAgeSec / 0.45) * Math.PI)) : 0;
          targetRotX += dblNod * 0.085;
          targetRotY += 0.08;
          targetRotZ += Math.sin(elapsed * 2.4) * 0.03;
          targetPosY += dblNod * 0.012;
        } else {
          // Smooth welcoming greeting nod
          const nod =
            stateAgeSec < 1.1 ? Math.sin(Math.min(1, stateAgeSec / 1.1) * Math.PI) : 0;
          targetRotX += nod * 0.1;
          targetRotY += 0.06;
          targetPosY += nod * 0.015;
        }
        break;
      }
      case 'surprised': {
        // Small whole-body upward bounce with slight lean back
        const pop = Math.sin(Math.min(1, stateAgeSec / 0.55) * Math.PI);
        targetPosY += pop * 0.045;
        targetRotX += -0.055 * pop;
        targetRotZ += Math.sin(elapsed * 6.0) * 0.035 * Math.max(0, 1 - stateAgeSec * 0.7);
        targetRotY += 0.08;
        break;
      }
      case 'thinking': {
        // Slight contemplative side tilt and turned poise
        targetRotZ += -0.08;
        targetRotY += -0.14;
        targetRotX += -0.03;
        break;
      }
      case 'curious': {
        // Subtle whole-character lean and head-tilt approximation toward hovered UI
        targetRotZ += 0.072;
        targetRotY += -0.08 + eyeAngles.subtleCursorX * 0.05;
        targetRotX += 0.025;
        break;
      }
      case 'typing': {
        // Attentive attentive forward poise angled gently toward chatInput
        targetRotZ += 0.032;
        targetRotY += -0.075;
        targetRotX += 0.02;
        break;
      }
      case 'confused': {
        // Puzzled whole-character tilt
        targetRotZ += -0.095;
        targetRotY += 0.05 + Math.sin(elapsed * 1.4) * 0.035;
        break;
      }
      case 'proud': {
        // Subtle upright confident posture facing visitor
        targetPosY += 0.016;
        targetRotX += -0.025;
        targetRotY += 0.065;
        targetRotZ += 0.0;
        break;
      }
      case 'responding':
      case 'introducing': {
        const cadence =
          speechEnergy > 0.05 ? speechEnergy : 0.45 + 0.3 * Math.sin(elapsed * 4.2);
        targetPosY += Math.sin(elapsed * 2.8) * 0.008 * (0.5 + cadence * 0.5);
        targetRotY += (state === 'introducing' ? -0.04 : 0.05) + Math.sin(elapsed * 1.35) * 0.04;
        targetRotX += 0.02 + Math.sin(elapsed * 4.5) * 0.024 * (0.5 + cadence * 0.5);
        targetRotZ += Math.sin(elapsed * 1.9) * 0.028;
        break;
      }
      case 'footballCelebration': {
        const pop = Math.sin(Math.min(1, stateAgeSec / 0.52) * Math.PI);
        targetPosY += pop * 0.048;
        targetRotX += -0.055 * pop;
        targetRotY += 0.08;
        break;
      }
      case 'approving': {
        // Gentle approving double nod
        const nod =
          stateAgeSec < 1.0 ? Math.max(0, Math.sin((stateAgeSec / 0.5) * Math.PI)) : 0;
        targetRotX += nod * 0.085;
        targetRotY += 0.06;
        break;
      }
    }
  } else {
    // Minimal non-oscillating state signifiers when prefers-reduced-motion is active
    if (state === 'curious') targetRotZ += 0.04;
    if (state === 'thinking' || state === 'confused') targetRotZ -= 0.05;
    if (state === 'proud' || state === 'greeting') targetRotY += 0.05;
  }

  // Smooth damped whole-character transforms
  const bodySpeed =
    state === 'surprised' ? 11.5 : state === 'greeting' || state === 'approving' ? 8.5 : 5.5;
  rig.pivotGroup.position.y = damp(rig.pivotGroup.position.y, targetPosY, bodySpeed, dt);
  rig.pivotGroup.rotation.x = damp(rig.pivotGroup.rotation.x, targetRotX, bodySpeed, dt);
  rig.pivotGroup.rotation.y = damp(rig.pivotGroup.rotation.y, targetRotY, bodySpeed, dt);
  rig.pivotGroup.rotation.z = damp(rig.pivotGroup.rotation.z, targetRotZ, bodySpeed, dt);

  // Subtle breathing scale strictly around baseline
  rig.pivotGroup.scale.x = damp(
    rig.pivotGroup.scale.x,
    rig.base.pivotScale.x * idleSample.breathScaleXZ,
    4.0,
    dt
  );
  rig.pivotGroup.scale.y = damp(
    rig.pivotGroup.scale.y,
    rig.base.pivotScale.y * idleSample.breathScaleY,
    4.0,
    dt
  );
  rig.pivotGroup.scale.z = damp(
    rig.pivotGroup.scale.z,
    rig.base.pivotScale.z * idleSample.breathScaleXZ,
    4.0,
    dt
  );

  // Smooth socket-safe eyeball rotation
  if (rig.eyeLIris) {
    rig.eyeLIris.rotation.y = damp(
      rig.eyeLIris.rotation.y,
      rig.base.eyeLIrisRot.y + eyeAngles.irisYaw,
      10.5,
      dt
    );
    rig.eyeLIris.rotation.x = damp(
      rig.eyeLIris.rotation.x,
      rig.base.eyeLIrisRot.x + eyeAngles.irisPitch,
      10.5,
      dt
    );
  }
  if (rig.eyeRIris) {
    rig.eyeRIris.rotation.y = damp(
      rig.eyeRIris.rotation.y,
      rig.base.eyeRIrisRot.y + eyeAngles.irisYaw,
      10.5,
      dt
    );
    rig.eyeRIris.rotation.x = damp(
      rig.eyeRIris.rotation.x,
      rig.base.eyeRIrisRot.x + eyeAngles.irisPitch,
      10.5,
      dt
    );
  }

  // 3D Football Easter Egg: subtle head-top balance wobble or 5-click airborne celebration arc
  const fb = rig.football;
  if (reducedMotion) {
    fb.group.position.copy(fb.basePos);
    fb.group.rotation.set(0, 0, 0);
  } else if (state === 'footballCelebration') {
    if (stateAgeSec < 1.45) {
      const arc = Math.sin((stateAgeSec / 1.45) * Math.PI);
      fb.group.position.set(fb.basePos.x, fb.basePos.y + arc * 0.72, fb.basePos.z);
      fb.mesh.rotation.x += dt * 9.5;
      fb.mesh.rotation.z += dt * 6.2;
    } else if (stateAgeSec < 2.05) {
      const bT = (stateAgeSec - 1.45) / 0.6;
      const bounce = Math.abs(Math.sin(bT * Math.PI * 1.5)) * 0.14 * (1 - bT);
      fb.group.position.set(fb.basePos.x, fb.basePos.y + bounce, fb.basePos.z);
      fb.mesh.rotation.x += dt * 3.5 * (1 - bT);
    } else {
      fb.group.position.x = damp(fb.group.position.x, fb.basePos.x, 8, dt);
      fb.group.position.y = damp(fb.group.position.y, fb.basePos.y, 8, dt);
      fb.group.position.z = damp(fb.group.position.z, fb.basePos.z, 8, dt);
    }
  } else {
    fb.group.position.set(
      fb.basePos.x + Math.sin(elapsed * 1.6) * 0.008,
      fb.basePos.y + Math.abs(Math.cos(elapsed * 1.6)) * 0.004,
      fb.basePos.z
    );
    fb.group.rotation.set(Math.cos(elapsed * 1.2) * 0.05, 0, Math.sin(elapsed * 1.6) * 0.08);
    fb.mesh.rotation.y += dt * 0.35;
  }

  // Smooth upper-eyelid blink & expression openness
  const lidSpeed = face.lidL > 0.2 ? 26.0 : 9.5;
  if (rig.eyeLLid) {
    rig.eyeLLid.rotation.x = damp(
      rig.eyeLLid.rotation.x,
      rig.base.eyeLLidRotX + face.lidL,
      lidSpeed,
      dt
    );
  }
  if (rig.eyeRLid) {
    rig.eyeRLid.rotation.x = damp(
      rig.eyeRLid.rotation.x,
      rig.base.eyeRLidRotX + face.lidR,
      lidSpeed,
      dt
    );
  }

  // Smooth independent eyebrows
  const browSpeed = state === 'surprised' ? 12.0 : 8.5;
  if (rig.browL) {
    rig.browL.position.y = damp(
      rig.browL.position.y,
      rig.base.browLPosY + face.browLYOffset,
      browSpeed,
      dt
    );
    rig.browL.rotation.z = damp(
      rig.browL.rotation.z,
      rig.base.browLRotZ + face.browLRotZ,
      browSpeed,
      dt
    );
  }
  if (rig.browR) {
    rig.browR.position.y = damp(
      rig.browR.position.y,
      rig.base.browRPosY + face.browRYOffset,
      browSpeed,
      dt
    );
    rig.browR.rotation.z = damp(
      rig.browR.rotation.z,
      rig.base.browRRotZ + face.browRRotZ,
      browSpeed,
      dt
    );
  }
}
