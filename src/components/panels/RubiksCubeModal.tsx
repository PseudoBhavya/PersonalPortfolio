'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  Sparkles,
  RotateCcw,
  Shuffle,
  Play,
  Timer,
  CheckCircle2,
  RotateCw,
  Layers,
} from 'lucide-react';
import {
  initCubeSolver,
  generateWcaScramble,
  solveFromFaceletString,
  isCubeSolved,
} from '@/lib/rubiksSolver';

interface RubiksCubeModalProps {
  onClose?: () => void;
}

export type FaceCode = 'U' | 'D' | 'F' | 'B' | 'L' | 'R';

interface MoveSpec {
  axis: 'x' | 'y' | 'z';
  filter: (pos: THREE.Vector3) => boolean;
  angle: number; // in radians
}

const MOVE_SPECS: Record<string, MoveSpec> = {
  U: { axis: 'y', filter: (p) => p.y > 0.5, angle: -Math.PI / 2 },
  "U'": { axis: 'y', filter: (p) => p.y > 0.5, angle: Math.PI / 2 },
  U2: { axis: 'y', filter: (p) => p.y > 0.5, angle: -Math.PI },

  D: { axis: 'y', filter: (p) => p.y < -0.5, angle: Math.PI / 2 },
  "D'": { axis: 'y', filter: (p) => p.y < -0.5, angle: -Math.PI / 2 },
  D2: { axis: 'y', filter: (p) => p.y < -0.5, angle: Math.PI },

  R: { axis: 'x', filter: (p) => p.x > 0.5, angle: -Math.PI / 2 },
  "R'": { axis: 'x', filter: (p) => p.x > 0.5, angle: Math.PI / 2 },
  R2: { axis: 'x', filter: (p) => p.x > 0.5, angle: -Math.PI },

  L: { axis: 'x', filter: (p) => p.x < -0.5, angle: Math.PI / 2 },
  "L'": { axis: 'x', filter: (p) => p.x < -0.5, angle: -Math.PI / 2 },
  L2: { axis: 'x', filter: (p) => p.x < -0.5, angle: Math.PI },

  F: { axis: 'z', filter: (p) => p.z > 0.5, angle: -Math.PI / 2 },
  "F'": { axis: 'z', filter: (p) => p.z > 0.5, angle: Math.PI / 2 },
  F2: { axis: 'z', filter: (p) => p.z > 0.5, angle: -Math.PI },

  B: { axis: 'z', filter: (p) => p.z < -0.5, angle: Math.PI / 2 },
  "B'": { axis: 'z', filter: (p) => p.z < -0.5, angle: -Math.PI / 2 },
  B2: { axis: 'z', filter: (p) => p.z < -0.5, angle: Math.PI },
};

const AXIS_VECTORS = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
};

