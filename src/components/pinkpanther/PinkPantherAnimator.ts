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

  // Time since entering current state for smooth one-shot envelopes & juggling
  const stateAgeSec = Math.max(0, (nowMs - stateEnteredAt) / 1000);
  const attack = Math.min(1, stateAgeSec / 0.14);

  if (!reducedMotion) {
    switch (state) {
      case 'idle':
      case 'cursorTracking': {
        targetRotY += eyeAngles.subtleCursorX * 0.055;
        targetRotX += -eyeAngles.subtleCursorY * 0.02;
        break;
      }
      case 'greeting': {
        if (greetingVariant === 'revisit') {
          const dblNod =
            stateAgeSec < 0.9 ? Math.max(0, Math.sin((stateAgeSec / 0.45) * Math.PI)) : 0;
          targetRotX += dblNod * 0.08 * attack;
          targetRotY += 0.075 * attack;
          targetRotZ += Math.sin(elapsed * 2.4) * 0.025 * attack;
          targetPosY += dblNod * 0.012 * attack;
        } else {
          const nod =
            stateAgeSec < 1.1 ? Math.sin(Math.min(1, stateAgeSec / 1.1) * Math.PI) : 0;
          targetRotX += nod * 0.095 * attack;
          targetRotY += 0.055 * attack;
          targetPosY += nod * 0.014 * attack;
        }
        break;
      }
      case 'surprised': {
        const pop = Math.sin(Math.min(1, stateAgeSec / 0.55) * Math.PI);
        targetPosY += pop * 0.048 * attack;
        targetRotX += -0.05 * pop * attack;
        targetRotZ += Math.sin(elapsed * 5.2) * 0.028 * Math.max(0, 1 - stateAgeSec * 0.65) * attack;
        targetRotY += 0.075 * attack;
        break;
      }
      case 'thinking': {
        targetRotZ += -0.078;
        targetRotY += -0.13;
        targetRotX += -0.028;
        break;
      }
      case 'curious': {
        targetRotZ += 0.068;
        targetRotY += -0.075 + eyeAngles.subtleCursorX * 0.045;
        targetRotX += 0.024;
        break;
      }
      case 'typing': {
        targetRotZ += 0.03;
        targetRotY += -0.07;
        targetRotX += 0.02;
        break;
      }
      case 'confused': {
        targetRotZ += -0.09;
        targetRotY += 0.045 + Math.sin(elapsed * 1.4) * 0.03;
        break;
      }
      case 'proud': {
        targetPosY += 0.016;
        targetRotX += -0.024;
        targetRotY += 0.06;
        break;
      }
      case 'responding':
      case 'introducing': {
        const cadence =
          speechEnergy > 0.05 ? speechEnergy : 0.45 + 0.3 * Math.sin(elapsed * 4.2);
        targetPosY += Math.sin(elapsed * 2.8) * 0.008 * (0.5 + cadence * 0.5);
        targetRotY += (state === 'introducing' ? -0.04 : 0.05) + Math.sin(elapsed * 1.35) * 0.04;
        targetRotX += 0.02 + Math.sin(elapsed * 4.5) * 0.022 * (0.5 + cadence * 0.5);
        targetRotZ += Math.sin(elapsed * 1.9) * 0.025;
        break;
      }
      case 'footballCelebration': {
        if (stateAgeSec < 0.45) {
          const hop = Math.sin((stateAgeSec / 0.45) * Math.PI);
          targetPosY += hop * 0.032 * attack;
          targetRotY += 0.07 * attack;
        } else if (stateAgeSec < 4.55) {
          const jugglePhase = (stateAgeSec - 0.45) / 0.68;
          const rhythmBounce = Math.abs(Math.sin(jugglePhase * Math.PI));
          // Playful rhythmic bounce & lean synced to each ball tap over 5s
          targetPosY += rhythmBounce * 0.034;
          targetRotX += -0.042 * (1 - rhythmBounce) - 0.018;
          targetRotY += Math.sin(jugglePhase * Math.PI * 0.5) * 0.075;
          targetRotZ += Math.sin(jugglePhase * Math.PI * 0.5) * 0.05;
        } else {
          const settle = Math.max(0, 1 - (stateAgeSec - 4.55) / 0.45);
          targetRotY += 0.06 * settle;
        }
        break;
      }
      case 'approving': {
        const nod =
          stateAgeSec < 1.0 ? Math.max(0, Math.sin((stateAgeSec / 0.5) * Math.PI)) : 0;
        targetRotX += nod * 0.08 * attack;
        targetRotY += 0.055 * attack;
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

  // 3D Football: hidden completely at rest; swoops in & juggles dynamically for 5 seconds when button tapped
  const fb = rig.football;
  if (reducedMotion || state !== 'footballCelebration') {
    fb.group.visible = false;
    fb.group.position.copy(fb.basePos);
    fb.group.scale.setScalar(1);
  } else {
    fb.group.visible = true;
    if (stateAgeSec < 0.45) {
      const enterT = Math.min(1, stateAgeSec / 0.45);
      const easeOut = 1 - Math.pow(1 - enterT, 3);
      fb.group.position.set(
        fb.basePos.x + (1 - easeOut) * 0.55,
        fb.basePos.y + Math.sin(easeOut * Math.PI) * 0.28 + (1 - easeOut) * 0.25,
        fb.basePos.z + (1 - easeOut) * 0.22
      );
      fb.group.scale.setScalar(0.25 + 0.75 * easeOut);
      fb.mesh.rotation.x += dt * 7.2;
      fb.mesh.rotation.y += dt * 4.5;
    } else if (stateAgeSec < 4.55) {
      const jugglePhase = (stateAgeSec - 0.45) / 0.68;
      const bounceArc = Math.abs(Math.sin(jugglePhase * Math.PI));
      const weaveX = Math.sin(jugglePhase * Math.PI * 0.5) * 0.13;
      const depthBob = Math.cos(jugglePhase * Math.PI * 0.5) * 0.035;
      fb.group.position.set(
        fb.basePos.x + weaveX,
        fb.basePos.y + bounceArc * 0.34,
        fb.basePos.z + depthBob
      );
      fb.group.scale.setScalar(1);
      fb.mesh.rotation.x += dt * 8.2;
      fb.mesh.rotation.y += dt * 4.6;
      fb.mesh.rotation.z += dt * 5.4;
    } else {
      const exitT = Math.min(1, (stateAgeSec - 4.55) / 0.45);
      const easeIn = exitT * exitT;
      fb.group.position.set(
        fb.basePos.x + easeIn * 0.6,
        fb.basePos.y + Math.sin(exitT * Math.PI) * 0.22 + easeIn * 0.28,
        fb.basePos.z + easeIn * 0.2
      );
      fb.group.scale.setScalar(Math.max(0.01, 1 - easeIn));
      fb.mesh.rotation.x += dt * 5.0;
    }
  }

  // Smooth eye group scaling for surprised/excited reactions (strictly around baseline)
  const eyeScaleSpeed = state === 'surprised' ? 12.0 : 8.0;
  if (rig.eyeLGroup) {
    rig.eyeLGroup.scale.x = damp(rig.eyeLGroup.scale.x, rig.base.eyeLScale.x * face.eyeScale, eyeScaleSpeed, dt);
    rig.eyeLGroup.scale.y = damp(rig.eyeLGroup.scale.y, rig.base.eyeLScale.y * face.eyeScale, eyeScaleSpeed, dt);
  }
  if (rig.eyeRGroup) {
    rig.eyeRGroup.scale.x = damp(rig.eyeRGroup.scale.x, rig.base.eyeRScale.x * face.eyeScale, eyeScaleSpeed, dt);
    rig.eyeRGroup.scale.y = damp(rig.eyeRGroup.scale.y, rig.base.eyeRScale.y * face.eyeScale, eyeScaleSpeed, dt);
  }

  // Smooth upper-eyelid blink & upward-gaze lift coordination (prevents iris/lid rim clipping)
  const upGazeLift = Math.max(0, -eyeAngles.irisPitch) * 0.42;
  const lidSpeed = face.lidL > 0.2 ? 26.0 : 9.5;
  if (rig.eyeLLid) {
    rig.eyeLLid.rotation.x = damp(
      rig.eyeLLid.rotation.x,
      rig.base.eyeLLidRotX + face.lidL - upGazeLift,
      lidSpeed,
      dt
    );
  }
  if (rig.eyeRLid) {
    rig.eyeRLid.rotation.x = damp(
      rig.eyeRLid.rotation.x,
      rig.base.eyeRLidRotX + face.lidR - upGazeLift,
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
