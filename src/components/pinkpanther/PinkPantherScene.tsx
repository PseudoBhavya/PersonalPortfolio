'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { CharacterControllerSnapshot } from './CharacterInteractionController';
import { createPinkPantherRig, type PinkPantherRig } from './PinkPantherModel';
import { createEyeTrackingState, recordPointerMovement } from './EyeTrackingController';
import { createBlinkState } from './FacialExpressionController';
import { createIdleControllerState } from './CharacterIdleController';
import { stepPinkPantherAnimator } from './PinkPantherAnimator';

interface PinkPantherSceneProps {
  snapshotRef: React.RefObject<CharacterControllerSnapshot>;
  onSingleClick?: () => void;
  onTripleClick?: () => void;
  onFootballClick?: () => void;
  onCursorActivity?: () => void;
  footballCount?: number;
  footballHintVisible?: boolean;
}

/**
 * Single transparent Three.js WebGL stage rendering Pink Panther on the right side
 * seamlessly integrated into the dark blue ambient background, with raycast-only
 * click detection for single-click visitor attention & triple-click surprise easter eggs.
 */
export const PinkPantherScene: React.FC<PinkPantherSceneProps> = ({
  snapshotRef,
  onSingleClick,
  onTripleClick,
  onFootballClick,
  onCursorActivity,
  footballCount = 0,
  footballHintVisible = false,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const callbacksRef = useRef({
    onSingleClick,
    onTripleClick,
    onFootballClick,
    onCursorActivity,
  });
  useEffect(() => {
    callbacksRef.current = {
      onSingleClick,
      onTripleClick,
      onFootballClick,
      onCursorActivity,
    };
  }, [onSingleClick, onTripleClick, onFootballClick, onCursorActivity]);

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

    const camera = new THREE.PerspectiveCamera(31, width / Math.max(height, 1), 0.1, 25);
    const updateResponsiveCamera = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      camera.aspect = aspect;
      if (w >= 1024) {
        // Desktop: elevated portrait angle looking slightly down over nose so eyes/upper face
        // stay 100% unobstructed and face sits comfortably near the middle of the right side
        camera.fov = 31;
        camera.position.set(-0.36, 2.06, 2.38);
        camera.lookAt(-0.44, 1.74, 0.04);
      } else {
        // Mobile/tablet: keep Pinky + head-top soccer ball fully framed cleanly above chat panel
        camera.fov = 35;
        camera.position.set(0.02, 1.96, 2.88);
        camera.lookAt(0.0, 1.5, 0.04);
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

    // Ambient & cinematic blue studio lighting matched to dark-blue atmospheric gradient
    const ambient = new THREE.AmbientLight(0xc2daff, 0.72);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x091324, 0.9);
    hemi.position.set(0, 3.5, 0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf1f5ff, 1.72);
    keyLight.position.set(1.8, 3.4, 2.8);
    scene.add(keyLight);

    const blueRim = new THREE.DirectionalLight(0x3b82f6, 1.65);
    blueRim.position.set(-2.4, 2.2, -1.8);
    scene.add(blueRim);

    const softBlueFill = new THREE.PointLight(0x2563eb, 1.3, 4.5, 1.7);
    softBlueFill.position.set(1.2, 1.65, -0.85);
    scene.add(softBlueFill);

    let rig: PinkPantherRig | null = null;
    const eyeTracker = createEyeTrackingState();
    const blinkState = createBlinkState();
    const idleState = createIdleControllerState();
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    createPinkPantherRig(maxAniso)
      .then((builtRig) => {
        if (disposed) {
          builtRig.disposeMaterials();
          return;
        }
        rig = builtRig;
        scene.add(builtRig.pivotGroup);
        renderer.render(scene, camera);
        setLoaded(true);
      })
      .catch((err) => {
        console.error('Failed to load Pink Panther 3D model:', err);
        if (!disposed) {
          setLoadError('Unable to load Pink Panther 3D model.');
        }
      });

    // Raycaster for direct 3D mesh clicks: football checked FIRST so it never triggers Pinky's click
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const recentClickTimes: number[] = [];
    let isHoveringPinky = false;

    const hitTestTarget = (
      clientX: number,
      clientY: number,
      target?: EventTarget | null
    ): 'football' | 'pinky' | null => {
      if (!rig) return null;
      if (
        target instanceof HTMLElement &&
        target.closest('button, a, input, textarea, [role="button"]')
      ) {
        return null;
      }
      const rect = domEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.intersectObject(rig.football.group, true).length > 0) {
        return 'football';
      }
      if (raycaster.intersectObject(rig.modelRoot, true).length > 0) {
        return 'pinky';
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      recordPointerMovement(
        eyeTracker,
        e.clientX,
        e.clientY,
        window.innerWidth,
        window.innerHeight,
        performance.now()
      );
      callbacksRef.current.onCursorActivity?.();

      const overCharacter = hitTestTarget(e.clientX, e.clientY, e.target) !== null;
      if (overCharacter !== isHoveringPinky) {
        isHoveringPinky = overCharacter;
        document.body.style.cursor = overCharacter ? 'pointer' : '';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const hit = hitTestTarget(e.clientX, e.clientY, e.target);
      if (!hit) return;

      if (hit === 'football') {
        callbacksRef.current.onFootballClick?.();
        return;
      }

      const now = performance.now();
      recentClickTimes.push(now);
      // Keep only clicks within 650ms window for clean single vs triple click detection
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

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        recordPointerMovement(
          eyeTracker,
          e.touches[0].clientX,
          e.touches[0].clientY,
          window.innerWidth,
          window.innerHeight,
          performance.now()
        );
        callbacksRef.current.onCursorActivity?.();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('touchmove', onTouchMove, { passive: true });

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

    // Pause render loop when offscreen or backgrounded for MacBook Air M2 battery efficiency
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
    const startTime = performance.now();
    let lastTime = startTime;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isVisible || document.visibilityState !== 'visible' || !rig) {
        return;
      }

      const elapsed = (now - startTime) / 1000;
      stepPinkPantherAnimator(
        rig,
        snapshotRef.current,
        eyeTracker,
        blinkState,
        idleState,
        elapsed,
        dt,
        now,
        reducedMotion
      );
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
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', onResize);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
      if (isHoveringPinky) {
        document.body.style.cursor = '';
      }
      if (rig) {
        rig.disposeMaterials();
      }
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
      {loaded && (footballCount > 0 || footballHintVisible) && (
        <div className="pointer-events-none fixed right-6 sm:right-12 top-6 lg:top-8 z-20 flex items-center">
          <span
            data-testid="football-hud"
            className="px-3 py-1.5 rounded bg-[#14161c] border border-zinc-800 text-[12px] font-medium tracking-[0.04em] text-zinc-200"
          >
            {footballCount > 0 ? `${footballCount}/5` : 'Tap the ball 5 times...'}
          </span>
        </div>
      )}
    </div>
  );
};