export const RubiksCubeModal: React.FC<RubiksCubeModalProps> = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Control Mode Toggle: 'rotate' (move entire cube view) vs 'layers' (turn slice layers)
  const [controlMode, setControlMode] = useState<'rotate' | 'layers'>('rotate');

  // Activity & Solved State
  const [isSolved, setIsSolved] = useState(true);
  const [isScrambling, setIsScrambling] = useState(false);
  const [isSolving, setIsSolving] = useState(false);
  const [solveStep, setSolveStep] = useState<{ current: number; total: number } | null>(null);
  const [solvedMessage, setSolvedMessage] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Speedcube Stopwatch
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerMs, setTimerMs] = useState(0);

  // 54-char representation for Kociemba solver
  const faceletStringRef = useRef<string>(
    'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'
  );

  // Three.js References
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    cubeGroup: THREE.Group;
    pivotGroup: THREE.Group;
    cubies: THREE.Group[];
  } | null>(null);

  const isAnimatingMoveRef = useRef(false);
  const stopRequestedRef = useRef(false);

  // Free 3D Drag & Inertia Trackball References
  const isPointerDownRef = useRef(false);
  const lastPointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const velocityRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hasInteractedRef = useRef(false);

  // Layer-Turning Drag References
  const clickedCubieRef = useRef<THREE.Group | null>(null);
  const clickedWorldPointRef = useRef<THREE.Vector3 | null>(null);
  const dragStartPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Initialize background solver
  useEffect(() => {
    initCubeSolver();
  }, []);

  // Timer Effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (timerRunning) {
      const startTime = Date.now() - timerMs;
      interval = setInterval(() => {
        setTimerMs(Date.now() - startTime);
      }, 25);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerRunning, timerMs]);

  const formattedTimer = useMemo(() => {
    const totalSeconds = Math.floor(timerMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const hundredths = Math.floor((timerMs % 1000) / 10);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
  }, [timerMs]);

  // Synchronize facelet string from 3D cubies for Kociemba engine
  const updateFaceletStateFrom3D = useCallback(() => {
    if (!sceneRef.current) return;
    const { cubies } = sceneRef.current;

    const localNormals = [
      new THREE.Vector3(1, 0, 0),  // 0: +X (R)
      new THREE.Vector3(-1, 0, 0), // 1: -X (L)
      new THREE.Vector3(0, 1, 0),  // 2: +Y (U)
      new THREE.Vector3(0, -1, 0), // 3: -Y (D)
      new THREE.Vector3(0, 0, 1),  // 4: +Z (F)
      new THREE.Vector3(0, 0, -1), // 5: -Z (B)
    ];

    const faces = [
      {
        name: 'U',
        normal: new THREE.Vector3(0, 1, 0),
        coords: () => {
          const res = [];
          for (let z = -1; z <= 1; z++) {
            for (let x = -1; x <= 1; x++) res.push({ x, y: 1, z });
          }
          return res;
        },
      },
      {
        name: 'R',
        normal: new THREE.Vector3(1, 0, 0),
        coords: () => {
          const res = [];
          for (let y = 1; y >= -1; y--) {
            for (let z = 1; z >= -1; z--) res.push({ x: 1, y, z });
          }
          return res;
        },
      },
      {
        name: 'F',
        normal: new THREE.Vector3(0, 0, 1),
        coords: () => {
          const res = [];
          for (let y = 1; y >= -1; y--) {
            for (let x = -1; x <= 1; x++) res.push({ x, y, z: 1 });
          }
          return res;
        },
      },
      {
        name: 'D',
        normal: new THREE.Vector3(0, -1, 0),
        coords: () => {
          const res = [];
          for (let z = 1; z >= -1; z--) {
            for (let x = -1; x <= 1; x++) res.push({ x, y: -1, z });
          }
          return res;
        },
      },
      {
        name: 'L',
        normal: new THREE.Vector3(-1, 0, 0),
        coords: () => {
          const res = [];
          for (let y = 1; y >= -1; y--) {
            for (let z = -1; z <= 1; z++) res.push({ x: -1, y, z });
          }
          return res;
        },
      },
      {
        name: 'B',
        normal: new THREE.Vector3(0, 0, -1),
        coords: () => {
          const res = [];
          for (let y = 1; y >= -1; y--) {
            for (let x = 1; x >= -1; x--) res.push({ x, y, z: -1 });
          }
          return res;
        },
      },
    ];

    let fullStr = '';
    for (const f of faces) {
      for (const pt of f.coords()) {
        const cubie = cubies.find(
          (c) =>
            Math.round(c.position.x) === pt.x &&
            Math.round(c.position.y) === pt.y &&
            Math.round(c.position.z) === pt.z
        );
        if (!cubie || !cubie.userData.stickers) {
          fullStr += f.name;
          continue;
        }

        let stickerColor = f.name;
        for (let i = 0; i < 6; i++) {
          if (!cubie.userData.stickers[i]) continue;
          const worldNorm = localNormals[i].clone().applyQuaternion(cubie.quaternion);
          if (worldNorm.distanceTo(f.normal) < 0.25) {
            stickerColor = cubie.userData.stickers[i];
            break;
          }
        }
        fullStr += stickerColor;
      }
    }

    faceletStringRef.current = fullStr;
    const solved = isCubeSolved(fullStr);
    setIsSolved(solved);
  }, []);

  // Execute a single mechanical slice rotation on the 3D cube
  const executeMove3D = useCallback(
    (moveName: string, duration = 120): Promise<void> => {
      return new Promise<void>((resolve) => {
        if (!sceneRef.current) {
          resolve();
          return;
        }

        const spec = MOVE_SPECS[moveName];
        if (!spec) {
          resolve();
          return;
        }

        const { cubeGroup, pivotGroup, cubies } = sceneRef.current;
        isAnimatingMoveRef.current = true;

        // Reset pivot transforms
        pivotGroup.rotation.set(0, 0, 0);
        pivotGroup.quaternion.identity();
        pivotGroup.position.set(0, 0, 0);

        // Filter target 9 slice cubies
        const activeCubies = cubies.filter((c) => spec.filter(c.position));
        activeCubies.forEach((c) => pivotGroup.attach(c));

        const startRot = 0;
        const targetRot = spec.angle;
        const startTime = performance.now();

        const animateSlice = (now: number) => {
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / duration, 1);
          // Snappy cubic ease-out
          const ease = 1 - Math.pow(1 - progress, 3);
          const currentAngle = startRot + (targetRot - startRot) * ease;

          if (spec.axis === 'x') pivotGroup.rotation.x = currentAngle;
          if (spec.axis === 'y') pivotGroup.rotation.y = currentAngle;
          if (spec.axis === 'z') pivotGroup.rotation.z = currentAngle;

          if (progress < 1) {
            requestAnimationFrame(animateSlice);
          } else {
            // Detach and snap positions & quaternions to exact integer/half-pi boundaries
            pivotGroup.updateMatrixWorld(true);
            activeCubies.forEach((c) => {
              cubeGroup.attach(c);
              c.position.x = Math.round(c.position.x);
              c.position.y = Math.round(c.position.y);
              c.position.z = Math.round(c.position.z);

              const euler = new THREE.Euler().setFromQuaternion(c.quaternion, 'XYZ');
              euler.x = Math.round(euler.x / (Math.PI / 2)) * (Math.PI / 2);
              euler.y = Math.round(euler.y / (Math.PI / 2)) * (Math.PI / 2);
              euler.z = Math.round(euler.z / (Math.PI / 2)) * (Math.PI / 2);
              c.quaternion.setFromEuler(euler);
              c.updateMatrix();
            });

            pivotGroup.rotation.set(0, 0, 0);
            pivotGroup.quaternion.identity();

            isAnimatingMoveRef.current = false;
            updateFaceletStateFrom3D();
            resolve();
          }
        };

        requestAnimationFrame(animateSlice);
      });
    },
    [updateFaceletStateFrom3D]
  );

  // Keyboard shortcut listener for layer turning
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toUpperCase();
      if (['U', 'D', 'L', 'R', 'F', 'B'].includes(key)) {
        const move = e.shiftKey ? `${key}'` : key;
        if (!timerRunning) setTimerRunning(true);
        executeMove3D(move, 130);
      } else if (e.code === 'Space') {
        e.preventDefault();
        setTimerRunning((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [timerRunning, executeMove3D]);

  // Initialize Three.js Realistic Speedcube Scene with rubiks_cube.glb
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    // Perspective camera with clean, comfortable FOV and framing
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    camera.position.set(0, 0, 11.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    mount.appendChild(renderer.domElement);

    // Realistic Three-Point Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.5);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 1.2);
    fillLight.position.set(-6, -4, -6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfef08a, 1.0);
    rimLight.position.set(0, 8, -6);
    scene.add(rimLight);

    // Subtle Ground Contact Shadow beneath the floating cube
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const ctx = shadowCanvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
      grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.18)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(4.2, 4.2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -2.1;
    scene.add(shadowMesh);

    // Master Cube Group
    const cubeGroup = new THREE.Group();
    cubeGroup.scale.set(0.9, 0.9, 0.9);
    cubeGroup.rotation.x = 0.42;
    cubeGroup.rotation.y = -0.62;
    scene.add(cubeGroup);

    const pivotGroup = new THREE.Group();
    cubeGroup.add(pivotGroup);

    // Initialize the 26 mechanical cubie groups
    const cubies: THREE.Group[] = [];
    const cubieMap: Record<string, THREE.Group> = {};

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (x === 0 && y === 0 && z === 0) continue; // internal core

          const cubieGroup = new THREE.Group();
          cubieGroup.position.set(x, y, z);
          cubieGroup.userData.originalPos = { x, y, z };

          // Stickers on exterior faces
          const stickers: (FaceCode | null)[] = [
            x === 1 ? 'R' : null,  // 0: +X (Yellow)
            x === -1 ? 'L' : null, // 1: -X (White)
            y === 1 ? 'U' : null,  // 2: +Y (Red)
            y === -1 ? 'D' : null, // 3: -Y (Orange)
            z === 1 ? 'F' : null,  // 4: +Z (Green)
            z === -1 ? 'B' : null, // 5: -Z (Blue)
          ];
          cubieGroup.userData.stickers = stickers;

          cubeGroup.add(cubieGroup);
          cubies.push(cubieGroup);
          cubieMap[`${x},${y},${z}`] = cubieGroup;
        }
      }
    }

    // Load and disassemble the user's authentic rubiks_cube.glb into the 26 interactive cubies
    const loader = new GLTFLoader();
    loader.load(
      '/models/rubiks_cube.glb',
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);

        const meshes: THREE.Mesh[] = [];
        gltf.scene.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            meshes.push(c as THREE.Mesh);
          }
        });

        const UNIT = 75.68;
        const getCubieCoord = (val: number) => {
          if (val > 95) return 1;
          if (val < -95) return -1;
          return Math.round(val / UNIT);
        };

        for (const m of meshes) {
          const geo = m.geometry.clone();
          geo.applyMatrix4(m.matrixWorld);

          geo.computeBoundingBox();
          const center = new THREE.Vector3();
          if (geo.boundingBox) {
            geo.boundingBox.getCenter(center);
          }

          const gx = getCubieCoord(center.x);
          const gy = getCubieCoord(center.y);
          const gz = getCubieCoord(center.z);
          const key = `${gx},${gy},${gz}`;
          const targetCubie = cubieMap[key];

          if (targetCubie) {
            // Normalize geometry transforms relative to target cubie center
            const offsetMatrix = new THREE.Matrix4().makeTranslation(-gx * UNIT, -gy * UNIT, -gz * UNIT);
            geo.applyMatrix4(offsetMatrix);
            const scaleMatrix = new THREE.Matrix4().makeScale(1 / UNIT, 1 / UNIT, 1 / UNIT);
            geo.applyMatrix4(scaleMatrix);
            geo.computeBoundingBox();

            let mat = m.material;
            if (Array.isArray(mat)) {
              mat = mat.map((item) => {
                const cloned = item.clone() as THREE.MeshStandardMaterial;
                cloned.roughness = Math.min(cloned.roughness ?? 0.35, 0.45);
                cloned.metalness = Math.min(cloned.metalness ?? 0.1, 0.2);
                return cloned;
              });
            } else if (mat) {
              const cloned = (mat as THREE.Material).clone() as THREE.MeshStandardMaterial;
              cloned.roughness = Math.min(cloned.roughness ?? 0.35, 0.45);
              cloned.metalness = Math.min(cloned.metalness ?? 0.1, 0.2);
              mat = cloned;
            }

            const bakedMesh = new THREE.Mesh(geo, mat);
            bakedMesh.castShadow = true;
            bakedMesh.receiveShadow = true;
            targetCubie.add(bakedMesh);
          }
        }

        setIsLoaded(true);
      },
      undefined,
      (err) => console.error('Error loading rubiks_cube.glb for cubie assembly:', err)
    );

    sceneRef.current = { scene, camera, renderer, cubeGroup, pivotGroup, cubies };

    // Resize Handler
    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation & Inertia Trackball Loop
    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);

      // Handle free drag inertia / momentum in 'rotate' mode
      if (!isPointerDownRef.current) {
        if (
          Math.abs(velocityRef.current.x) > 0.0001 ||
          Math.abs(velocityRef.current.y) > 0.0001
        ) {
          cubeGroup.rotation.y += velocityRef.current.x;
          cubeGroup.rotation.x += velocityRef.current.y;
          velocityRef.current.x *= 0.92;
          velocityRef.current.y *= 0.92;
        } else if (!hasInteractedRef.current && !isAnimatingMoveRef.current) {
          // Subtle, elegant idle float rotation
          cubeGroup.rotation.y += 0.0015;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      if (mount && renderer.domElement && mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Pointer Down: Raycast to detect clicked cubie & initialize drag
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !sceneRef.current) return;
    e.preventDefault();

    isPointerDownRef.current = true;
    hasInteractedRef.current = true;
    lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
    dragStartPosRef.current = { x: e.clientX, y: e.clientY };
    velocityRef.current = { x: 0, y: 0 };
    clickedCubieRef.current = null;
    clickedWorldPointRef.current = null;

    // Raycast to check if user tapped on a cubie face
    const { camera, renderer, cubies, cubeGroup } = sceneRef.current;
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(cubies, true);

    if (intersects.length > 0 && intersects[0].point) {
      let target: THREE.Object3D | null = intersects[0].object;
      while (target && target.parent !== cubeGroup) {
        target = target.parent;
      }
      if (target) {
        clickedCubieRef.current = target as THREE.Group;
        clickedWorldPointRef.current = intersects[0].point.clone();
      }
    }
  };

  // Pointer Move: either turns layer (if in 'layers' mode) or rotates cube view (if in 'rotate' mode)
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current || !sceneRef.current) return;

    const dx = e.clientX - dragStartPosRef.current.x;
    const dy = e.clientY - dragStartPosRef.current.y;
    const dist = Math.hypot(dx, dy);

    // MODE 1: TURN LAYERS (Swipe on cubies to twist slice)
    if (controlMode === 'layers' && clickedCubieRef.current && clickedWorldPointRef.current) {
      if (dist >= 14) {
        const { camera, cubeGroup } = sceneRef.current;
        const cubie = clickedCubieRef.current;
        const worldPoint = clickedWorldPointRef.current;

        // Convert world point to cube local coordinate space
        const localPoint = worldPoint
          .clone()
          .applyMatrix4(cubeGroup.matrixWorld.clone().invert());

        const candidateMoves = [
          'U', "U'", 'D', "D'",
          'R', "R'", 'L', "L'",
          'F', "F'", 'B', "B'",
        ];

        let bestMove: string | null = null;
        let maxScore = -Infinity;

        // User drag in normalized screen space
        const dragScreenDir = new THREE.Vector2(dx, -dy).normalize();

        for (const m of candidateMoves) {
          const spec = MOVE_SPECS[m];
          if (!spec.filter(cubie.position)) continue;

          const axis = AXIS_VECTORS[spec.axis];
          const theta = 0.25 * Math.sign(spec.angle);
          const nextLocalPoint = localPoint.clone().applyAxisAngle(axis, theta);

          // Project both before and after points to screen space
          const p1 = localPoint
            .clone()
            .applyMatrix4(cubeGroup.matrixWorld)
            .project(camera);
          const p2 = nextLocalPoint
            .clone()
            .applyMatrix4(cubeGroup.matrixWorld)
            .project(camera);

          const screenDelta = new THREE.Vector2(p2.x - p1.x, p2.y - p1.y);
          if (screenDelta.lengthSq() < 1e-6) continue;
          screenDelta.normalize();

          const score = dragScreenDir.dot(screenDelta);
          if (score > maxScore) {
            maxScore = score;
            bestMove = m;
          }
        }

        if (bestMove && maxScore > 0.25) {
          clickedCubieRef.current = null; // Consume swipe
          isPointerDownRef.current = false;
          if (!timerRunning) setTimerRunning(true);
          executeMove3D(bestMove, 140);
          return;
        }
      }
      return;
    }

    // MODE 2: ROTATE VIEW (Free 3D Trackball & Inertia)
    if (controlMode === 'rotate' || !clickedCubieRef.current) {
      const stepDx = e.clientX - lastPointerPosRef.current.x;
      const stepDy = e.clientY - lastPointerPosRef.current.y;

      const rotSpeed = 0.0075;
      sceneRef.current.cubeGroup.rotation.y += stepDx * rotSpeed;
      sceneRef.current.cubeGroup.rotation.x += stepDy * rotSpeed;

      velocityRef.current = { x: stepDx * rotSpeed, y: stepDy * rotSpeed };
      lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handlePointerUp = () => {
    isPointerDownRef.current = false;
    clickedCubieRef.current = null;
    clickedWorldPointRef.current = null;
  };

  // Scramble Activity (20 WCA Moves)
  const handleScramble = async () => {
    if (isScrambling || isSolving) return;
    setIsScrambling(true);
    setSolvedMessage(null);
    setTimerMs(0);
    setTimerRunning(false);

    const scramble = generateWcaScramble(20);
    for (const move of scramble) {
      if (stopRequestedRef.current) break;
      await executeMove3D(move, 65); // Rapid, smooth scramble execution
    }

    setIsScrambling(false);
    setTimerRunning(true); // Start timing after scramble
  };

  // Solve with Kociemba Engine
  const handleSolve = async () => {
    if (isSolving || isScrambling) return;

    if (isSolved) {
      setSolvedMessage('CUBE IS ALREADY SOLVED!');
      setTimeout(() => setSolvedMessage(null), 3000);
      return;
    }

    setIsSolving(true);
    setTimerRunning(false);

    try {
      updateFaceletStateFrom3D();
      const facelets = faceletStringRef.current;
      const solutionMoves = await solveFromFaceletString(facelets);

      if (!solutionMoves || solutionMoves.length === 0) {
        setSolvedMessage('CUBE IS ALREADY IN SOLVED STATE');
        setIsSolving(false);
        setTimeout(() => setSolvedMessage(null), 3000);
        return;
      }

      setSolveStep({ current: 0, total: solutionMoves.length });

      for (let i = 0; i < solutionMoves.length; i++) {
        if (stopRequestedRef.current) break;
        setSolveStep({ current: i + 1, total: solutionMoves.length });
        await executeMove3D(solutionMoves[i], 120);
      }

      setSolvedMessage('SOLVED VIA KOCIEMBA TWO-PHASE ALGORITHM!');
      setTimeout(() => setSolvedMessage(null), 4000);
    } catch (err) {
      console.error('Solve error:', err);
      setSolvedMessage('SOLVE FAILED - INVALID CUBE STATE');
      setTimeout(() => setSolvedMessage(null), 3000);
    } finally {
      setIsSolving(false);
      setSolveStep(null);
    }
  };

  // Reset to Pristine Solved State
  const handleReset = () => {
    if (!sceneRef.current || isScrambling || isSolving) return;
    const { cubies } = sceneRef.current;

    cubies.forEach((c) => {
      const orig = c.userData.originalPos as { x: number; y: number; z: number };
      if (orig) {
        c.position.set(orig.x, orig.y, orig.z);
        c.quaternion.identity();
        c.rotation.set(0, 0, 0);
      }
    });

    setTimerMs(0);
    setTimerRunning(false);
    setSolvedMessage(null);
    updateFaceletStateFrom3D();
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className="relative w-full h-full select-none cursor-grab active:cursor-grabbing overflow-hidden touch-none"
    >
      {/* 3D WebGL Canvas Layer (Full Screen, Transparent) */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Top Toggle Dock: Rotate View vs Turn Layers (Clean, Tactile, Anti-AI) */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center p-1 rounded-xl bg-zinc-950/90 border border-zinc-800 shadow-2xl backdrop-blur-md">
        <button
          onClick={() => setControlMode('rotate')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer ${
            controlMode === 'rotate'
              ? 'bg-amber-500 text-zinc-950 shadow-sm'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
          }`}
          title="Freely rotate the cube view in 3D"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>ROTATE VIEW</span>
        </button>

        <button
          onClick={() => setControlMode('layers')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer ${
            controlMode === 'layers'
              ? 'bg-amber-500 text-zinc-950 shadow-sm'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
          }`}
          title="Fix cube orientation and swipe on layers to turn them"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>TURN LAYERS</span>
        </button>
      </div>

      {/* Solved Banner Alert */}
      {solvedMessage && (
        <div className="absolute top-18 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold shadow-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{solvedMessage}</span>
          </div>
        </div>
      )}

      {/* Mode Instruction Hint */}
      <div className="absolute top-18 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center">
        <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500/80">
          {controlMode === 'rotate'
            ? 'DRAG TO ROTATE VIEW IN 3D'
            : 'SWIPE ANY LAYER TO TURN • KEYS: U, D, L, R, F, B'}
        </span>
      </div>

      {/* Clean Tactile Floating Dock (Bottom Center) - Zero AI Boxes */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-2.5">
        {/* Speedcube Stopwatch */}
        <div
          onClick={() => {
            if (!isScrambling && !isSolving) {
              setTimerRunning((prev) => !prev);
            }
          }}
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-800 text-white font-mono text-xs font-bold shadow-xl transition-all cursor-pointer"
          title="Click to start/pause timer"
        >
          <Timer className="w-3.5 h-3.5 text-amber-400" />
          <span>{formattedTimer}</span>
        </div>

        {/* Scramble Button */}
        <button
          onClick={handleScramble}
          disabled={isScrambling || isSolving}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-mono text-xs font-bold shadow-xl transition-all cursor-pointer active:scale-95 ${
            isScrambling
              ? 'bg-zinc-800 text-zinc-400 border border-zinc-700 cursor-not-allowed'
              : 'bg-zinc-950/90 hover:bg-zinc-900 text-zinc-200 hover:text-white border border-zinc-800 hover:border-zinc-700'
          }`}
        >
          <Shuffle className="w-3.5 h-3.5 text-sky-400" />
          <span>{isScrambling ? 'SCRAMBLING...' : 'SCRAMBLE'}</span>
        </button>

        {/* Solve with Kociemba Engine Button */}
        <button
          onClick={handleSolve}
          disabled={isScrambling || isSolving}
          className={`flex items-center gap-1.5 px-4.5 py-2.5 rounded-xl font-mono text-xs font-bold shadow-xl transition-all cursor-pointer active:scale-95 ${
            isSolving
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 cursor-not-allowed'
              : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-[0_0_20px_rgba(245,158,11,0.25)] hover:shadow-[0_0_24px_rgba(245,158,11,0.4)]'
          }`}
        >
          {isSolving ? (
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" />
          )}
          <span>
            {isSolving && solveStep
              ? `SOLVING (${solveStep.current}/${solveStep.total})`
              : 'SOLVE (KOCIEMBA)'}
          </span>
        </button>

        {/* Reset Button */}
        <button
          onClick={handleReset}
          className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700 font-mono text-xs font-bold shadow-xl transition-all cursor-pointer active:scale-95"
          title="Reset Cube"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>RESET</span>
        </button>
      </div>
    </div>
  );
};
