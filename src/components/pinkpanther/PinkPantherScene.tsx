'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Music, Skull } from 'lucide-react';
import type {
  CharacterControllerSnapshot,
  PinkyActionButtonId,
} from './CharacterInteractionController';
import { createPinkPantherRig, type PinkPantherRig } from './PinkPantherModel';
import {
  PinkPantherAnimationEngine,
  type PinkyAnimationKey,
} from './PinkPantherAnimator';

interface PinkPantherSceneProps {
  snapshotRef: React.RefObject<CharacterControllerSnapshot>;
  activeAction: PinkyActionButtonId | null;
  onTriggerAction: (action: PinkyActionButtonId) => void;
  onClipFinished: (clip: PinkyAnimationKey) => void;
  onSingleClick?: () => void;
  onTripleClick?: () => void;
}

const ACTION_BUTTONS: ReadonlyArray<{
  id: PinkyActionButtonId;
  label: string;
  ariaLabel: string;
  testId: string;
}> = [
    {
      id: 'dance',
      label: 'Dance',
      ariaLabel: 'Play Dance animation',
      testId: 'pinky-action-dance',
    },
    {
      id: 'death',
      label: 'Death',
      ariaLabel: 'Play Death 3 animation',
      testId: 'pinky-action-death',
    },
    {
      id: 'bow',
      label: 'Bow',
      ariaLabel: 'Play Bow animation',
      testId: 'pinky-action-bow',
    },
  ];

function BowIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={active ? 'scale-105' : 'transition-transform duration-150 group-hover:scale-105'}
    >
      {/* Person taking a graceful stage bow */}
      <circle cx="15.5" cy="6.5" r="2.25" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M8.5 19.5L9.2 13.8C9.35 12.6 10.25 11.6 11.45 11.35L15.6 10.5C16.7 10.25 17.8 11.05 17.85 12.15L18.1 15.2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.2 19.5L11.6 14.4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M5.5 20.5H19.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
    </svg>
  );
}

/**
 * Transparent Three.js WebGL stage rendering Pink Panther using THREE.AnimationMixer
 * across all 13 baked skeletal clips plus the 3 right-side circular action controls
 * (Dance, Death, Bow).
 */
