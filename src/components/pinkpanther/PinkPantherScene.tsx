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
  onTriggerJuggle?: () => void;
  onCursorActivity?: () => void;
  isJuggling?: boolean;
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
  onTriggerJuggle,
  onCursorActivity,
  isJuggling = false,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const callbacksRef = useRef({
    onSingleClick,
    onTripleClick,
    onCursorActivity,
  });
  useEffect(() => {
    callbacksRef.current = {
      onSingleClick,
      onTripleClick,
      onCursorActivity,
    };
  }, [onSingleClick, onTripleClick, onCursorActivity]);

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

    // Raycaster for direct 3D mesh clicks on Pink Panther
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
      recordPointerMovement(
        eyeTracker,
        e.clientX,
        e.clientY,
        window.innerWidth,
        window.innerHeight,
        performance.now()
      );
      callbacksRef.current.onCursorActivity?.();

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
      {loaded && onTriggerJuggle && (
        <div className="pointer-events-auto fixed right-6 sm:right-10 top-6 lg:top-8 z-30 flex items-center">
          <button
            type="button"
            data-testid="football-juggle-btn"
            aria-label="Play 5-second football juggle"
            title={isJuggling ? 'Juggling...' : 'Juggle football (5s)'}
            disabled={isJuggling}
            onClick={onTriggerJuggle}
            className={`group flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              isJuggling
                ? 'border-sky-400 bg-[#122645] text-white shadow-[0_0_20px_rgba(56,189,248,0.45)] scale-105'
                : 'border-zinc-700/80 bg-[#111520] text-zinc-200 hover:border-sky-400/70 hover:bg-[#162036] hover:text-white active:scale-95'
            }`}
          >
            {/* Clean Crisp Classic Soccer / Football SVG Icon */}
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className={isJuggling ? 'animate-spin' : 'transition-transform duration-200 group-hover:rotate-12'}
              style={isJuggling ? { animationDuration: '1.1s' } : undefined}
            >
              <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.6" />
              <polygon
                points="12,7.2 15.8,10 14.3,14.5 9.7,14.5 8.2,10"
                fill="currentColor"
                fillOpacity="0.88"
              />
              <path
                d="M12 2.75V7.2M20.8 9.2L15.8 10M17.5 19.3L14.3 14.5M6.5 19.3L9.7 14.5M3.2 9.2L8.2 10"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};
