'use client';

import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { playSoftClickSound } from '@/lib/utils';
import { useAudio } from '@/context/AudioContext';

const TechStackPanel = lazy(() => import('../techstack/TechStackPanel'));
const RubiksCubeModal = lazy(() =>
  import('../rubiks/RubiksCubeModal').then((m) => ({ default: m.RubiksCubeModal }))
);
const AboutPanel = lazy(() =>
  import('../pinkpanther/AboutPanel').then((m) => ({ default: m.AboutPanel }))
);
const NotebookResumeStudio = lazy(() => import('../resume/NotebookResumeStudio'));
const JourneyPanel = lazy(() => import('../globe/JourneyPanel'));
const AmbientSoundPanel = lazy(() => import('../audio/AmbientSoundPanel'));
const ContactPanel = lazy(() => import('../contact/IosAboutPhoneModal'));
const ArcadeConsolePanel = lazy(() => import('../arcade/ArcadeConsolePanel'));
import { BallPitLoader } from '../ui/BallPitLoader';
import {
  getDeskProgressSnapshot,
  markDeskEnteredOnce,
  startDeskPreload,
} from '@/lib/deskPreloader';
import {
  ROOM_MODEL_URL,
  TABLE_MODEL_URL,
  TABLE_TOP_Y,
  DESK_3D_OBJECTS,
  type Desk3DObjectId,
  type Desk3DObjectSpec,
} from './deskSceneConfig';
import {
  createStudioRoomTextures,
  buildStudioRoomProps,
  type StudioRoomPropsHandle,
} from './studioRoom';
import {
  DeskEntranceController,
  getOverviewCameraPose,
  getDeskHeroCameraPose,
  getObjectEntranceGleam,
  getMarkerRevealFactor,
} from './deskEntranceAnimation';
import { DeskIdleChoreographer } from './deskIdleChoreography';
import { BhavyaTvController, type TvUiSnapshot } from './bhavyaTvController';
import { buildTvRemoteProp, type TvRemoteHandle } from './tvRemoteProp';
import { TV_CONFIG, type TvGitHubRepoEntry } from '@/data/channels';
import { BhavyaTvHud } from '../tv/BhavyaTvHud';
import {
  ConstellationModeController,
  type ConstellationPhase,
} from './constellationController';
import { ConstellationHud } from '../globe/ConstellationHud';
import { ConstellationAudioController } from '../globe/constellationAudio';
import type { PlacedStar } from '@/data/constellations';

interface DeskWorkspaceProps {
  onBack: () => void;
}

interface LiveObjectEntry {
  spec: Desk3DObjectSpec;
  outerGroup: THREE.Group;
  innerPivot: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  baseX: number;
  baseY: number;
  baseRotY: number;
  hoverAmount: number;
  markerAnchorLocalY: number;
}

interface AmbientDeskObjectEntry {
  spec: Desk3DObjectSpec;
  outerGroup: THREE.Group;
  innerPivot: THREE.Group;
  baseX: number;
  baseY: number;
}

interface SpeakerMusicFx {
  rings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }>;
  spokes: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; angle: number }>;
  frontZ: number;
  dispose: () => void;
}

