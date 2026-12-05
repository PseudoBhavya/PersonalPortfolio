'use client';

import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { playSoftClickSound } from '@/lib/utils';
import { useAudio } from '@/context/AudioContext';

const ProjectsPanel = lazy(() =>
  import('./panels/ProjectsPanel').then((m) => ({ default: m.ProjectsPanel }))
);
const TechStackPanel = lazy(() => import('./panels/TechStackPanel'));
const RubiksCubeModal = lazy(() =>
  import('./panels/RubiksCubeModal').then((m) => ({ default: m.RubiksCubeModal }))
);
const AboutPanel = lazy(() =>
  import('./panels/AboutPanel').then((m) => ({ default: m.AboutPanel }))
);
const NotebookResumeStudio = lazy(() => import('./resume/NotebookResumeStudio'));
const JourneyPanel = lazy(() => import('./panels/JourneyPanel'));
const AmbientSoundPanel = lazy(() => import('./panels/AmbientSoundPanel'));
const ContactPanel = lazy(() => import('./panels/ContactPanel'));
const ArcadeConsolePanel = lazy(() => import('./arcade/ArcadeConsolePanel'));
import { BallPitLoader } from './ui/BallPitLoader';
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
} from './desk3d/deskSceneConfig';
import {
  createStudioRoomTextures,
  buildStudioRoomProps,
  type StudioRoomPropsHandle,
} from './desk3d/studioRoom';
import {
  DeskEntranceController,
  getOverviewCameraPose,
  getDeskHeroCameraPose,
  getObjectEntranceGleam,
  getMarkerRevealFactor,
} from './desk3d/deskEntranceAnimation';
import { DeskIdleChoreographer } from './desk3d/deskIdleChoreography';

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
  const [hasInteracted, setHasInteracted] = useState(false);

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
  const startEntranceRef = useRef<(() => void) | null>(null);
  const markerRefs = useRef<Partial<Record<Desk3DObjectId, HTMLButtonElement | null>>>({});
  const markerRingRefs = useRef<Partial<Record<Desk3DObjectId, HTMLSpanElement | null>>>({});
  const hoverLabelRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const frameGuideRef = useRef<HTMLDivElement | null>(null);
  const controlsHintRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    hoveredIdRef.current = hoveredId;
  }, [hoveredId]);

  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion;
    idleCtrlRef.current?.setReducedMotion(prefersReducedMotion);
  }, [prefersReducedMotion]);

  useEffect(() => {
    musicActiveRef.current = isPlaying && !isMuted;
  }, [isPlaying, isMuted]);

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
    setHasInteracted(true);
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
        else if (id === 'projects' || id === 'monitor' || id === 'left-monitor') setSelectedPanel('projects');
        else if (id === 'laptop' || id === 'profile' || id === 'about' || id === 'macbook') setSelectedPanel('laptop');
        else if (id === 'notebook' || id === 'typing' || id === 'challenge') setSelectedPanel('notebook');
        else if (id === 'smartphone' || id === 'contact' || id === 'phone') setSelectedPanel('smartphone');
        else if (id === 'headphones' || id === 'audio' || id === 'sound') setSelectedPanel('ambient-sound');
        else if (id === 'globe' || id === 'journey') setSelectedPanel('globe');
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
    scene.background = new THREE.Color('#a6bac8');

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
    renderer.toneMappingExposure = 0.93;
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

    // Crisp studio environment reflections for metals, glass & displays
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.88;
    envScene.dispose();
    pmremGenerator.dispose();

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

    // Optical ND-calibrated sculptural daylight ratio (rich shadows + crisp specular separation, never flat)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.44);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xf6f9fc, 0xb8ada0, 0.42);
    hemiLight.position.set(0, 4, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.02);
    keyLight.position.set(1.6, 3.2, 2.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 10;
    keyLight.shadow.camera.left = -2.6;
    keyLight.shadow.camera.right = 2.6;
    keyLight.shadow.camera.top = 2.5;
    keyLight.shadow.camera.bottom = -2.0;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.024;
    keyLight.shadow.radius = 2.2;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdce8f6, 0.50);
    fillLight.position.set(-2.2, 2.1, 1.8);
    scene.add(fillLight);

    // Sweeping warm studio highlight that glides left-to-right across the desk mid-flight
    const sweepLight = new THREE.PointLight(0xffe7bd, 0, 2.5, 1.5);
    sweepLight.position.set(-1.3, 1.38, 0.34);
    scene.add(sweepLight);

    const studioTextures = createStudioRoomTextures(maxAniso);
    let roomPropsHandle: StudioRoomPropsHandle | null = null;

    THREE.Cache.enabled = true;
    startDeskPreload();

    const loader = new GLTFLoader();
    const loadGltfWithTimeout = (url: string, timeoutMs = 10_000) =>
      Promise.race([
        loader.loadAsync(url),
        new Promise<never>((_, reject) =>
          window.setTimeout(() => reject(new Error(`Timeout loading ${url}`)), timeoutMs)
        ),
      ]);

    const liveObjects: LiveObjectEntry[] = [];
    const ambientObjects: AmbientDeskObjectEntry[] = [];
    const speakerFxList: SpeakerMusicFx[] = [];
    const interactiveRoots: THREE.Object3D[] = [];
    const idleChoreographer = new DeskIdleChoreographer(
      DESK_3D_OBJECTS.map((o) => o.id),
      reducedMotionRef.current
    );
    idleCtrlRef.current = idleChoreographer;

    // Staged loader: 1) Empty Room -> 2) Modern Table -> 3) Tabletop Objects
    const initScene = async () => {
      try {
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
        roomPropsHandle = buildStudioRoomProps(studioTextures);
        scene.add(roomPropsHandle.root);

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
                ms.forEach(enhanceTextureQuality);
              }
            }
          });
          scene.add(tableGroup);
        }

        // 3. Load and place all tabletop objects onto modern_table.glb (10s fail-safe per GLB)
        const loadedResults = await Promise.allSettled(
          DESK_3D_OBJECTS.map(async (spec) => {
            const gltf = await loadGltfWithTimeout(spec.modelUrl);
            return { spec, gltf };
          })
        );
        if (disposed) return;

        for (const result of loadedResults) {
          if (result.status !== 'fulfilled') continue;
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
                    mats.push(std);
                  }
                });
              }
            }
          });

          scene.add(outerGroup);

          if (spec.targetPanelId) {
            interactiveRoots.push(outerGroup);
            const finalBox = new THREE.Box3().setFromObject(innerPivot);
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

        // Pre-sort reveal order left-to-right across tabletop for entrance ripple
        liveObjects.sort((a, b) => a.spec.position.x - b.spec.position.x);

        // Seed clock/lamp/sunbeam state and render initial frame cleanly before revealing desk
        roomPropsHandle?.updateAmbient(0, skipIntro ? 1 : 0, skipIntro ? 0 : 0.35, reducedMotionRef.current);
        renderer.toneMappingExposure = skipIntro ? 0.93 : 0.86;
        renderer.render(scene, camera);
        if (!disposed) {
          startEntranceRef.current = () => {
            if (!skipIntro) {
              entranceCtrl.startEntrance(camera.aspect);
              idleChoreographer.start(3400);
            } else {
              idleChoreographer.start(1100);
            }
          };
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

    const findObjectId = (obj: THREE.Object3D | null): Desk3DObjectId | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur.userData?.objectId) return cur.userData.objectId as Desk3DObjectId;
        cur = cur.parent;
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
      if (pointerDownPos) {
        if (!entranceCtrl.isDone() && Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 5) {
          entranceCtrl.cancel();
        }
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
      if (hoveredIdRef.current !== null) {
        hoveredIdRef.current = null;
        setHoveredId(null);
      }
      domEl.style.cursor = 'grab';
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0) {
        pointerDownPos = { x: e.clientX, y: e.clientY };
      } else {
        cancelEntranceOnUserInput();
      }
      domEl.style.cursor = 'grabbing';
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasLeftClick = e.button === 0;
      const down = pointerDownPos;
      pointerDownPos = null;

      if (!down || !wasLeftClick) {
        domEl.style.cursor = raycastAtClient(e.clientX, e.clientY) ? 'pointer' : 'grab';
        return;
      }

      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved > 6) {
        domEl.style.cursor = raycastAtClient(e.clientX, e.clientY) ? 'pointer' : 'grab';
        return;
      }

      const hitId = raycastAtClient(e.clientX, e.clientY);
      if (hitId) {
        const entry = liveObjects.find((o) => o.spec.id === hitId);
        if (entry?.spec.targetPanelId) {
          entranceCtrl.cancel();
          openPanel(entry.spec.targetPanelId);
        }
      }
      domEl.style.cursor = hitId ? 'pointer' : 'grab';
    };

    domEl.style.cursor = 'grab';
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerleave', onPointerLeave);
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Free WASD / Arrow / Q / E keyboard camera movement + R to reset framing
    const activeMoveKeys = new Set<string>();
    const onCameraKeyDown = (e: KeyboardEvent) => {
      if (selectedPanelRef.current) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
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
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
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
    let musicLevel = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      const elapsedSec = now / 1000;
      prevTime = now;

      if (!selectedPanelRef.current && activeMoveKeys.size > 0) {
        camera.getWorldDirection(forwardVec);
        forwardVec.y = 0;
        if (forwardVec.lengthSq() > 1e-6) forwardVec.normalize();
        rightVec.crossVectors(forwardVec, upVec).normalize();

        moveDelta.set(0, 0, 0);
        if (activeMoveKeys.has('KeyW') || activeMoveKeys.has('ArrowUp')) moveDelta.add(forwardVec);
        if (activeMoveKeys.has('KeyS') || activeMoveKeys.has('ArrowDown')) moveDelta.sub(forwardVec);
        if (activeMoveKeys.has('KeyD') || activeMoveKeys.has('ArrowRight')) moveDelta.add(rightVec);
        if (activeMoveKeys.has('KeyA') || activeMoveKeys.has('ArrowLeft')) moveDelta.sub(rightVec);
        if (activeMoveKeys.has('KeyE')) moveDelta.y += 1;
        if (activeMoveKeys.has('KeyQ')) moveDelta.y -= 1;

        if (moveDelta.lengthSq() > 0) {
          const speed = activeMoveKeys.has('ShiftLeft') || activeMoveKeys.has('ShiftRight') ? 2.6 : 1.45;
          moveDelta.normalize().multiplyScalar(speed * dt);
          camera.position.add(moveDelta);
          controls.target.add(moveDelta);
        }
      } else if (selectedPanelRef.current && activeMoveKeys.size > 0) {
        activeMoveKeys.clear();
      }

      controls.enabled = !selectedPanelRef.current;
      if (selectedPanelRef.current) {
        return;
      }

      const stepRes = entranceCtrl.step(dt, camera, controls.target);
      if (stepRes.cameraDriven) {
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
      if (!stepRes.cameraDriven) {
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
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envRT.dispose();
      speakerFxList.forEach((fx) => fx.dispose());
      roomPropsHandle?.dispose();
      Object.values(studioTextures).forEach((t) => t.dispose());
      if (domEl.parentNode) domEl.parentNode.removeChild(domEl);
      renderer.dispose();
      startEntranceRef.current = null;
    };
  }, [openPanel]);

  const interactiveSpecs = DESK_3D_OBJECTS.filter((o) => Boolean(o.targetPanelId));
  const activeHoveredSpec = interactiveSpecs.find((o) => o.id === hoveredId) ?? null;

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden select-none ${loaderRevealed ? 'bg-[#c2d1dc]' : 'bg-[#0e0e12]'
        }`}
    >
      {/* Top Navigation Bar: Plain Back Text Link + Quiet Free Camera Hint */}
      {loaderRevealed &&
        selectedPanel !== 'notebook' &&
        selectedPanel !== 'smartphone' &&
        selectedPanel !== 'globe' &&
        selectedPanel !== 'arcade' && (
          <div className="absolute top-6 inset-x-6 sm:inset-x-8 z-[60] flex items-center justify-between pointer-events-none">
            <button
              type="button"
              onClick={selectedPanel ? () => setSelectedPanel(null) : onBack}
              className={`pointer-events-auto group inline-flex items-center gap-2 text-sm font-medium transition-colors duration-150 cursor-pointer ${selectedPanel
                ? 'text-zinc-300 hover:text-white'
                : 'text-zinc-700 hover:text-zinc-950'
                }`}
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
              <span>Back</span>
            </button>
            {!selectedPanel && sceneLoaded && (
              <span
                ref={controlsHintRef}
                className="hidden sm:inline text-xs font-medium tracking-[0.04em] text-zinc-900/90 opacity-0"
                style={{ textShadow: '0 1px 4px rgba(255, 255, 255, 0.72)' }}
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
      {loaderRevealed && (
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
      {sceneLoaded && !selectedPanel && (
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
      {loaderRevealed && sceneLoaded && !selectedPanel && (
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
                onClick={() => spec.targetPanelId && openPanel(spec.targetPanelId)}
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

          {/* Subtle Framer Motion Idle Prompt Before First Click (zero glass/glow) */}
          <motion.p
            initial={{ opacity: 0, y: 5 }}
            animate={{
              opacity: !hasInteracted && !activeHoveredSpec ? 0.76 : 0,
              y: !hasInteracted && !activeHoveredSpec ? 0 : 5,
            }}
            transition={{
              duration: 0.42,
              ease: [0.23, 1, 0.32, 1],
              delay: !hasInteracted && !activeHoveredSpec ? 2.4 : 0,
            }}
            className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-sans text-[11px] sm:text-xs tracking-[0.06em] text-zinc-900/85"
            style={{ textShadow: '0 1px 6px rgba(255, 255, 255, 0.82)' }}
          >
            Hover or click any object to explore
          </motion.p>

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
                {selectedPanel === 'projects' && <ProjectsPanel onClose={() => setSelectedPanel(null)} />}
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
