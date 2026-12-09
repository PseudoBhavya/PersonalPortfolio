'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Check,
  CircleDot,
  Eye,
  Laugh,
  MessageCircle,
  Music,
  ScanEye,
  Shield,
  User,
  X,
  Zap,
} from 'lucide-react';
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

const CHEST_UP_ACTION_BUTTONS: ReadonlyArray<{
  id: PinkyActionButtonId;
  label: string;
  ariaLabel: string;
  testId: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}> = [
  { id: 'idle', label: 'Idle', ariaLabel: 'Play Idle animation', testId: 'pinky-action-idle', Icon: CircleDot },
  { id: 'dance', label: 'Dance', ariaLabel: 'Play Dance animation', testId: 'pinky-action-dance', Icon: Music },
  { id: 'folded', label: 'Folded', ariaLabel: 'Play Arms folded animation', testId: 'pinky-action-folded', Icon: Shield },
  { id: 'talk', label: 'Talk', ariaLabel: 'Play Talking animation', testId: 'pinky-action-talk', Icon: MessageCircle },
  { id: 'nod', label: 'Nod', ariaLabel: 'Play Nodding yes animation', testId: 'pinky-action-nod', Icon: Check },
  { id: 'shake', label: 'Shake', ariaLabel: 'Play Shaking head no animation', testId: 'pinky-action-shake', Icon: X },
  { id: 'hit', label: 'Hit', ariaLabel: 'Play Hit 2 reaction animation', testId: 'pinky-action-hit', Icon: Zap },
  { id: 'look', label: 'Look', ariaLabel: 'Play Look around animation', testId: 'pinky-action-look', Icon: Eye },
  { id: 'stand', label: 'Stand', ariaLabel: 'Play Standing animation', testId: 'pinky-action-stand', Icon: User },
  { id: 'laugh', label: 'Laugh', ariaLabel: 'Play Laugh 2 animation', testId: 'pinky-action-laugh', Icon: Laugh },
  { id: 'peek', label: 'Peek', ariaLabel: 'Play Peek animation', testId: 'pinky-action-peek', Icon: ScanEye },
];

/**
 * Transparent Three.js WebGL stage rendering Pink Panther strictly chest-up with smooth
 * THREE.AnimationMixer blending and right-side circular animation buttons (excluding ground drops).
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
    const updateResponsiveCamera = (w: number, h: number) => {
      camera.aspect = w / Math.max(h, 1);
      if (w >= 1024) {
        // Desktop: chest-up studio portrait centered cleanly clear of left chat & right 2-col button rack
        camera.fov = 28;
        camera.position.set(-0.20, 1.66, 2.12);
        camera.lookAt(-0.20, 1.63, 0.02);
      } else {
        // Mobile/tablet: chest-up framing positioned cleanly in upper viewport with full ear headroom
        camera.fov = 31;
        camera.position.set(0.0, 1.50, 2.68);
        camera.lookAt(0.0, 1.38, 0.02);
      }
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

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isVisible || document.visibilityState !== 'visible' || !engine || !rig) {
        return;
      }

      syncSnapshotClip(snapshotRef.current);
      engine.update(dt, reducedMotion);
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
          aria-label="Pink Panther chest-up animation controls"
          className="pointer-events-auto fixed right-3 sm:right-6 top-6 sm:top-1/2 sm:-translate-y-1/2 z-30 grid grid-cols-2 gap-x-2.5 gap-y-2.5 max-h-[calc(100vh-140px)] overflow-y-auto pr-1"
        >
          {CHEST_UP_ACTION_BUTTONS.map(({ id, label, ariaLabel, testId, Icon }) => {
            const isActive = activeAction === id;
            return (
              <div key={id} className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  data-testid={testId}
                  aria-label={ariaLabel}
                  aria-pressed={isActive}
                  title={label}
                  onClick={() => onTriggerAction(id)}
                  className={`group flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border transition-colors transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                    isActive
                      ? 'border-sky-400 bg-[#122645] text-white shadow-[0_0_16px_rgba(56,189,248,0.42)] scale-105'
                      : 'border-zinc-700 bg-[#111520] text-zinc-200 hover:border-sky-400 hover:bg-[#162036] hover:text-white active:scale-95'
                  }`}
                >
                  <Icon
                    size={17}
                    strokeWidth={1.85}
                    className={
                      isActive && id === 'dance'
                        ? 'animate-pulse'
                        : 'transition-transform duration-150 group-hover:scale-105'
                    }
                  />
                </button>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono tracking-wide border transition-colors ${
                    isActive
                      ? 'bg-[#122645] border-sky-400/70 text-sky-200'
                      : 'bg-[#0e111a] border-zinc-800 text-zinc-300'
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