export const DeskWorkspace: React.FC<DeskWorkspaceProps> = ({ onBack }) => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { isPlaying, isMuted } = useAudio();

  const [hoveredId, setHoveredId] = useState<Desk3DObjectId | null>(null);
  const [selectedPanel, setSelectedPanel] = useState<string | null>(null);
  const [sceneLoaded, setSceneLoaded] = useState(false);
  const [tvSnapshot, setTvSnapshot] = useState<TvUiSnapshot | null>(null);
  const [embedFallbackUrl, setEmbedFallbackUrl] = useState<string | null>(null);
  const [constellationPhase, setConstellationPhase] = useState<ConstellationPhase>('closed');
  const [hoveredSkyStar, setHoveredSkyStar] = useState<PlacedStar | null>(null);
  const [selectedSkyStar, setSelectedSkyStar] = useState<PlacedStar | null>(null);
  const [skyListViewOpen, setSkyListViewOpen] = useState(false);
  const [skyMuted, setSkyMuted] = useState(false);

  const [showBallLoader, setShowBallLoader] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const hasDeepPanel = new URLSearchParams(window.location.search).has('panel');
    if (hasDeepPanel) return false;
    return !getDeskProgressSnapshot().allCached;
  });
  const [loaderRevealed, setLoaderRevealed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const hasDeepPanel = new URLSearchParams(window.location.search).has('panel');
    if (hasDeepPanel) return true;
    return getDeskProgressSnapshot().allCached;
  });

  const hoveredIdRef = useRef<Desk3DObjectId | null>(null);
  const selectedPanelRef = useRef<string | null>(null);
  const showBallLoaderRef = useRef<boolean>(showBallLoader);
  const reducedMotionRef = useRef<boolean>(prefersReducedMotion);
  const musicActiveRef = useRef<boolean>(isPlaying && !isMuted);
  const idleCtrlRef = useRef<DeskIdleChoreographer | null>(null);
  const tvCtrlRef = useRef<BhavyaTvController | null>(null);
  const constellationCtrlRef = useRef<ConstellationModeController | null>(null);
  const openConstellationRef = useRef<(() => void) | null>(null);
  const exitConstellationRef = useRef<(() => void) | null>(null);
  const exitConstellationImmediateRef = useRef<(() => void) | null>(null);
  const selectSkyStarRef = useRef<((starId: string | null) => void) | null>(null);
  const selectConstellationRef = useRef<((constellationId: string) => void) | null>(null);
  const skyListViewOpenRef = useRef(false);
  const skyAudioRef = useRef<ConstellationAudioController | null>(null);
  const skyFadeRef = useRef<HTMLDivElement | null>(null);
  const skyHoverLabelRef = useRef<HTMLDivElement | null>(null);
  const constellationLabelRefs = useRef<Partial<Record<string, HTMLButtonElement | null>>>({});
  const pendingDeepLiveRef = useRef(false);
  const startEntranceRef = useRef<(() => void) | null>(null);
  const markerRefs = useRef<Partial<Record<Desk3DObjectId, HTMLButtonElement | null>>>({});
  const markerRingRefs = useRef<Partial<Record<Desk3DObjectId, HTMLSpanElement | null>>>({});
  const hoverLabelRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const frameGuideRef = useRef<HTMLDivElement | null>(null);
  const controlsHintRef = useRef<HTMLSpanElement | null>(null);
  const liveTvBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    hoveredIdRef.current = hoveredId;
  }, [hoveredId]);

  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion;
    idleCtrlRef.current?.setReducedMotion(prefersReducedMotion);
    tvCtrlRef.current?.setReducedMotion(prefersReducedMotion);
    constellationCtrlRef.current?.setReducedMotion(prefersReducedMotion);
  }, [prefersReducedMotion]);

  useEffect(() => {
    musicActiveRef.current = isPlaying && !isMuted;
  }, [isPlaying, isMuted]);

  useEffect(() => {
    skyListViewOpenRef.current = skyListViewOpen;
  }, [skyListViewOpen]);

  useEffect(() => {
    skyAudioRef.current?.setMuted(skyMuted);
  }, [skyMuted]);

  useEffect(() => {
    selectedPanelRef.current = selectedPanel;
    if (selectedPanel) {
      hoveredIdRef.current = null;
      idleCtrlRef.current?.setPaused(true);
    } else {
      idleCtrlRef.current?.setPaused(false);
    }
  }, [selectedPanel]);

  const openPanel = useCallback((panelId: string) => {
    playSoftClickSound(0.45);
    hoveredIdRef.current = null;
    setHoveredId(null);
    setSelectedPanel(panelId);
  }, []);

  // URL Query listener for direct panel deep linking
  useEffect(() => {
    const checkTargetPanel = () => {
      const params = new URLSearchParams(window.location.search);
      const id = params.get('panel');
      if (id) {
        if (id === 'keyboard' || id === 'basketball' || id === 'tech-stack') setSelectedPanel('basketball');
        else if (id === 'rubiks-cube' || id === 'rubiks') setSelectedPanel('rubiks-cube');
        else if (id === 'projects' || id === 'monitor' || id === 'left-monitor') {
          if (tvCtrlRef.current) {
            tvCtrlRef.current.enterLiveMode();
          } else {
            pendingDeepLiveRef.current = true;
          }
        }
        else if (id === 'laptop' || id === 'profile' || id === 'about' || id === 'macbook') setSelectedPanel('laptop');
        else if (id === 'notebook' || id === 'typing' || id === 'challenge') setSelectedPanel('notebook');
        else if (id === 'smartphone' || id === 'contact' || id === 'phone') setSelectedPanel('smartphone');
        else if (id === 'headphones' || id === 'audio' || id === 'sound') setSelectedPanel('ambient-sound');
      }
    };
    checkTargetPanel();
    window.addEventListener('popstate', checkTargetPanel);
    return () => window.removeEventListener('popstate', checkTargetPanel);
  }, []);

  // Keyboard navigation: Escape key closes active panel (ArcadeConsolePanel manages its own nested Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedPanelRef.current === 'arcade') return;
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') {
          (document.activeElement as HTMLElement | null)?.blur();
          return;
        }
        setSelectedPanel(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Three.js 3D Room + Table + Objects Stage
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let disposed = false;

    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090d16');

    const aspect = width / Math.max(height, 1);
    const hasDeepPanel =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('panel');
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const skipIntro = hasDeepPanel || prefersReducedMotion;

    const overviewPose = getOverviewCameraPose(aspect);
    const heroPose = getDeskHeroCameraPose(aspect);
    const initialPose = skipIntro ? heroPose : overviewPose;

    const camera = new THREE.PerspectiveCamera(initialPose.fov, aspect, 0.05, 45);
    camera.position.copy(initialPose.position);

    const entranceCtrl = new DeskEntranceController(skipIntro);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const enhanceTextureQuality = (mat: THREE.Material) => {
      const m = mat as THREE.MeshStandardMaterial;
      const texKeys: Array<keyof THREE.MeshStandardMaterial> = [
        'map',
        'emissiveMap',
        'normalMap',
        'roughnessMap',
        'metalnessMap',
        'aoMap',
      ];
      for (const k of texKeys) {
        const tex = m[k] as THREE.Texture | null | undefined;
        if (tex && tex.isTexture) {
          tex.anisotropy = maxAniso;
          tex.needsUpdate = true;
        }
      }
    };

    const domEl = renderer.domElement;
    domEl.className = 'block w-full h-full touch-none outline-none';
    host.appendChild(domEl);

    // Environment reflections built asynchronously inside initScene after initial loader paint
    let envRT: THREE.WebGLRenderTarget | null = null;

    // Free damped camera controls clamped cleanly inside studio walls up to the table-and-room vista
    const controls = new OrbitControls(camera, domEl);
    controls.target.copy(initialPose.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.enableRotate = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 0.55;
    controls.maxDistance = 2.62;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minAzimuthAngle = -0.82;
    controls.maxAzimuthAngle = 0.82;
    controls.update();

    // Cancel entrance camera glide immediately on any deliberate user camera input
    const cancelEntranceOnUserInput = () => {
      if (!entranceCtrl.isDone()) {
        entranceCtrl.cancel();
      }
    };
    domEl.addEventListener('wheel', cancelEntranceOnUserInput, { capture: true, passive: true });

    // 1. Dimmed global room ambient & sky-to-floor bounce (deep slate/navy shadow base)
    const ambientLight = new THREE.AmbientLight(0x1a2234, 0.08);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x1e2b45, 0x080b12, 0.08);
    hemiLight.position.set(0, 4, 0);
    scene.add(hemiLight);

    // Heavily dimmed soft overhead fill so the tripod floor lamp dominates as primary key
    const keyLight = new THREE.DirectionalLight(0xaec2e6, 0.06);
    keyLight.position.set(1.4, 3.2, 2.2);
    keyLight.castShadow = false;
    scene.add(keyLight);

    // Subtle cool left fill keeping silhouette edges legible without brightening walls
    const fillLight = new THREE.DirectionalLight(0x526b96, 0.04);
    fillLight.position.set(-2.2, 2.0, 1.6);
    scene.add(fillLight);

    // 2. Subtle cool blue/violet rim light behind desk & slat wall to separate dark silhouettes
    const rimLight = new THREE.DirectionalLight(0x4a6fa5, 0.44);
    rimLight.position.set(-1.35, 2.25, -1.65);
    scene.add(rimLight);

    // 3. Screen glow sources: diffused laptop & OLED TV glow illuminating keyboard, mouse & desk mat without deck hotspots
    const laptopScreenGlow = new THREE.PointLight(0x9db8ff, 0.30, 0.78, 2.0);
    laptopScreenGlow.position.set(0.0, 0.91, 0.12);
    scene.add(laptopScreenGlow);

    const tvScreenGlow = new THREE.PointLight(0x8bb2ff, 0.34, 1.45, 2.0);
    tvScreenGlow.position.set(0.0, 1.12, -0.42);
    scene.add(tvScreenGlow);

    // Sweeping highlight handle (kept inactive by default)
    const sweepLight = new THREE.PointLight(0xffe7bd, 0, 2.5, 1.5);
    sweepLight.position.set(-1.3, 1.38, 0.34);
    scene.add(sweepLight);

    const studioTextures = createStudioRoomTextures(maxAniso);
    let roomPropsHandle: StudioRoomPropsHandle | null = null;

    THREE.Cache.enabled = true;
    startDeskPreload();

    const loader = new GLTFLoader();
    const loadGltfOnce = (url: string, timeoutMs: number) =>
      Promise.race([
        loader.loadAsync(url),
        new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error(`Timeout loading ${url}`)), timeoutMs)
        ),
      ]);
    const loadGltfWithTimeout = async (url: string, timeoutMs = 28_000) => {
      try {
        return await loadGltfOnce(url, timeoutMs);
      } catch {
        await new Promise((r) => window.setTimeout(r, 250));
        return loadGltfOnce(url, timeoutMs);
      }
    };

    const liveObjects: LiveObjectEntry[] = [];
    const ambientObjects: AmbientDeskObjectEntry[] = [];
    const speakerFxList: SpeakerMusicFx[] = [];
    const interactiveRoots: THREE.Object3D[] = [];
    let tvController: BhavyaTvController | null = null;
    let tvRemote: TvRemoteHandle | null = null;
    let laptopScreenTex: THREE.Texture | null = null;
    let laptopScreenVideo: HTMLVideoElement | null = null;
    let tvScreenWorldBounds: {
      minX: number;
      maxX: number;
      minY: number;
      maxY: number;
      z: number;
    } | null = null;
    const skyAudio = new ConstellationAudioController();
    skyAudioRef.current = skyAudio;

    const constellationCtrl = new ConstellationModeController(
      reducedMotionRef.current,
      window.innerWidth < 768,
      {
        onPhaseChange: (phase) => {
          if (!disposed) {
            setConstellationPhase(phase);
            if (phase === 'closed') {
              setSkyListViewOpen(false);
              skyAudio.stopAndCleanup();
            }
          }
        },
        onHoverStarChange: (star) => {
          if (!disposed) setHoveredSkyStar(star);
        },
        onSelectStarChange: (star) => {
          if (!disposed) {
            setSelectedSkyStar(star);
            if (star) {
              skyAudio.markUserInteraction();
              skyAudio.playChime();
            }
          }
        },
      }
    );
    constellationCtrlRef.current = constellationCtrl;
    const globeWorldCenter = new THREE.Vector3(0.81, 0.94, -0.23);

    openConstellationRef.current = () => {
      if (constellationCtrl.isActive() || selectedPanelRef.current) return;
      entranceCtrl.cancel();
      tvController?.recordActivity();
      if (tvController?.getSnapshot().liveMode) {
        tvController.exitLiveMode();
      }
      idleChoreographer.setPaused(true);
      hoveredIdRef.current = null;
      setHoveredId(null);
      setSkyListViewOpen(false);
      controls.enabled = false;
      void skyAudio.prepare();
      skyAudio.markUserInteraction();
      constellationCtrl.startEnter(camera, controls.target, globeWorldCenter);
    };

    exitConstellationRef.current = () => {
      if (!constellationCtrl.isActive()) return;
      setSkyListViewOpen(false);
      skyAudio.stopAndCleanup();
      constellationCtrl.startExit(camera, controls.target);
      if (!constellationCtrl.isActive()) {
        if (skyFadeRef.current) skyFadeRef.current.style.opacity = '0';
        const prevDamp = controls.enableDamping;
        controls.enableDamping = false;
        controls.update();
        controls.enableDamping = prevDamp;
        controls.enabled = true;
        idleChoreographer.setPaused(false);
      }
    };

    exitConstellationImmediateRef.current = () => {
      setSkyListViewOpen(false);
      skyAudio.stopAndCleanup();
      constellationCtrl.forceImmediateExit(camera, controls.target);
      if (skyFadeRef.current) skyFadeRef.current.style.opacity = '0';
      const prevDamp = controls.enableDamping;
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = prevDamp;
      controls.enabled = true;
      idleChoreographer.setPaused(false);
    };

    selectSkyStarRef.current = (starId: string | null) => {
      constellationCtrl.selectStar(starId);
    };

    selectConstellationRef.current = (constellationId: string) => {
      constellationCtrl.flyToConstellation(constellationId);
    };

    const idleChoreographer = new DeskIdleChoreographer(
      DESK_3D_OBJECTS.map((o) => o.id),
      reducedMotionRef.current
    );
    idleCtrlRef.current = idleChoreographer;

    const yieldFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

    // Staged loader: 1) Empty Room -> 2) Modern Table -> 3) Tabletop Objects
    const initScene = async () => {
      try {
        await yieldFrame();
        if (disposed) return;

        // Low-intensity studio environment reflections built off the initial mount frame
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        const envScene = new RoomEnvironment();
        envRT = pmremGenerator.fromScene(envScene, 0.04);
        scene.environment = envRT.texture;
        scene.environmentIntensity = 0.12;
        envScene.dispose();
        pmremGenerator.dispose();
        await yieldFrame();
        if (disposed) return;

        const [roomResult, tableResult] = await Promise.allSettled([
          loadGltfWithTimeout(ROOM_MODEL_URL),
          loadGltfWithTimeout(TABLE_MODEL_URL),
        ]);
        if (disposed) return;

        // 1. Place Empty Room around the desk with plaster walls, hardwood floor & studio decor
        if (roomResult.status === 'fulfilled') {
          const roomGroup = roomResult.value.scene;
          roomGroup.scale.set(0.46, 0.55, 0.58);
          roomGroup.updateMatrixWorld(true);
          const roomBox = new THREE.Box3().setFromObject(roomGroup);
          roomGroup.position.set(0, -roomBox.min.y, 1.85); // Cozy studio room with visible corners & rear wall at z ≈ -1.0m
          roomGroup.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.receiveShadow = true;
              const n = mesh.name.toLowerCase();
              let wallHex = '#a6bac8'; // Pale muted sky-sage side walls
              let side: THREE.Side = THREE.DoubleSide;
              let roughness = 0.92;
              let wallMap: THREE.Texture | null = studioTextures.wallPlasterMap;
              if (n.includes('cube__0')) {
                // Replaced by world-scale oak plank floor in studioRoom.ts at y = 0.002
                mesh.visible = false;
                return;
              } else if (n.includes('cube004')) {
                wallHex = '#6d8798'; // Architectural Nordic slate-blue rear accent wall
                roughness = 0.9;
              } else if (n.includes('cube005')) {
                wallHex = '#e7edf2'; // Clean off-white ceiling
                roughness = 0.95;
                side = THREE.FrontSide;
                wallMap = null;
              } else if (n.includes('cube001')) {
                wallHex = '#a6bac8';
                side = THREE.FrontSide;
              }
              mesh.material = new THREE.MeshStandardMaterial({
                map: wallMap,
                color: new THREE.Color(wallHex),
                roughness,
                metalness: 0.01,
                side,
              });
            }
          });
          scene.add(roomGroup);
        }
        await yieldFrame();
        if (disposed) return;
        roomPropsHandle = buildStudioRoomProps(studioTextures);
        scene.add(roomPropsHandle.root);
        await yieldFrame();
        if (disposed) return;

        // 2. Place Modern Table centered cleanly on the floor (top surface = 0.78m)
        if (tableResult.status === 'fulfilled') {
          const tableGroup = tableResult.value.scene;
          const tableBox = new THREE.Box3().setFromObject(tableGroup);
          const tableCenter = new THREE.Vector3();
          tableBox.getCenter(tableCenter);
          tableGroup.position.set(-tableCenter.x, -tableBox.min.y, -tableCenter.z);
          tableGroup.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              if (mesh.material) {
                const ms = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                ms.forEach((mat) => {
                  enhanceTextureQuality(mat);
                  const std = mat as THREE.MeshStandardMaterial;
                  if (std.isMeshStandardMaterial && !std.userData.__darkened) {
                    std.userData.__darkened = true;
                    std.color.multiplyScalar(0.64);
                    std.roughness = Math.min(1, (std.roughness ?? 0.5) + 0.06);
                    std.needsUpdate = true;
                  }
                });
              }
            }
          });
          scene.add(tableGroup);
        }

        // 3. Load tabletop objects + 3D TV remote serially, yielding frames around
        // every GLB parse so BallPitLoader maintains silky frame pacing during load.
        const prioritizedSpecs = [...DESK_3D_OBJECTS].sort((a, b) =>
          a.id === 'projects' ? -1 : b.id === 'projects' ? 1 : 0
        );
        const loadedResults: Array<
          | { status: 'fulfilled'; value: { spec: Desk3DObjectSpec; gltf: GLTF } }
          | { status: 'rejected'; reason: unknown }
        > = new Array(prioritizedSpecs.length);

        const remotePromise = loadGltfWithTimeout(TV_CONFIG.remote.model).then(
          (gltf) => ({ status: 'fulfilled' as const, value: gltf }),
          (reason) => ({ status: 'rejected' as const, reason })
        );

        for (let cur = 0; cur < prioritizedSpecs.length; cur++) {
          const spec = prioritizedSpecs[cur];
          await yieldFrame();
          if (disposed) return;
          try {
            const gltf = await loadGltfWithTimeout(spec.modelUrl);
            loadedResults[cur] = { status: 'fulfilled', value: { spec, gltf } };
          } catch (reason) {
            loadedResults[cur] = { status: 'rejected', reason };
          }
          await yieldFrame();
          if (disposed) return;
        }

        const remoteResult = await remotePromise;
        if (disposed) return;

        if (remoteResult.status === 'fulfilled') {
          tvRemote = buildTvRemoteProp(
            remoteResult.value,
            TABLE_TOP_Y,
            enhanceTextureQuality
          );
          scene.add(tvRemote.outerGroup);
        }

        for (const result of loadedResults) {
          if (!result || result.status !== 'fulfilled') continue;
          await yieldFrame();
          if (disposed) return;
          const { spec, gltf } = result.value;

          const model = gltf.scene;
          if (spec.stripNodeNames?.length) {
            const toRemove: THREE.Object3D[] = [];
            model.traverse((node) => {
              const nm = node.name.toLowerCase();
              if (spec.stripNodeNames!.some((pat) => nm.includes(pat))) {
                toRemove.push(node);
              }
            });
            toRemove.forEach((node) => {
              node.parent?.remove(node);
            });
          }

          if (typeof spec.staticAnimTime === 'number' && gltf.animations?.length) {
            const mixer = new THREE.AnimationMixer(model);
            const action = mixer.clipAction(gltf.animations[0]);
            action.play();
            mixer.setTime(spec.staticAnimTime);
            model.updateMatrixWorld(true);
          }

          const orientPivot = new THREE.Group();
          model.rotation.x = spec.rotation.x;
          model.rotation.z = spec.rotation.z;
          orientPivot.add(model);
          orientPivot.rotation.y = spec.rotation.y;
          orientPivot.updateMatrixWorld(true);

          // Measure baked orientation bounds and scale to target metric width
          const rawBox = new THREE.Box3().setFromObject(orientPivot);
          const rawSize = new THREE.Vector3();
          rawBox.getSize(rawSize);
          const spanX = Math.max(rawSize.x, rawSize.z * 0.25, 0.001);
          const scaleFactor = spec.targetWidth / spanX;
          orientPivot.scale.setScalar(scaleFactor);
          orientPivot.updateMatrixWorld(true);

          const scaledBox = new THREE.Box3().setFromObject(orientPivot);
          const scaledCenter = new THREE.Vector3();
          scaledBox.getCenter(scaledCenter);

          // Center horizontally on pivot origin and sit bottom flush at local y = 0
          orientPivot.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

          const innerPivot = new THREE.Group();
          innerPivot.add(orientPivot);

          const outerGroup = new THREE.Group();
          const baseY =
            spec.mountY !== undefined
              ? spec.mountY
              : TABLE_TOP_Y + (spec.position.yOffset ?? 0);
          outerGroup.position.set(spec.position.x, baseY, spec.position.z);
          outerGroup.add(innerPivot);

          const mats: THREE.MeshStandardMaterial[] = [];

          outerGroup.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.castShadow = true;
              // Skip self-shadowing on MacBook Air's thin keyboard decal quad to prevent shadow-acne striping
              mesh.receiveShadow = spec.id !== 'profile';
              mesh.userData.objectId = spec.id;

              if (mesh.material) {
                const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                matList.forEach((m) => {
                  enhanceTextureQuality(m);
                  const std = m as THREE.MeshStandardMaterial;
                  if (std.isMeshStandardMaterial) {
                    // Fix DualSense exporter BLEND alpha noise glitch so controller renders completely solid
                    if (spec.id === 'controller') {
                      std.transparent = false;
                      std.alphaTest = 0;
                      std.opacity = 1;
                      std.depthWrite = true;
                      std.needsUpdate = true;
                    }
                    std.envMapIntensity = 1.05;
                    std.userData.origEmissive = std.emissive ? std.emissive.clone() : new THREE.Color(0x000000);
                    std.userData.origEmissiveIntensity = std.emissiveIntensity ?? 0;
                    if (spec.id === 'profile' && std.name === 'Glass_-_Heavy_Color') {
                      new THREE.TextureLoader().load('/images/pinky-laptop-atlas.jpg', (tex) => {
                        if (disposed) {
                          tex.dispose();
                          return;
                        }
                        tex.flipY = false;
                        tex.colorSpace = THREE.SRGBColorSpace;
                        tex.wrapS = THREE.ClampToEdgeWrapping;
                        tex.wrapT = THREE.ClampToEdgeWrapping;
                        const maxA = renderer.capabilities.getMaxAnisotropy();
                        tex.anisotropy = Math.min(8, maxA);
                        tex.minFilter = THREE.LinearMipmapLinearFilter;
                        tex.magFilter = THREE.LinearFilter;
                        tex.needsUpdate = true;
                        std.map?.dispose();
                        std.map = tex;
                        std.emissiveMap = tex;
                        std.emissive = new THREE.Color('#ffffff');
                        std.emissiveIntensity = 0.88;
                        std.roughness = 0.72;
                        std.envMapIntensity = 0.16;
                        std.needsUpdate = true;
                        std.userData.origEmissive = std.emissive.clone();
                        std.userData.origEmissiveIntensity = std.emissiveIntensity;
                        laptopScreenTex = tex;

                        // Upgrade smoothly to animated Pink Panther talking video loop once ready
                        const vid = document.createElement('video');
                        vid.src = '/videos/laptop-pinky.webm';
                        vid.loop = true;
                        vid.muted = true;
                        vid.playsInline = true;
                        vid.preload = 'auto';
                        vid.crossOrigin = 'anonymous';
                        laptopScreenVideo = vid;

                        const activateVideo = () => {
                          if (disposed || vid.readyState < 2) return;
                          const vTex = new THREE.VideoTexture(vid);
                          vTex.flipY = false;
                          vTex.colorSpace = THREE.SRGBColorSpace;
                          vTex.wrapS = THREE.ClampToEdgeWrapping;
                          vTex.wrapT = THREE.ClampToEdgeWrapping;
                          vTex.minFilter = THREE.LinearFilter;
                          vTex.magFilter = THREE.LinearFilter;
                          vTex.generateMipmaps = false;
                          std.map = vTex;
                          std.emissiveMap = vTex;
                          std.needsUpdate = true;
                          laptopScreenTex?.dispose();
                          laptopScreenTex = vTex;
                          void vid.play().catch(() => {});
                        };
                        vid.addEventListener('canplay', activateVideo, { once: true });
                      });
                    }
                    mats.push(std);
                  }
                });
              }
            }
          });

          scene.add(outerGroup);

          if (spec.id === 'projects') {
            const matchedScreens: THREE.Mesh[] = [];
            outerGroup.traverse((child) => {
              if ((child as THREE.Mesh).isMesh) {
                const m = child as THREE.Mesh;
                const nm = m.name.toLowerCase();
                if (nm === 'object_1_custom (1)_0' || nm.includes('object_1_custom')) {
                  matchedScreens.push(m);
                }
              }
            });
            const tvScreen = matchedScreens[0] ?? null;
            if (tvScreen) {
              outerGroup.updateMatrixWorld(true);
              const sb = new THREE.Box3().setFromObject(tvScreen);
              tvScreenWorldBounds = {
                minX: sb.min.x,
                maxX: sb.max.x,
                minY: sb.min.y,
                maxY: sb.max.y,
                z: sb.max.z,
              };
              tvController = new BhavyaTvController(
                tvScreen,
                outerGroup,
                reducedMotionRef.current,
                window.innerWidth < 768,
                (snap) => {
                  if (!disposed) setTvSnapshot(snap);
                }
              );
              tvCtrlRef.current = tvController;
            }
          }

          if (spec.targetPanelId) {
            interactiveRoots.push(outerGroup);
            const finalBox = new THREE.Box3().setFromObject(innerPivot);
            if (spec.id === 'globe') {
              outerGroup.updateMatrixWorld(true);
              const gBox = new THREE.Box3().setFromObject(outerGroup);
              gBox.getCenter(globeWorldCenter);
            }
            liveObjects.push({
              spec,
              outerGroup,
              innerPivot,
              materials: mats,
              baseX: spec.position.x,
              baseY,
              baseRotY: innerPivot.rotation.y,
              hoverAmount: 0,
              markerAnchorLocalY:
                spec.markerOffsetY ?? Math.max(0.04, (finalBox.max.y - finalBox.min.y) * 0.55),
            });
          } else {
            if (spec.id === 'speaker-left' || spec.id === 'speaker-right') {
              const spkBox = new THREE.Box3().setFromObject(innerPivot);
              const spkSize = new THREE.Vector3();
              spkBox.getSize(spkSize);
              const fxPivot = new THREE.Group();
              fxPivot.position.set(0, spkSize.y * 0.41, 0);
              fxPivot.rotation.y = spec.rotation.y;

              const frontZ = spkSize.z * 0.508;
              const ringGeo = new THREE.RingGeometry(0.016, 0.032, 32);
              const spokeGeo = new THREE.BoxGeometry(0.005, 0.02, 0.003);
              const rings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
              const spokes: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; angle: number }> = [];

              for (let r = 0; r < 3; r++) {
                const mat = new THREE.MeshBasicMaterial({
                  color: 0x05060a,
                  transparent: true,
                  opacity: 0,
                  depthWrite: false,
                  side: THREE.DoubleSide,
                });
                const mesh = new THREE.Mesh(ringGeo, mat);
                mesh.position.set(0, 0, frontZ);
                mesh.visible = false;
                fxPivot.add(mesh);
                rings.push({ mesh, mat });
              }

              const spokeAngles = [0.35, 1.4, 2.45, 3.5, 4.55, 5.6];
              for (const angle of spokeAngles) {
                const mat = new THREE.MeshBasicMaterial({
                  color: 0x05060a,
                  transparent: true,
                  opacity: 0,
                  depthWrite: false,
                });
                const mesh = new THREE.Mesh(spokeGeo, mat);
                mesh.rotation.z = angle - Math.PI / 2;
                mesh.visible = false;
                fxPivot.add(mesh);
                spokes.push({ mesh, mat, angle });
              }

              innerPivot.add(fxPivot);
              speakerFxList.push({
                rings,
                spokes,
                frontZ,
                dispose: () => {
                  ringGeo.dispose();
                  spokeGeo.dispose();
                  rings.forEach((r) => r.mat.dispose());
                  spokes.forEach((s) => s.mat.dispose());
                },
              });
            }
            ambientObjects.push({
              spec,
              outerGroup,
              innerPivot,
              baseX: spec.position.x,
              baseY,
            });
          }
        }

        // Hydrate GitHub Teletext channel + optional local sound list asynchronously
        void fetch('/api/tv/github')
          .then((r) => (r.ok ? r.json() : null))
          .then((payload: { repos?: TvGitHubRepoEntry[]; availableSounds?: string[] } | null) => {
            if (disposed || !payload) return;
            if (Array.isArray(payload.availableSounds)) {
              tvController?.setAvailableSounds(payload.availableSounds);
            }
            if (Array.isArray(payload.repos) && payload.repos.length > 0) {
              tvController?.setRepos(payload.repos);
            }
          })
          .catch(() => {
            // Silently retain fallbackRepos from projects.json
          });

        // Pre-sort reveal order left-to-right across tabletop for entrance ripple
        liveObjects.sort((a, b) => a.spec.position.x - b.spec.position.x);

        // Seed clock/lamp/sunbeam state and render initial frame only if loader curtain is already hidden
        roomPropsHandle?.updateAmbient(0, skipIntro ? 1 : 0, skipIntro ? 0 : 0.35, reducedMotionRef.current);
        renderer.toneMappingExposure = skipIntro ? 1.02 : 0.96;
        if (!showBallLoaderRef.current) {
          renderer.render(scene, camera);
        }
        if (!disposed) {
          startEntranceRef.current = () => {
            tvController?.powerOn();
            if (pendingDeepLiveRef.current) {
              pendingDeepLiveRef.current = false;
              tvController?.enterLiveMode();
            }
            if (!skipIntro) {
              entranceCtrl.startEntrance(camera.aspect);
              idleChoreographer.start(3400);
            } else {
              idleChoreographer.start(1100);
            }
          };
          await yieldFrame();
          if (disposed) return;

          setSceneLoaded(true);
          // Start immediately only when the ball-pit loader was skipped (all cached / deep link)
          if (!showBallLoaderRef.current) {
            markDeskEnteredOnce();
            startEntranceRef.current();
          }
        }
      } catch (err) {
        console.error('Error initializing 3D desk workspace:', err);
        if (!disposed) {
          setSceneLoaded(true);
        }
      }
    };

    initScene();

    // Pointer raycasting for object hover + clicks (OrbitControls handles camera orbit/zoom/pan)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-9, -9);
    let pointerDownPos: { x: number; y: number } | null = null;
    let skyDownPos: { x: number; y: number } | null = null;
    let skyDragLast: { x: number; y: number } | null = null;

    const findObjectId = (obj: THREE.Object3D | null): Desk3DObjectId | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur.userData?.objectId) return cur.userData.objectId as Desk3DObjectId;
        cur = cur.parent;
      }
      return null;
    };

    const raycastRemoteButton = (clientX: number, clientY: number) => {
      if (selectedPanelRef.current || !tvRemote || tvRemote.hitMeshes.length === 0) return null;
      const rect = domEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(tvRemote.hitMeshes, true);
      if (hits.length > 0) {
        return tvRemote.getActionForObject(hits[0].object);
      }
      return null;
    };

    const raycastAtClient = (clientX: number, clientY: number): Desk3DObjectId | null => {
      if (selectedPanelRef.current) return null;
      const rect = domEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveRoots, true);
      for (const hit of hits) {
        const oid = findObjectId(hit.object);
        if (oid) return oid;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (constellationCtrl.isActive()) {
        if (constellationCtrl.getPhase() === 'sky') {
          const rect = domEl.getBoundingClientRect();
          if (skyDragLast) {
            constellationCtrl.dragDelta(
              e.clientX - skyDragLast.x,
              e.clientY - skyDragLast.y,
              rect.height || window.innerHeight
            );
            skyDragLast = { x: e.clientX, y: e.clientY };
            domEl.style.cursor = 'grabbing';
          } else {
            const hov = constellationCtrl.updateHoverAtClient(e.clientX, e.clientY, rect, camera);
            domEl.style.cursor = hov ? 'pointer' : 'grab';
          }
        }
        return;
      }
      tvController?.recordActivity();
      const isTvModal = Boolean(tvController?.getSnapshot().liveMode);
      const remoteBtn = raycastRemoteButton(e.clientX, e.clientY);
      tvRemote?.setHoveredAction(remoteBtn ? remoteBtn.action : null);

      if (isTvModal) {
        domEl.style.cursor = remoteBtn ? 'pointer' : 'default';
        return;
      }
      if (pointerDownPos) {
        if (!entranceCtrl.isDone() && Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 5) {
          entranceCtrl.cancel();
        }
        return;
      }
      if (remoteBtn) {
        if (hoveredIdRef.current !== null) {
          hoveredIdRef.current = null;
          setHoveredId(null);
        }
        domEl.style.cursor = 'pointer';
        return;
      }

      const hitId = raycastAtClient(e.clientX, e.clientY);
      if (hitId !== hoveredIdRef.current) {
        hoveredIdRef.current = hitId;
        setHoveredId(hitId);
      }
      domEl.style.cursor = hitId ? 'pointer' : 'grab';
    };

    const onPointerLeave = () => {
      skyDownPos = null;
      skyDragLast = null;
      constellationCtrl.endDrag();
      constellationCtrl.clearHover();
      tvRemote?.setHoveredAction(null);
      if (hoveredIdRef.current !== null) {
        hoveredIdRef.current = null;
        setHoveredId(null);
      }
      domEl.style.cursor = 'grab';
    };

    const onPointerDown = (e: PointerEvent) => {
      if (constellationCtrl.isActive()) {
        if (constellationCtrl.getPhase() === 'sky' && e.button === 0) {
          skyAudio.markUserInteraction();
          skyDownPos = { x: e.clientX, y: e.clientY };
          skyDragLast = { x: e.clientX, y: e.clientY };
          constellationCtrl.beginDrag();
          domEl.style.cursor = 'grabbing';
        }
        return;
      }
      tvController?.recordActivity();
      const isTvModal = Boolean(tvController?.getSnapshot().liveMode);
      if (e.button === 0) {
        tvController?.markUserInteracted();
        pointerDownPos = { x: e.clientX, y: e.clientY };
      } else if (!isTvModal) {
        cancelEntranceOnUserInput();
      }
      if (!isTvModal) {
        domEl.style.cursor = 'grabbing';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (constellationCtrl.isActive()) {
        const downPt = skyDownPos;
        skyDownPos = null;
        skyDragLast = null;
        constellationCtrl.endDrag();
        if (constellationCtrl.getPhase() === 'sky' && downPt && e.button === 0) {
          const movedPx = Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y);
          const rect = domEl.getBoundingClientRect();
          if (movedPx <= 6) {
            constellationCtrl.handleClickAtClient(e.clientX, e.clientY, rect, camera);
          }
          const hov = constellationCtrl.updateHoverAtClient(e.clientX, e.clientY, rect, camera);
          domEl.style.cursor = hov ? 'pointer' : 'grab';
        } else {
          domEl.style.cursor = 'grab';
        }
        return;
      }
      const wasLeftClick = e.button === 0;
      const down = pointerDownPos;
      pointerDownPos = null;

      const tvSnap = tvController?.getSnapshot();
      const isTvModal = Boolean(tvSnap?.liveMode);

      if (!down || !wasLeftClick) {
        const rHover = raycastRemoteButton(e.clientX, e.clientY);
        domEl.style.cursor = rHover || (!isTvModal && raycastAtClient(e.clientX, e.clientY)) ? 'pointer' : isTvModal ? 'default' : 'grab';
        return;
      }

      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved > 6) {
        const rHover = raycastRemoteButton(e.clientX, e.clientY);
        domEl.style.cursor = rHover || (!isTvModal && raycastAtClient(e.clientX, e.clientY)) ? 'pointer' : isTvModal ? 'default' : 'grab';
        return;
      }

      const remoteBtn = raycastRemoteButton(e.clientX, e.clientY);
      if (remoteBtn && tvRemote) {
        entranceCtrl.cancel();
        tvController?.recordActivity();
        tvRemote.triggerPress(remoteBtn.action);
        if (remoteBtn.action === 'left') {
          setEmbedFallbackUrl(null);
          tvController?.prevChannel(Boolean(tvSnap?.liveMode));
        } else if (remoteBtn.action === 'right') {
          setEmbedFallbackUrl(null);
          tvController?.nextChannel(Boolean(tvSnap?.liveMode));
        } else if (remoteBtn.action === 'guide') {
          tvController?.toggleGuide();
        } else if (remoteBtn.action === 'back') {
          if (tvSnap?.liveMode) {
            tvController?.exitLiveMode();
          } else if (tvSnap?.guideOpen) {
            tvController?.toggleGuide(false);
          }
        } else if (remoteBtn.action === 'select') {
          const act = tvController?.activateSelection();
          if (!act || act === 'none') {
            tvController?.nextChannel();
          }
        }
        domEl.style.cursor = 'pointer';
        return;
      }

      if (isTvModal) {
        return;
      }

      const hitId = raycastAtClient(e.clientX, e.clientY);
      if (hitId) {
        const entry = liveObjects.find((o) => o.spec.id === hitId);
        if (entry?.spec.id === 'projects') {
          entranceCtrl.cancel();
          tvController?.recordActivity();
          if (tvController) {
            const snap = tvController.getSnapshot();
            if (snap.guideOpen || snap.mode === 'teletext') {
              tvController.activateSelection();
            } else {
              tvController.enterLiveMode();
            }
          }
        } else if (entry?.spec.id === 'globe') {
          openConstellationRef.current?.();
        } else if (entry?.spec.targetPanelId) {
          entranceCtrl.cancel();
          openPanel(entry.spec.targetPanelId);
        }
      }
      domEl.style.cursor = hitId ? 'pointer' : 'grab';
    };

    const onActivityTouch = () => tvController?.recordActivity();
    const onActivityWheel = () => tvController?.recordActivity();
    domEl.style.cursor = 'grab';
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerleave', onPointerLeave);
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('touchstart', onActivityTouch, { passive: true });
    domEl.addEventListener('wheel', onActivityWheel, { passive: true });

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      tvController?.setIsMobile(window.innerWidth < 768);
      constellationCtrl.setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', onResize);

    // Free WASD / Q / E camera movement + R reset + Bhavya TV channel/teletext/live navigation
    const activeMoveKeys = new Set<string>();
    const onCameraKeyDown = (e: KeyboardEvent) => {
      if (selectedPanelRef.current) return;
      if (constellationCtrl.isActive()) {
        if (constellationCtrl.getPhase() !== 'sky') return;
        skyAudio.markUserInteraction();

        if (e.code === 'Escape') {
          e.preventDefault();
          if (skyListViewOpenRef.current) {
            setSkyListViewOpen(false);
          } else if (constellationCtrl.getSelectedStarId()) {
            constellationCtrl.selectStar(null);
          } else {
            exitConstellationRef.current?.();
          }
          return;
        }

        if (!skyListViewOpenRef.current && e.code === 'Tab') {
          e.preventDefault();
          constellationCtrl.cycleStar(e.shiftKey ? -1 : 1);
          return;
        }

        if (
          !skyListViewOpenRef.current &&
          e.code === 'Enter' &&
          !(
            document.activeElement instanceof HTMLButtonElement ||
            document.activeElement instanceof HTMLAnchorElement
          )
        ) {
          const targetStarId = constellationCtrl.getHoveredStarId();
          if (targetStarId) {
            e.preventDefault();
            constellationCtrl.selectStar(targetStarId);
          }
        }
        return;
      }
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      tvController?.markUserInteracted();
      tvController?.recordActivity();

      const tvSnap = tvController?.getSnapshot();
      if (tvSnap?.liveMode) {
        if (e.code === 'Escape') {
          e.preventDefault();
          tvController?.exitLiveMode();
        } else if (e.code === 'ArrowLeft') {
          e.preventDefault();
          tvController?.prevChannel(true);
        } else if (e.code === 'ArrowRight') {
          e.preventDefault();
          tvController?.nextChannel(true);
        }
        return;
      }

      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        entranceCtrl.cancel();
        setEmbedFallbackUrl(null);
        tvController?.prevChannel();
        return;
      }
      if (e.code === 'ArrowRight') {
        e.preventDefault();
        entranceCtrl.cancel();
        setEmbedFallbackUrl(null);
        tvController?.nextChannel();
        return;
      }
      if (e.code === 'ArrowUp') {
        e.preventDefault();
        tvController?.moveSelection(-1);
        return;
      }
      if (e.code === 'ArrowDown') {
        e.preventDefault();
        tvController?.moveSelection(1);
        return;
      }
      if (e.code === 'KeyG' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        tvController?.toggleGuide();
        return;
      }
      if (e.code === 'Enter') {
        const act = tvController?.activateSelection();
        if (act && act !== 'none') {
          e.preventDefault();
        }
        return;
      }
      if (e.code === 'Escape' && tvSnap?.guideOpen) {
        e.preventDefault();
        tvController?.toggleGuide(false);
        return;
      }
      if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey) {
        entranceCtrl.triggerReset(camera, controls.target, camera.aspect);
        return;
      }
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'KeyQ' ||
        e.code === 'KeyE' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight'
      ) {
        cancelEntranceOnUserInput();
        activeMoveKeys.add(e.code);
      }
    };
    const onCameraKeyUp = (e: KeyboardEvent) => {
      activeMoveKeys.delete(e.code);
    };
    const clearMoveKeys = () => activeMoveKeys.clear();
    window.addEventListener('keydown', onCameraKeyDown);
    window.addEventListener('keyup', onCameraKeyUp);
    window.addEventListener('blur', clearMoveKeys);

    // Main render + smooth object hover animation loop
    let rafId = 0;
    let prevTime = performance.now();
    const projVec = new THREE.Vector3();
    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const moveDelta = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);

    const tmpCamPos = new THREE.Vector3();
    const tmpCamTarget = new THREE.Vector3();
    const savedLiveCamPos = new THREE.Vector3();
    const savedLiveTarget = new THREE.Vector3();
    const liveGoalCamPos = new THREE.Vector3();
    const liveGoalTarget = new THREE.Vector3();
    const tlProj = new THREE.Vector3();
    const brProj = new THREE.Vector3();
    let wasLiveMode = false;
    let liveReturnTimer = 0;
    let musicLevel = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      // Do not compete with BallPitLoader physics while the opaque curtain hides the desk
      if (showBallLoaderRef.current) {
        prevTime = now;
        return;
      }
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      const elapsedSec = now / 1000;
      prevTime = now;

      const isLiveTv = Boolean(tvController?.getSnapshot().liveMode);

      if (constellationCtrl.isActive()) {
        activeMoveKeys.clear();
        controls.enabled = false;
        tvController?.updateFrame(now, true);
        const viewW = host.clientWidth || window.innerWidth;
        const viewH = host.clientHeight || window.innerHeight;
        const skyStep = constellationCtrl.step(
          dt,
          now,
          camera,
          controls.target,
          skyHoverLabelRef.current,
          viewW,
          viewH,
          constellationLabelRefs.current
        );
        if (skyFadeRef.current) {
          skyFadeRef.current.style.opacity = skyStep.fadeOpacity.toFixed(3);
        }
        if (skyStep.justExited) {
          const prevDamp = controls.enableDamping;
          controls.enableDamping = false;
          controls.update();
          controls.enableDamping = prevDamp;
          controls.enabled = true;
          idleChoreographer.setPaused(false);
          renderer.render(scene, camera);
          return;
        }
        renderer.render(skyStep.renderScene ?? scene, camera);
        return;
      }

      if (!selectedPanelRef.current && !isLiveTv && activeMoveKeys.size > 0) {
        camera.getWorldDirection(forwardVec);
        forwardVec.y = 0;
        if (forwardVec.lengthSq() > 1e-6) forwardVec.normalize();
        rightVec.crossVectors(forwardVec, upVec).normalize();

        moveDelta.set(0, 0, 0);
        if (activeMoveKeys.has('KeyW')) moveDelta.add(forwardVec);
        if (activeMoveKeys.has('KeyS')) moveDelta.sub(forwardVec);
        if (activeMoveKeys.has('KeyD')) moveDelta.add(rightVec);
        if (activeMoveKeys.has('KeyA')) moveDelta.sub(rightVec);
        if (activeMoveKeys.has('KeyE')) moveDelta.y += 1;
        if (activeMoveKeys.has('KeyQ')) moveDelta.y -= 1;

        if (moveDelta.lengthSq() > 0) {
          const speed = activeMoveKeys.has('ShiftLeft') || activeMoveKeys.has('ShiftRight') ? 2.6 : 1.45;
          moveDelta.normalize().multiplyScalar(speed * dt);
          camera.position.add(moveDelta);
          controls.target.add(moveDelta);
        }
      } else if ((selectedPanelRef.current || isLiveTv) && activeMoveKeys.size > 0) {
        activeMoveKeys.clear();
      }

      controls.enabled = !selectedPanelRef.current && !isLiveTv && liveReturnTimer <= 0;
      if (selectedPanelRef.current) {
        tvController?.updateFrame(now, true);
        return;
      }

      if (isLiveTv && !wasLiveMode) {
        entranceCtrl.cancel();
        savedLiveCamPos.copy(camera.position);
        savedLiveTarget.copy(controls.target);
        wasLiveMode = true;
        liveReturnTimer = 0;
      } else if (!isLiveTv && wasLiveMode) {
        wasLiveMode = false;
        liveReturnTimer = reducedMotionRef.current ? 0.01 : 0.72;
      }

      const stepRes = entranceCtrl.step(dt, camera, controls.target);
      if (isLiveTv && tvScreenWorldBounds) {
        const cx = (tvScreenWorldBounds.minX + tvScreenWorldBounds.maxX) * 0.5;
        const cy = (tvScreenWorldBounds.minY + tvScreenWorldBounds.maxY) * 0.5;
        const goalZ = Math.max(0.52, tvScreenWorldBounds.z + 1.44);
        liveGoalCamPos.set(cx, cy, goalZ);
        liveGoalTarget.set(cx, cy, tvScreenWorldBounds.z);
        const damp = reducedMotionRef.current ? 1 : 1 - Math.exp(-8.5 * dt);
        camera.position.lerp(liveGoalCamPos, damp);
        controls.target.lerp(liveGoalTarget, damp);
        camera.lookAt(controls.target);
      } else if (liveReturnTimer > 0 && !stepRes.cameraDriven) {
        const damp = reducedMotionRef.current ? 1 : 1 - Math.exp(-7.5 * dt);
        camera.position.lerp(savedLiveCamPos, damp);
        controls.target.lerp(savedLiveTarget, damp);
        camera.lookAt(controls.target);
        liveReturnTimer -= dt;
        if (liveReturnTimer <= 0 || reducedMotionRef.current) {
          liveReturnTimer = 0;
          camera.position.copy(savedLiveCamPos);
          controls.target.copy(savedLiveTarget);
          const prevDamp = controls.enableDamping;
          controls.enableDamping = false;
          controls.update();
          camera.position.copy(savedLiveCamPos);
          controls.target.copy(savedLiveTarget);
          controls.update();
          controls.enableDamping = prevDamp;
        }
      } else if (stepRes.cameraDriven) {
        camera.lookAt(controls.target);
      } else if (stepRes.justCompletedEntrance) {
        // Flush any stale OrbitControls damping delta/panOffset before locking the settled pose
        tmpCamPos.copy(camera.position);
        tmpCamTarget.copy(controls.target);
        const prevDamp = controls.enableDamping;
        controls.enableDamping = false;
        controls.update();
        camera.position.copy(tmpCamPos);
        controls.target.copy(tmpCamTarget);
        controls.update();
        controls.enableDamping = prevDamp;
      } else {
        controls.update();
      }

      // Strictly clamp camera inside the room bounds so user cannot zoom out of the room
      if (!stepRes.cameraDriven && !isLiveTv && liveReturnTimer <= 0) {
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -1.75, 1.75);
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.72, 2.55);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, 0.35, 2.68);
        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -0.95, 0.95);
        controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.65, 1.55);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -0.92, 0.45);
      }

      renderer.toneMappingExposure = stepRes.exposure;
      sweepLight.position.x = stepRes.sweepLightX;
      sweepLight.intensity = stepRes.sweepLightIntensity;
      roomPropsHandle?.updateAmbient(
        elapsedSec,
        stepRes.lampRamp,
        stepRes.fxActivity,
        reducedMotionRef.current
      );

      if (vignetteRef.current) {
        vignetteRef.current.style.opacity = stepRes.vignetteOpacity.toFixed(3);
      }
      if (frameGuideRef.current) {
        frameGuideRef.current.style.opacity = (stepRes.fxActivity * 0.75).toFixed(3);
        frameGuideRef.current.style.transform = `scale(${stepRes.frameGuideScale.toFixed(4)})`;
      }
      if (controlsHintRef.current) {
        controlsHintRef.current.style.opacity = stepRes.hintOpacity.toFixed(3);
      }

      const curHovered = selectedPanelRef.current ? null : hoveredIdRef.current;
      const viewW = host.clientWidth || window.innerWidth;
      const viewH = host.clientHeight || window.innerHeight;
      const totalObjects = liveObjects.length;
      const idleEnabled = !reducedMotionRef.current && !showBallLoaderRef.current;
      const targetMusic = musicActiveRef.current && !reducedMotionRef.current ? 1 : 0;
      musicLevel += (targetMusic - musicLevel) * (targetMusic > musicLevel ? 0.16 : 0.1);
      const kickPulse =
        musicLevel > 0.01
          ? Math.pow(Math.max(0, Math.sin(elapsedSec * 12.8)), 3) +
          0.38 * Math.pow(Math.max(0, Math.cos(elapsedSec * 25.6)), 2)
          : 0;
      let labelPosSet = false;

      // Ambient Framer-Motion-driven physical bounce/glide + music speaker shake
      for (let i = 0; i < ambientObjects.length; i++) {
        const amb = ambientObjects[i];
        const ch = idleEnabled ? idleChoreographer.getChannel(amb.spec.id) : undefined;
        const ix = ch ? ch.x.get() : 0;
        const iy = ch ? ch.y.get() : 0;
        const irx = ch ? ch.rx.get() : 0;
        const iry = ch ? ch.ry.get() : 0;
        const irz = ch ? ch.rz.get() : 0;
        const isy = ch ? ch.sy.get() : 1;

        const isSpk = amb.spec.id === 'speaker-left' || amb.spec.id === 'speaker-right';
        if (isSpk && musicLevel > 0.01) {
          const shakeX = Math.sin(elapsedSec * 54 + i * 2.1) * 0.0042 * musicLevel * (0.45 + 0.55 * kickPulse);
          const shakeY = Math.abs(Math.sin(elapsedSec * 26 + i)) * 0.0046 * musicLevel * kickPulse;
          const shakeZ = Math.cos(elapsedSec * 44 + i) * 0.0026 * musicLevel * kickPulse;
          const rotShakeZ = Math.sin(elapsedSec * 48 + i * 1.7) * 0.028 * musicLevel;
          const rotKickX = -kickPulse * 0.032 * musicLevel;
          const bumpScale = kickPulse * 0.028 * musicLevel;

          amb.outerGroup.position.set(
            amb.baseX + ix + shakeX,
            amb.baseY + iy + shakeY,
            amb.spec.position.z + shakeZ
          );
          amb.innerPivot.rotation.set(irx + rotKickX, iry, irz + rotShakeZ);
          amb.innerPivot.scale.set(1 + bumpScale, isy + bumpScale * 1.25, 1 + bumpScale);
        } else {
          amb.outerGroup.position.set(amb.baseX + ix, amb.baseY + iy, amb.spec.position.z);
          amb.innerPivot.rotation.set(irx, iry, irz);
          amb.innerPivot.scale.set(1, isy, 1);
        }
      }

      // Black acoustic wave trails emitting from center of speakers while music plays
      for (let s = 0; s < speakerFxList.length; s++) {
        const fx = speakerFxList[s];
        const active = musicLevel > 0.015;
        for (let r = 0; r < fx.rings.length; r++) {
          const { mesh, mat } = fx.rings[r];
          if (!active) {
            mesh.visible = false;
            continue;
          }
          const phase = (elapsedSec * 1.65 + r * 0.333 + s * 0.08) % 1;
          const opacity = musicLevel * Math.pow(1 - phase, 1.1) * 0.86;
          mesh.visible = opacity > 0.02;
          mat.opacity = opacity;
          mesh.position.z = fx.frontZ + phase * 0.145;
          mesh.scale.setScalar(0.32 + phase * 1.95);
        }
        for (let k = 0; k < fx.spokes.length; k++) {
          const { mesh, mat, angle } = fx.spokes[k];
          if (!active) {
            mesh.visible = false;
            continue;
          }
          const spPhase = (elapsedSec * 2.2 + (k % 2) * 0.45 + s * 0.1) % 1;
          const dist = 0.016 + spPhase * 0.056;
          const opacity = musicLevel * Math.sin(spPhase * Math.PI) * 0.85;
          mesh.visible = opacity > 0.02;
          mat.opacity = opacity;
          mesh.position.set(
            Math.cos(angle) * dist,
            Math.sin(angle) * dist,
            fx.frontZ + spPhase * 0.085
          );
          mesh.scale.set(1, 0.7 + spPhase * 0.8, 1);
        }
      }

      for (let i = 0; i < totalObjects; i++) {
        const entry = liveObjects[i];
        const isObjHovered = entry.spec.id === curHovered;
        const targetHover = isObjHovered ? 1 : 0;
        entry.hoverAmount += (targetHover - entry.hoverAmount) * 0.14;

        const arrivalLift = stepRes.active
          ? getObjectEntranceGleam(entry.spec.position.x, stepRes.progress)
          : 0;

        const ch = idleEnabled ? idleChoreographer.getChannel(entry.spec.id) : undefined;
        const idleDamp = Math.max(0, 1 - entry.hoverAmount);
        const ix = ch ? ch.x.get() * idleDamp : 0;
        const iy = ch ? ch.y.get() * idleDamp : 0;
        const irx = ch ? ch.rx.get() * idleDamp : 0;
        const iry = ch ? ch.ry.get() * idleDamp : 0;
        const irz = ch ? ch.rz.get() * idleDamp : 0;
        const isy = ch ? 1 + (ch.sy.get() - 1) * idleDamp : 1;

        // Crisp vertical hover lift + calm staggered arrival settle + Framer Motion idle wave (no glow/glitter)
        entry.outerGroup.position.x = entry.baseX + ix;
        entry.outerGroup.position.y =
          entry.baseY + entry.hoverAmount * 0.014 + arrivalLift * 0.008 + iy;

        // Per-object physical motion (Globe steady axial turn + hover speed-up, Rubik's Cube hop/twist, Headphones swivel)
        if (entry.spec.id === 'globe') {
          if (stepRes.active) {
            entry.innerPivot.rotation.y = stepRes.globeSpinOffset;
          } else if (isObjHovered) {
            entry.innerPivot.rotation.y += dt * 0.9;
          } else if (idleEnabled) {
            entry.innerPivot.rotation.y += dt * 0.14;
          }
          entry.innerPivot.rotation.x = irx;
          entry.innerPivot.rotation.z = irz;
        } else if (entry.spec.id === 'rubiks-cube') {
          entry.innerPivot.rotation.set(irx, iry, entry.hoverAmount * 0.08 + arrivalLift * 0.04 + irz);
        } else if (entry.spec.id === 'controller' || entry.spec.id === 'phone') {
          entry.innerPivot.rotation.set(entry.hoverAmount * -0.05 + irx, iry, irz);
        } else {
          entry.innerPivot.rotation.set(irx, iry, irz);
        }
        entry.innerPivot.scale.set(1, isy, 1);

        // Cool-neutral architectural highlight strictly on hover
        const glowAmt = entry.hoverAmount;
        for (const mat of entry.materials) {
          if (mat.userData.origEmissive) {
            const origI = mat.userData.origEmissiveIntensity ?? 0;
            if (glowAmt > 0.01) {
              mat.emissive.lerpColors(
                mat.userData.origEmissive as THREE.Color,
                new THREE.Color('#202630'),
                glowAmt
              );
              mat.emissiveIntensity = origI + glowAmt * 0.38;
            } else {
              mat.emissive.copy(mat.userData.origEmissive as THREE.Color);
              mat.emissiveIntensity = origI;
            }
          }
        }

        // Project 3D anchor to screen space for clean diamond marker & hovered label
        projVec.set(
          entry.outerGroup.position.x,
          entry.baseY + entry.markerAnchorLocalY + entry.hoverAmount * 0.014,
          entry.outerGroup.position.z
        );
        projVec.project(camera);
        const inFrontOfCamera = projVec.z <= 1;
        const sx = (projVec.x * 0.5 + 0.5) * viewW;
        const sy = (-projVec.y * 0.5 + 0.5) * viewH;

        const reveal = getMarkerRevealFactor(stepRes.progress, i, totalObjects);
        const markerEl = markerRefs.current[entry.spec.id];
        if (markerEl) {
          const mScale = 0.55 + 0.45 * reveal;
          markerEl.style.transform = inFrontOfCamera
            ? `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${mScale.toFixed(3)})`
            : 'translate3d(-9999px, -9999px, 0)';
          markerEl.style.opacity = isObjHovered ? '0' : (0.85 * reveal).toFixed(3);
        }

        const ringEl = markerRingRefs.current[entry.spec.id];
        if (ringEl) {
          if (reveal > 0.05 && reveal < 0.96 && !isObjHovered) {
            const rProg = (reveal - 0.05) / 0.91;
            const rScale = 1 + rProg * 1.45;
            const rOpacity = (1 - rProg) * 0.72;
            ringEl.style.transform = `scale(${rScale.toFixed(3)})`;
            ringEl.style.opacity = rOpacity.toFixed(3);
          } else {
            ringEl.style.opacity = '0';
          }
        }

        if (isObjHovered && inFrontOfCamera && hoverLabelRef.current) {
          const offsetY = entry.spec.labelOffsetY ?? 28;
          hoverLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy + offsetY).toFixed(1)}px, 0) translate(-50%, 0)`;
          labelPosSet = true;
        }
      }

      if (!labelPosSet && hoverLabelRef.current && !curHovered) {
        hoverLabelRef.current.style.opacity = '0';
      }

      tvRemote?.update(dt);
      tvController?.updateFrame(now, Boolean(selectedPanelRef.current));

      if (isLiveTv && tvScreenWorldBounds && liveTvBoxRef.current) {
        camera.updateMatrixWorld();
        tlProj.set(tvScreenWorldBounds.minX, tvScreenWorldBounds.maxY, tvScreenWorldBounds.z).project(camera);
        brProj.set(tvScreenWorldBounds.maxX, tvScreenWorldBounds.minY, tvScreenWorldBounds.z).project(camera);
        const leftPx = Math.max(8, (tlProj.x * 0.5 + 0.5) * viewW);
        const topPx = Math.max(8, (-tlProj.y * 0.5 + 0.5) * viewH);
        const rightPx = Math.min(viewW - 8, (brProj.x * 0.5 + 0.5) * viewW);
        const bottomPx = Math.min(viewH - 8, (-brProj.y * 0.5 + 0.5) * viewH);
        const boxW = Math.max(240, rightPx - leftPx);
        const boxH = Math.max(160, bottomPx - topPx);
        const settled = reducedMotionRef.current || camera.position.distanceTo(liveGoalCamPos) < 0.24;
        liveTvBoxRef.current.style.left = `${leftPx.toFixed(1)}px`;
        liveTvBoxRef.current.style.top = `${topPx.toFixed(1)}px`;
        liveTvBoxRef.current.style.width = `${boxW.toFixed(1)}px`;
        liveTvBoxRef.current.style.height = `${boxH.toFixed(1)}px`;
        liveTvBoxRef.current.style.opacity = settled ? '1' : '0';
        liveTvBoxRef.current.style.pointerEvents = settled ? 'auto' : 'none';
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      idleChoreographer.dispose();
      idleCtrlRef.current = null;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onCameraKeyDown);
      window.removeEventListener('keyup', onCameraKeyUp);
      window.removeEventListener('blur', clearMoveKeys);
      domEl.removeEventListener('wheel', cancelEntranceOnUserInput, { capture: true });
      domEl.removeEventListener('wheel', onActivityWheel);
      domEl.removeEventListener('touchstart', onActivityTouch);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envRT?.dispose();
      speakerFxList.forEach((fx) => fx.dispose());
      tvRemote?.dispose();
      tvController?.dispose();
      tvCtrlRef.current = null;
      if (laptopScreenVideo) {
        laptopScreenVideo.pause();
        laptopScreenVideo.removeAttribute('src');
        laptopScreenVideo.load();
        laptopScreenVideo = null;
      }
      laptopScreenTex?.dispose();
      laptopScreenTex = null;
      constellationCtrl.dispose();
      constellationCtrlRef.current = null;
      skyAudio.stopAndCleanup();
      skyAudioRef.current = null;
      openConstellationRef.current = null;
      exitConstellationRef.current = null;
      exitConstellationImmediateRef.current = null;
      selectSkyStarRef.current = null;
      selectConstellationRef.current = null;
      roomPropsHandle?.dispose();
      Object.values(studioTextures).forEach((t) => t.dispose());
      if (domEl.parentNode) domEl.parentNode.removeChild(domEl);
      renderer.dispose();
      startEntranceRef.current = null;
    };
  }, [openPanel]);

  const interactiveSpecs = DESK_3D_OBJECTS.filter((o) => Boolean(o.targetPanelId));
  const activeHoveredSpec = interactiveSpecs.find((o) => o.id === hoveredId) ?? null;
  const isTvOverlayActive = Boolean(tvSnapshot?.liveMode);
  const isConstellationActive = constellationPhase !== 'closed';

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden select-none ${loaderRevealed ? 'bg-[#c2d1dc]' : 'bg-[#0e0e12]'
        }`}
    >
      {/* Top Navigation Bar: Plain Back Text Link + Quiet Free Camera Hint */}
      {loaderRevealed &&
        !isConstellationActive &&
        selectedPanel !== 'notebook' &&
        selectedPanel !== 'smartphone' &&
        selectedPanel !== 'globe' &&
        selectedPanel !== 'arcade' && (
          <div className="absolute top-6 inset-x-6 sm:inset-x-8 z-[60] flex items-center justify-between pointer-events-none">
            <button
              type="button"
              onClick={() => {
                playSoftClickSound(0.32);
                if (selectedPanel) {
                  setSelectedPanel(null);
                } else if (tvSnapshot?.liveMode) {
                  tvCtrlRef.current?.exitLiveMode();
                } else {
                  onBack?.();
                }
              }}
              className="pointer-events-auto group inline-flex items-center gap-2 text-sm font-medium transition-colors duration-150 cursor-pointer text-zinc-200/90 hover:text-white"
              style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.75)' }}
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
              <span>Back</span>
            </button>
            {!selectedPanel && !isTvOverlayActive && sceneLoaded && (
              <span
                ref={controlsHintRef}
                className="hidden sm:inline text-xs font-medium tracking-[0.04em] text-zinc-200/80 opacity-0"
                style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.75)' }}
              >
                Drag to orbit · Scroll to zoom · WASD / Right-drag to move · R to reset
              </span>
            )}
          </div>
        )}

      {/* Fullscreen Three.js 3D Room + Table + Objects Viewport (ND + contrast-calibrated grading) */}
      <div
        ref={canvasHostRef}
        className="absolute inset-0 w-full h-full z-10"
        style={{ filter: 'brightness(0.95) contrast(1.08) saturate(1.11)' }}
      />

      {/* Full-Page Optical Neutral Density (ND) Graduated Glass Filter (post-Welcome page) */}
      {loaderRevealed && !isConstellationActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[58]"
          style={{
            background:
              'linear-gradient(180deg, rgba(10, 14, 20, 0.14) 0%, rgba(10, 14, 20, 0.03) 34%, rgba(10, 14, 20, 0.02) 72%, rgba(10, 14, 20, 0.16) 100%), radial-gradient(circle at 50% 48%, transparent 52%, rgba(10, 14, 20, 0.18) 100%)',
          }}
        />
      )}

      {/* Entrance Visual Effects: Cinema Peripheral Vignette & Architectural Framing Guides */}
      {sceneLoaded && !selectedPanel && !isConstellationActive && (
        <>
          <div
            ref={vignetteRef}
            className="pointer-events-none absolute inset-0 z-[15] opacity-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, transparent 46%, rgba(16, 26, 38, 0.42) 100%)',
            }}
          />
          <div
            ref={frameGuideRef}
            className="pointer-events-none absolute inset-7 sm:inset-10 z-[16] opacity-0"
          >
            <span className="absolute top-0 left-0 w-5 h-5 border-t-[1.5px] border-l-[1.5px] border-zinc-900/55 shadow-[-1px_-1px_0_rgba(255,255,255,0.65)]" />
            <span className="absolute top-0 right-0 w-5 h-5 border-t-[1.5px] border-r-[1.5px] border-zinc-900/55 shadow-[1px_-1px_0_rgba(255,255,255,0.65)]" />
            <span className="absolute bottom-0 left-0 w-5 h-5 border-b-[1.5px] border-l-[1.5px] border-zinc-900/55 shadow-[-1px_1px_0_rgba(255,255,255,0.65)]" />
            <span className="absolute bottom-0 right-0 w-5 h-5 border-b-[1.5px] border-r-[1.5px] border-zinc-900/55 shadow-[1px_1px_0_rgba(255,255,255,0.65)]" />
          </div>
        </>
      )}

      {/* Screen-Projected Minimal Markers & Clean Object Name Label (Above WebGL Canvas) */}
      {loaderRevealed && sceneLoaded && !selectedPanel && !isTvOverlayActive && !isConstellationActive && (
        <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
          {interactiveSpecs.map((spec, idx) => {
            const isHovered = hoveredId === spec.id;
            return (
              <button
                key={spec.id}
                id={`hotspot-${spec.id}`}
                type="button"
                aria-label={spec.label}
                ref={(el) => {
                  markerRefs.current[spec.id] = el;
                }}
                onFocus={() => setHoveredId(spec.id)}
                onBlur={() => setHoveredId((curr) => (curr === spec.id ? null : curr))}
                onClick={() => {
                  if (spec.id === 'projects') {
                    tvCtrlRef.current?.markUserInteracted();
                    tvCtrlRef.current?.recordActivity();
                    const snap = tvCtrlRef.current?.getSnapshot();
                    if (snap?.guideOpen || snap?.mode === 'teletext') {
                      tvCtrlRef.current?.activateSelection();
                    } else {
                      tvCtrlRef.current?.enterLiveMode();
                    }
                  } else if (spec.id === 'globe') {
                    openConstellationRef.current?.();
                  } else if (spec.targetPanelId) {
                    openPanel(spec.targetPanelId);
                  }
                }}
                className="pointer-events-none absolute left-0 top-0 p-1 outline-none opacity-0"
              >
                <span
                  ref={(el) => {
                    markerRingRefs.current[spec.id] = el;
                  }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0"
                >
                  <span className="block w-2.5 h-2.5 rotate-45 border border-zinc-900/65 bg-white/35" />
                </span>
                <motion.span
                  animate={
                    isHovered || prefersReducedMotion
                      ? { scale: 1 }
                      : { scale: [1, 1.38, 1] }
                  }
                  transition={
                    isHovered || prefersReducedMotion
                      ? { duration: 0.16, ease: [0.23, 1, 0.32, 1] }
                      : {
                        duration: 0.72,
                        ease: [0.23, 1, 0.32, 1],
                        repeat: Infinity,
                        repeatDelay: 3.35,
                        delay: 1.5 + Math.pow(idx / Math.max(interactiveSpecs.length - 1, 1), 0.85) * 0.9,
                      }
                  }
                  className={`block w-2 h-2 rotate-45 border border-zinc-900/75 bg-white/85 transition-opacity duration-150 ${isHovered ? 'opacity-0' : 'opacity-100'}`}
                />
              </button>
            );
          })}

          {/* Plain Centered Hover Label */}
          <div
            ref={hoverLabelRef}
            className="absolute left-0 top-0 pointer-events-none select-none whitespace-nowrap transition-opacity duration-150"
            style={{ opacity: activeHoveredSpec ? 1 : 0 }}
          >
            {activeHoveredSpec && (
              <span
                className="block font-sans text-xs sm:text-sm font-medium tracking-[0.06em] text-zinc-900"
                style={{ textShadow: '0 1px 8px rgba(255, 255, 255, 0.95)' }}
              >
                {activeHoveredSpec.label}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Bhavya TV OSD, Centered Controls/Instructions & Live TV Overlay */}
      {loaderRevealed && sceneLoaded && !selectedPanel && !isConstellationActive && (
        <BhavyaTvHud
          snapshot={tvSnapshot}
          liveBoxRef={liveTvBoxRef}
          embedFallbackUrl={embedFallbackUrl}
          onDismissEmbedFallback={() => setEmbedFallbackUrl(null)}
          onPrevChannel={() => {
            tvCtrlRef.current?.markUserInteracted();
            tvCtrlRef.current?.recordActivity();
            setEmbedFallbackUrl(null);
            tvCtrlRef.current?.prevChannel(Boolean(tvCtrlRef.current?.getSnapshot().liveMode));
          }}
          onNextChannel={() => {
            tvCtrlRef.current?.markUserInteracted();
            tvCtrlRef.current?.recordActivity();
            setEmbedFallbackUrl(null);
            tvCtrlRef.current?.nextChannel(Boolean(tvCtrlRef.current?.getSnapshot().liveMode));
          }}
          onJumpChannel={(chNum) => {
            tvCtrlRef.current?.markUserInteracted();
            tvCtrlRef.current?.recordActivity();
            setEmbedFallbackUrl(null);
            tvCtrlRef.current?.jumpToChannel(chNum, true);
          }}
          onEnterLive={() => {
            tvCtrlRef.current?.markUserInteracted();
            tvCtrlRef.current?.recordActivity();
            tvCtrlRef.current?.activateSelection();
          }}
          onExitLive={() => {
            tvCtrlRef.current?.markUserInteracted();
            tvCtrlRef.current?.recordActivity();
            tvCtrlRef.current?.exitLiveMode();
          }}
          onToggleGuide={() => {
            tvCtrlRef.current?.markUserInteracted();
            tvCtrlRef.current?.recordActivity();
            tvCtrlRef.current?.toggleGuide();
          }}
          onIframeFallback={(proj) => {
            tvCtrlRef.current?.exitLiveMode();
            if (proj.liveUrl) {
              setEmbedFallbackUrl(proj.liveUrl);
            }
          }}
        />
      )}

      {/* Constellation Mode Night Sky HUD & Dark Transition Overlay */}
      <ConstellationHud
        phase={constellationPhase}
        fadeRef={skyFadeRef}
        hoverLabelRef={skyHoverLabelRef}
        constellationLabelRefs={constellationLabelRefs}
        hoveredStar={hoveredSkyStar}
        selectedStar={selectedSkyStar}
        listViewOpen={skyListViewOpen}
        muted={skyMuted}
        onToggleListView={() => {
          skyAudioRef.current?.markUserInteraction();
          setSkyListViewOpen((prev) => !prev);
        }}
        onToggleMute={() => {
          skyAudioRef.current?.markUserInteraction();
          setSkyMuted((prev) => !prev);
        }}
        onSelectStar={(starId) => {
          skyAudioRef.current?.markUserInteraction();
          selectSkyStarRef.current?.(starId);
        }}
        onSelectConstellation={(id) => {
          skyAudioRef.current?.markUserInteraction();
          selectConstellationRef.current?.(id);
        }}
        onOpenJourney={() => {
          exitConstellationImmediateRef.current?.();
          openPanel('globe');
        }}
        onExit={() => exitConstellationRef.current?.()}
      />

      {/* Interactive Ball-Pit Physics Loader (flat dark surface, zero glow/blur) */}
      {showBallLoader && !selectedPanel && (
        <BallPitLoader
          sceneReady={sceneLoaded}
          onRevealStart={() => {
            showBallLoaderRef.current = false;
            setLoaderRevealed(true);
            markDeskEnteredOnce();
            startEntranceRef.current?.();
          }}
          onComplete={() => {
            setShowBallLoader(false);
          }}
        />
      )}

      {/* Backdrop overlay when a panel is open */}
      <AnimatePresence>
        {selectedPanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPanel(null)}
            className={`fixed inset-0 z-[45] cursor-pointer ${selectedPanel === 'ambient-sound' ? 'bg-black/90' : 'bg-[#0a0a0a]'
              }`}
          />
        )}
      </AnimatePresence>

      {/* Floating Panel View Modals */}
      <AnimatePresence>
        {selectedPanel && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.16, ease: 'easeOut' } }}
            transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`fixed z-50 overflow-hidden flex flex-col ${selectedPanel === 'ambient-sound'
              ? 'inset-0 w-full h-full bg-black/90 border-0 shadow-none p-0 flex items-center justify-center'
              : 'inset-0 w-full h-full bg-[#0a0a0a] border-0 shadow-none p-0 overflow-hidden'
              }`}
          >
            <div className="flex-1 h-full w-full overflow-hidden flex items-center justify-center">
              <Suspense fallback={null}>
                {selectedPanel === 'laptop' && <AboutPanel onClose={() => setSelectedPanel(null)} />}
                {selectedPanel === 'notebook' && <NotebookResumeStudio onClose={() => setSelectedPanel(null)} />}
                {selectedPanel === 'ambient-sound' && <AmbientSoundPanel onClose={() => setSelectedPanel(null)} />}
                {selectedPanel === 'basketball' && <TechStackPanel onClose={() => setSelectedPanel(null)} />}
                {selectedPanel === 'arcade' && <ArcadeConsolePanel onClose={() => setSelectedPanel(null)} />}
                {selectedPanel === 'rubiks-cube' && <RubiksCubeModal onClose={() => setSelectedPanel(null)} />}
                {selectedPanel === 'smartphone' && <ContactPanel onClose={() => setSelectedPanel(null)} />}
                {selectedPanel === 'globe' && <JourneyPanel onClose={() => setSelectedPanel(null)} />}
              </Suspense>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DeskWorkspace;