export const PinkPantherScene: React.FC<PinkPantherSceneProps> = ({
  snapshotRef,
  activeAction,
  onTriggerAction,
  onClipFinished,
  onSingleClick,
  onTripleClick,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const callbacksRef = useRef({
    onSingleClick,
    onTripleClick,
    onClipFinished,
  });

  useEffect(() => {
    callbacksRef.current = {
      onSingleClick,
      onTripleClick,
      onClipFinished,
    };
  }, [onSingleClick, onTripleClick, onClipFinished]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let isVisible = true;
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedMotionQuery.matches;

    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(28, width / Math.max(height, 1), 0.1, 25);
    const camState = {
      isDesktop: width >= 1024,
      basePos: new THREE.Vector3(-0.32, 1.66, 2.06),
      baseLook: new THREE.Vector3(-0.32, 1.63, 0.02),
      curPos: new THREE.Vector3(-0.32, 1.66, 2.06),
      curLook: new THREE.Vector3(-0.32, 1.63, 0.02),
    };
    const updateResponsiveCamera = (w: number, h: number) => {
      camera.aspect = w / Math.max(h, 1);
      camState.isDesktop = w >= 1024;
      if (camState.isDesktop) {
        // Desktop: chest-up studio portrait with generous headroom above ears and zero legs visible
        camera.fov = 28;
        camState.basePos.set(-0.32, 1.66, 2.06);
        camState.baseLook.set(-0.32, 1.63, 0.02);
      } else {
        // Mobile/tablet: chest-up framing positioned cleanly in upper viewport with full ear headroom
        camera.fov = 31;
        camState.basePos.set(0.0, 1.50, 2.68);
        camState.baseLook.set(0.0, 1.38, 0.02);
      }
      camState.curPos.copy(camState.basePos);
      camState.curLook.copy(camState.baseLook);
      camera.position.copy(camState.curPos);
      camera.lookAt(camState.curLook);
      camera.updateProjectionMatrix();
    };
    updateResponsiveCamera(width, height);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const applyRendererSize = (w: number, h: number) => {
      const mobileCap = w < 768 ? 1.5 : 2;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileCap));
      renderer.setSize(w, h);
    };
    applyRendererSize(width, height);

    const domEl = renderer.domElement;
    domEl.className = 'block w-full h-full pointer-events-none select-none';
    host.appendChild(domEl);

    // Ambient & studio key/rim lighting matched to the dark-blue gradient backdrop
    const ambient = new THREE.AmbientLight(0xc2daff, 0.78);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x091324, 0.92);
    hemi.position.set(0, 3.5, 0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf1f5ff, 1.75);
    keyLight.position.set(1.9, 3.4, 2.9);
    scene.add(keyLight);

    const blueRim = new THREE.DirectionalLight(0x3b82f6, 1.65);
    blueRim.position.set(-2.4, 2.2, -1.8);
    scene.add(blueRim);

    const softBlueFill = new THREE.PointLight(0x2563eb, 1.25, 5.0, 1.7);
    softBlueFill.position.set(1.2, 1.5, -0.9);
    scene.add(softBlueFill);

    let rig: PinkPantherRig | null = null;
    let engine: PinkPantherAnimationEngine | null = null;
    let lastCommandSeq = -1;
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const syncSnapshotClip = (snap: CharacterControllerSnapshot) => {
      if (!engine || lastCommandSeq === snap.clipCommandSeq) return;
      lastCommandSeq = snap.clipCommandSeq;
      const issuedClip = snap.clip;
      engine.play(issuedClip, {
        fadeDuration: snap.fadeDurationSec,
        forceRestart: true,
        onFinished: () => {
          callbacksRef.current.onClipFinished(issuedClip);
        },
      });
    };

    createPinkPantherRig(maxAniso)
      .then((builtRig) => {
        if (disposed) {
          builtRig.disposeMaterials();
          return;
        }
        rig = builtRig;
        scene.add(builtRig.pivotGroup);
        engine = new PinkPantherAnimationEngine(builtRig);
        lastCommandSeq = -1;
        syncSnapshotClip(snapshotRef.current);
        engine.update(0.016, reducedMotion);
        renderer.render(scene, camera);
        setLoaded(true);
      })
      .catch((err) => {
        console.error('Failed to load Pink Panther 3D model:', err);
        if (!disposed) {
          setLoadError('Unable to load Pink Panther 3D model.');
        }
      });

    // Raycaster for direct 3D clicks on Pink Panther (single-click nod / triple-click reaction)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const recentClickTimes: number[] = [];
    let isHoveringPinky = false;

    const hitTestPinky = (
      clientX: number,
      clientY: number,
      target?: EventTarget | null
    ): boolean => {
      if (!rig) return false;
      if (
        target instanceof HTMLElement &&
        target.closest('button, a, input, textarea, [role="button"]')
      ) {
        return false;
      }
      const rect = domEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObject(rig.modelRoot, true).length > 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      const overCharacter = hitTestPinky(e.clientX, e.clientY, e.target);
      if (overCharacter !== isHoveringPinky) {
        isHoveringPinky = overCharacter;
        document.body.style.cursor = overCharacter ? 'pointer' : '';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (!hitTestPinky(e.clientX, e.clientY, e.target)) return;

      const now = performance.now();
      recentClickTimes.push(now);
      while (recentClickTimes.length > 0 && now - recentClickTimes[0] > 650) {
        recentClickTimes.shift();
      }

      if (recentClickTimes.length >= 3) {
        recentClickTimes.length = 0;
        callbacksRef.current.onTripleClick?.();
      } else {
        callbacksRef.current.onSingleClick?.();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      updateResponsiveCamera(w, h);
      applyRendererSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(host);

    const onVisibilityChange = () => {
      isVisible = document.visibilityState === 'visible';
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    let rafId = 0;
    let lastTime = performance.now();

    const tmpTargetPos = new THREE.Vector3();
    const tmpTargetLook = new THREE.Vector3();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      // Strict delta clamp so tab switches or frame drops never jump skeletal poses
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isVisible || document.visibilityState !== 'visible' || !engine || !rig) {
        return;
      }

      const snap = snapshotRef.current;
      syncSnapshotClip(snap);
      engine.update(dt, reducedMotion);

      // Gentle chest-safe camera pitch offset during Bow so bowing torso/head stay framed without revealing legs
      const activeClip = engine.getActiveKey();
      const yDip = activeClip === 'Bow' ? -0.25 : activeClip === 'Death 3' ? -0.14 : 0;
      const zPull = activeClip === 'Bow' ? 0.16 : 0;
      tmpTargetPos.set(camState.basePos.x, camState.basePos.y + yDip, camState.basePos.z + zPull);
      tmpTargetLook.set(camState.baseLook.x, camState.baseLook.y + yDip, camState.baseLook.z);
      const dampAlpha = 1 - Math.exp(-6.5 * dt);
      camState.curPos.lerp(tmpTargetPos, dampAlpha);
      camState.curLook.lerp(tmpTargetLook, dampAlpha);
      camera.position.copy(camState.curPos);
      camera.lookAt(camState.curLook);

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
      if (isHoveringPinky) {
        document.body.style.cursor = '';
      }
      engine?.dispose();
      rig?.disposeMaterials();
      scene.clear();
      if (domEl.parentNode) domEl.parentNode.removeChild(domEl);
      renderer.dispose();
    };
  }, [snapshotRef]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {!loaded && !loadError && (
        <div className="hidden lg:flex fixed right-[20%] top-1/2 -translate-y-1/2 text-xs font-mono text-sky-300/60 tracking-wider">
          Loading Pinky...
        </div>
      )}
      {loadError && (
        <div className="hidden lg:flex fixed right-[14%] top-1/2 -translate-y-1/2 text-xs font-mono text-zinc-400">
          {loadError}
        </div>
      )}

      {loaded && (
        <div
          aria-label="Pink Panther action controls"
          className="pointer-events-auto fixed right-4 sm:right-8 top-6 sm:top-1/2 sm:-translate-y-1/2 z-30 flex flex-col items-center gap-3.5"
        >
          {ACTION_BUTTONS.map((btn) => {
            const isActive = activeAction === btn.id;
            return (
              <div key={btn.id} className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  data-testid={btn.testId}
                  aria-label={btn.ariaLabel}
                  aria-pressed={isActive}
                  title={btn.label}
                  onClick={() => onTriggerAction(btn.id)}
                  className={`group flex h-12 w-12 items-center justify-center rounded-full border transition-colors transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${isActive
                    ? 'border-sky-400 bg-[#122645] text-white shadow-[0_0_18px_rgba(56,189,248,0.42)] scale-105'
                    : 'border-zinc-700 bg-[#111520] text-zinc-200 hover:border-sky-400 hover:bg-[#162036] hover:text-white active:scale-95'
                    }`}
                >
                  {btn.id === 'dance' && (
                    <Music
                      size={19}
                      strokeWidth={1.85}
                      className={isActive ? 'animate-pulse' : 'transition-transform duration-150 group-hover:scale-105'}
                    />
                  )}
                  {btn.id === 'death' && (
                    <Skull
                      size={19}
                      strokeWidth={1.85}
                      className="transition-transform duration-150 group-hover:scale-105"
                    />
                  )}
                  {btn.id === 'bow' && <BowIcon active={isActive} />}
                </button>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono tracking-wide border transition-colors ${isActive
                    ? 'bg-[#122645] border-sky-400/70 text-sky-200'
                    : 'bg-[#0e111a] border-zinc-800 text-zinc-300'
                    }`}
                >
                  {btn.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
