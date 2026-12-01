'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as CANNON from 'cannon-es';
import { motion, AnimatePresence } from 'framer-motion';
import { MoveHorizontal } from 'lucide-react';

interface TechStackPanelProps {
  onClose?: () => void;
}

interface CategorySpec {
  id: string;
  name: string;
  number: string;
  skills: string[];
}

const CATEGORIES: CategorySpec[] = [
  {
    id: 'frontend',
    name: 'Frontend',
    number: '01',
    skills: [
      'React.js 19',
      'Next.js (App Router)',
      'TypeScript',
      'Tailwind CSS',
      'Framer Motion',
      'Context API',
      'Responsive UI',
    ],
  },
  {
    id: 'backend',
    name: 'Backend',
    number: '02',
    skills: [
      'Node.js',
      'Express.js',
      'Spring Boot',
      'Flask',
      'REST APIs',
      'Auth and RBAC',
    ],
  },
  {
    id: 'database',
    name: 'Database',
    number: '03',
    skills: [
      'MySQL',
      'PostgreSQL',
      'SQL Tuning',
      'JSON Datastores',
      'Data Modeling',
    ],
  },
  {
    id: 'ai-ml',
    name: 'AI & ML',
    number: '04',
    skills: [
      'Gemini API',
      'Prompt Design',
      'Agent Systems',
      'UiPath Studio',
      'Computer Vision',
    ],
  },
  {
    id: 'devops-cloud',
    name: 'Tools & Cloud',
    number: '05',
    skills: [
      'Git and GitHub',
      'Vercel',
      'Postman',
      'Android Studio',
      'Agile Delivery',
    ],
  },
];

// Party popper confetti particle type
interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  tilt: number;
  tiltSpeed: number;
  opacity: number;
  shape: 'rect' | 'streamer' | 'circle';
}

const CONFETTI_COLORS = [
  '#ffffff',
  '#f59e0b',
  '#38bdf8',
  '#10b981',
  '#f43f5e',
  '#fbbf24',
  '#a855f7',
];

// Web Audio API Synthesizer (Zero External Dependencies)
function playSound(type: 'swish' | 'bounce' | 'aim' | 'launch') {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (type === 'swish') {
      // Nylon net swish (bandpass filtered noise)
      const bufferSize = ctx.sampleRate * 0.35;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(450, ctx.currentTime + 0.32);
      filter.Q.value = 3.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.34);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } else if (type === 'bounce') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(130, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.14);

      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } else if (type === 'launch') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.12);

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.13);
    }
  } catch {
    // Ignore audio permission/autoplay errors
  }
}

export const TechStackPanel: React.FC<TechStackPanelProps> = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiParticlesRef = useRef<ConfettiParticle[]>([]);
  const confettiRafRef = useRef<number | null>(null);
  const splashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Game state
  const [currentCategoryIndex, setCurrentCategoryIndex] = useState(0);
  const [displayCategoryIndex, setDisplayCategoryIndex] = useState(0);
  const [scoreCount, setScoreCount] = useState(0);
  const [streakCount, setStreakCount] = useState(0);
  const [isAiming, setIsAiming] = useState(false);
  const [isHoopMoving, setIsHoopMoving] = useState(false);
  const isHoopMovingRef = useRef(false);
  const latestHoopScreenXRef = useRef(0.5);
  const [scoredSplash, setScoredSplash] = useState<{
    key: number;
    category: string;
    skills: string[];
  } | null>(null);

  const toggleMoveBasket = useCallback(() => {
    setIsHoopMoving((prev) => {
      const next = !prev;
      isHoopMovingRef.current = next;
      return next;
    });
  }, []);

  const currentCategory = CATEGORIES[currentCategoryIndex];
  const displayCategory = CATEGORIES[displayCategoryIndex];

  // Party Popper Confetti Cannon System
  const startConfettiLoop = useCallback(() => {
    if (confettiRafRef.current !== null) return;

    const tick = () => {
      const canvas = confettiCanvasRef.current;
      if (!canvas) {
        confettiRafRef.current = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        confettiRafRef.current = null;
        return;
      }

      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const particles = confettiParticlesRef.current;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.32;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.tilt += p.tiltSpeed;

        if (p.y > canvas.height * 0.72) {
          p.opacity -= 0.025;
        }

        if (p.opacity <= 0 || p.y > canvas.height + 40) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        const scaleY = Math.cos(p.tilt);
        ctx.scale(1, Math.abs(scaleY) < 0.2 ? 0.2 : scaleY);
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'streamer') {
          ctx.fillRect(-p.w * 0.8, -p.h * 0.3, p.w * 1.6, p.h * 0.6);
        } else {
          ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        confettiRafRef.current = requestAnimationFrame(tick);
      } else {
        confettiRafRef.current = null;
      }
    };

    confettiRafRef.current = requestAnimationFrame(tick);
  }, []);

  const firePartyPoppers = useCallback(() => {
    const canvas = confettiCanvasRef.current;
    const W = window.innerWidth;
    const H = window.innerHeight;
    if (canvas) {
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
    }

    // Confetti cannons erupting from left & right sides around the current hoop X
    const cx = latestHoopScreenXRef.current;
    const origins = [
      { x: W * Math.max(0.18, cx - 0.06), y: H * 0.36, baseAngle: -Math.PI * 0.65 },
      { x: W * Math.min(0.82, cx + 0.06), y: H * 0.36, baseAngle: -Math.PI * 0.35 },
      { x: W * cx, y: H * 0.35, baseAngle: -Math.PI * 0.5 },
    ];

    const newParticles: ConfettiParticle[] = [];
    origins.forEach((origin, oIdx) => {
      const count = oIdx === 2 ? 45 : 65;
      for (let i = 0; i < count; i++) {
        const spread = oIdx === 2 ? 2.0 : 0.85;
        const angle = origin.baseAngle + (Math.random() - 0.5) * spread;
        const speed = 5 + Math.random() * 12;
        const shapes: ('rect' | 'streamer' | 'circle')[] = ['rect', 'streamer', 'circle'];
        newParticles.push({
          x: origin.x + (Math.random() - 0.5) * 24,
          y: origin.y + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          w: 8 + Math.random() * 7,
          h: 5 + Math.random() * 6,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * 360,
          rotationSpeed: (Math.random() - 0.5) * 14,
          tilt: Math.random() * Math.PI * 2,
          tiltSpeed: 0.08 + Math.random() * 0.14,
          opacity: 1,
          shape: shapes[Math.floor(Math.random() * shapes.length)],
        });
      }
    });

    confettiParticlesRef.current.push(...newParticles);
    startConfettiLoop();
  }, [startConfettiLoop]);

  // Callbacks to update React state from Three/Cannon loop
  const handleScoreRef = useRef<() => void>(() => {});
  const handleScore = useCallback(() => {
    playSound('swish');
    firePartyPoppers();
    setScoreCount((s) => s + 1);
    setStreakCount((st) => st + 1);

    setCurrentCategoryIndex((prevIndex) => {
      const scoredCat = CATEGORIES[prevIndex];
      const nextIndex = (prevIndex + 1) % CATEGORIES.length;

      setDisplayCategoryIndex(prevIndex);
      setScoredSplash({
        key: Date.now(),
        category: scoredCat.name,
        skills: scoredCat.skills,
      });

      if (splashTimeoutRef.current) clearTimeout(splashTimeoutRef.current);
      splashTimeoutRef.current = setTimeout(() => {
        setScoredSplash(null);
        setDisplayCategoryIndex(nextIndex);
      }, 3000);

      return nextIndex;
    });
  }, [firePartyPoppers]);
  handleScoreRef.current = handleScore;

  // Cleanup timers and animation frame on unmount
  useEffect(() => {
    return () => {
      if (splashTimeoutRef.current) clearTimeout(splashTimeoutRef.current);
      if (confettiRafRef.current !== null) cancelAnimationFrame(confettiRafRef.current);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ==============================================================
    // 1. THREE.JS SCENE & TRANSPARENT RENDERER
    // ==============================================================
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 2.5, 13.5);
    camera.lookAt(0, 2.0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.className = 'absolute inset-0 w-full h-full block touch-none z-10';
    container.appendChild(canvas);

    // ==============================================================
    // 2. LIGHTING
    // ==============================================================
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.3);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2.2);
    dirLight.position.set(5, 12, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.1);
    rimLight.position.set(-6, 8, -4);
    scene.add(rimLight);

    // ==============================================================
    // 3. CANNON-ES PHYSICS WORLD
    // ==============================================================
    const world = new CANNON.World();
    world.gravity.set(0, -18, 0);
    world.allowSleep = false;

    const ballMaterial = new CANNON.Material('ball');
    const boardMaterial = new CANNON.Material('board');
    const rimMaterial = new CANNON.Material('rim');
    const groundMaterial = new CANNON.Material('ground');

    world.addContactMaterial(
      new CANNON.ContactMaterial(ballMaterial, boardMaterial, {
        restitution: 0.65,
        friction: 0.15,
      })
    );
    world.addContactMaterial(
      new CANNON.ContactMaterial(ballMaterial, rimMaterial, {
        restitution: 0.55,
        friction: 0.25,
      })
    );
    world.addContactMaterial(
      new CANNON.ContactMaterial(ballMaterial, groundMaterial, {
        restitution: 0.68,
        friction: 0.35,
      })
    );

    const groundBody = new CANNON.Body({ mass: 0, material: groundMaterial });
    groundBody.addShape(new CANNON.Plane());
    groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
    groundBody.position.set(0, -5.5, 0);
    world.addBody(groundBody);

    // ==============================================================
    // 4. LOAD & NORMALIZE MODELS VIA GLTFLoader
    // ==============================================================
    const loader = new GLTFLoader();

    let hoopGroup: THREE.Group | null = null;
    let boardBody: CANNON.Body | null = null;
    let rimBody: CANNON.Body | null = null;
    let netMesh: THREE.Mesh | null = null;
    let ballMesh: THREE.Group | null = null;
    let ballBody: CANNON.Body | null = null;

    const hoopPosition = new THREE.Vector3(0, 3.8, -1.5);
    const ballHome = new THREE.Vector3(0, 0.7, 6.8);
    let rimRadius = 0.52;
    let ballRadius = 0.26;
    const rimCenterWorld = new THREE.Vector3(0, 3.19, -0.83);
    let hoopMovePhase = 0;
    let hoopOffsetX = 0;

    // Trajectory Curve
    const trajectoryMaxPoints = 28;
    const trajectoryGeo = new THREE.BufferGeometry();
    const trajectoryPositions = new Float32Array(trajectoryMaxPoints * 3);
    trajectoryGeo.setAttribute('position', new THREE.BufferAttribute(trajectoryPositions, 3));
    const trajectoryMat = new THREE.LineDashedMaterial({
      color: 0xffffff,
      dashSize: 0.25,
      gapSize: 0.18,
      linewidth: 2,
      transparent: true,
      opacity: 0,
    });
    const trajectoryLine = new THREE.Line(trajectoryGeo, trajectoryMat);
    trajectoryLine.computeLineDistances();
    scene.add(trajectoryLine);

    loader.load(
      '/models/basketball_hoop.glb',
      (gltf) => {
        hoopGroup = gltf.scene;

        const hoopBox = new THREE.Box3().setFromObject(hoopGroup);
        const hoopSize = new THREE.Vector3();
        hoopBox.getSize(hoopSize);

        const desiredWidth = 2.4;
        const scaleFactor = desiredWidth / Math.max(hoopSize.x, 1);
        hoopGroup.scale.setScalar(scaleFactor);
        hoopGroup.position.copy(hoopPosition);

        hoopGroup.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            if (mesh.name.toLowerCase().includes('net') || mesh.name === 'Object_3') {
              netMesh = mesh;
            }
          }
        });
        scene.add(hoopGroup);

        rimRadius = 23.5 * scaleFactor;
        rimCenterWorld.set(
          hoopPosition.x,
          hoopPosition.y - 27.8 * scaleFactor,
          hoopPosition.z + 30.43 * scaleFactor
        );

        boardBody = new CANNON.Body({
          mass: 0,
          material: boardMaterial,
          position: new CANNON.Vec3(hoopPosition.x, hoopPosition.y, hoopPosition.z),
        });
        boardBody.addShape(new CANNON.Box(new CANNON.Vec3(1.2, 0.85, 0.06)));
        world.addBody(boardBody);

        rimBody = new CANNON.Body({
          mass: 0,
          material: rimMaterial,
          position: new CANNON.Vec3(rimCenterWorld.x, rimCenterWorld.y, rimCenterWorld.z),
        });
        const numRimSpheres = 16;
        for (let i = 0; i < numRimSpheres; i++) {
          const theta = (i / numRimSpheres) * Math.PI * 2;
          const rx = Math.sin(theta) * (rimRadius + 0.02);
          const rz = Math.cos(theta) * (rimRadius + 0.02);
          rimBody.addShape(new CANNON.Sphere(0.035), new CANNON.Vec3(rx, 0, rz));
        }
        world.addBody(rimBody);

        rimBody.addEventListener('collide', () => {
          playSound('bounce');
        });
        boardBody.addEventListener('collide', () => {
          playSound('bounce');
        });
      },
      undefined,
      (err) => console.error('Error loading basketball_hoop.glb:', err)
    );

    loader.load(
      '/models/basketball.glb',
      (gltf) => {
        ballMesh = gltf.scene;

        const ballBox = new THREE.Box3().setFromObject(ballMesh);
        const ballSize = new THREE.Vector3();
        ballBox.getSize(ballSize);

        const targetBallDiameter = rimRadius * 2 * 0.5;
        ballRadius = targetBallDiameter / 2;
        const ballScale = targetBallDiameter / Math.max(ballSize.x, 0.1);
        ballMesh.scale.setScalar(ballScale);
        ballMesh.position.copy(ballHome);

        ballMesh.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
          }
        });
        scene.add(ballMesh);

        ballBody = new CANNON.Body({
          mass: 0.62,
          material: ballMaterial,
          linearDamping: 0.04,
          angularDamping: 0.08,
          position: new CANNON.Vec3(ballHome.x, ballHome.y, ballHome.z),
        });
        ballBody.addShape(new CANNON.Sphere(ballRadius));
        world.addBody(ballBody);

        ballBody.addEventListener('collide', (e: { body: CANNON.Body }) => {
          if (e.body === groundBody) {
            playSound('bounce');
          }
        });
      },
      undefined,
      (err) => console.error('Error loading basketball.glb:', err)
    );

    // ==============================================================
    // 5. SLINGSHOT AIM & FLICK SHOOTING GESTURE
    // ==============================================================
    let dragging = false;
    let dragStart = { x: 0, y: 0 };
    let shotInFlight = false;
    let flightSimTime = 0;
    let prevBallY = ballHome.y;
    let hasScoredThisShot = false;
    let netWobble = 0;

    const resetBall = () => {
      if (!ballBody || !ballMesh) return;
      ballBody.velocity.set(0, 0, 0);
      ballBody.angularVelocity.set(0, 0, 0);
      ballBody.position.set(ballHome.x, ballHome.y, ballHome.z);
      ballMesh.position.copy(ballHome);
      ballMesh.quaternion.identity();
      shotInFlight = false;
      flightSimTime = 0;
      prevBallY = ballHome.y;
      hasScoredThisShot = false;
      trajectoryMat.opacity = 0;
      setIsAiming(false);
    };

    const updateTrajectory = (origin: THREE.Vector3, vx: number, vy: number, vz: number) => {
      const positions = trajectoryGeo.attributes.position.array as Float32Array;
      const dt = 0.034;
      for (let i = 0; i < trajectoryMaxPoints; i++) {
        const t = i * dt;
        const px = origin.x + vx * t;
        const py = origin.y + vy * t + 0.5 * (-18) * t * t;
        const pz = origin.z + vz * t;
        positions[i * 3] = px;
        positions[i * 3 + 1] = py;
        positions[i * 3 + 2] = pz;
      }
      trajectoryGeo.attributes.position.needsUpdate = true;
      trajectoryLine.computeLineDistances();
      trajectoryMat.opacity = 0.85;
    };

    const getLaunchVector = (deltaX: number, deltaY: number) => {
      const clampedDy = Math.min(Math.max(deltaY, 0), 200);
      const normY = clampedDy / 120;
      const vx = -deltaX * 0.016;
      const vy = 8.6 + normY * 3.0;
      const vz = -(6.8 + normY * 2.2);
      return { vx, vy, vz, power: clampedDy };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (shotInFlight) return;
      const rect = canvas.getBoundingClientRect();
      const clickY = e.clientY - rect.top;
      if (clickY < rect.height * 0.35) return;

      dragging = true;
      dragStart = { x: e.clientX, y: e.clientY };
      setIsAiming(true);
      canvas.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || shotInFlight) return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;

      if (ballMesh) {
        ballMesh.position.set(
          ballHome.x + dx * 0.003,
          ballHome.y - Math.min(Math.max(dy * 0.0035, -0.2), 0.7),
          ballHome.z + Math.min(Math.max(dy * 0.0045, -0.2), 0.8)
        );
      }

      if (dy > 8) {
        const { vx, vy, vz } = getLaunchVector(dx, dy);
        const origin = ballMesh ? ballMesh.position : ballHome;
        updateTrajectory(origin, vx, vy, vz);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      setIsAiming(false);
      canvas.releasePointerCapture?.(e.pointerId);

      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      const { vx, vy, vz, power } = getLaunchVector(dx, dy);

      if (power > 16 && ballBody && ballMesh) {
        shotInFlight = true;
        flightSimTime = 0;
        prevBallY = ballMesh.position.y;
        hasScoredThisShot = false;
        trajectoryMat.opacity = 0;

        ballBody.position.set(ballMesh.position.x, ballMesh.position.y, ballMesh.position.z);
        ballBody.velocity.set(vx, vy, vz);
        ballBody.angularVelocity.set(-14 - power * 0.04, 0, 0);
        playSound('launch');
      } else {
        if (ballMesh) ballMesh.position.copy(ballHome);
        trajectoryMat.opacity = 0;
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    // ==============================================================
    // 6. ANIMATION & PHYSICS STEP LOOP
    // ==============================================================
    let animationFrameId = 0;
    let lastTime = performance.now();

    const HOOP_SWEEP_RANGE = 2.05;
    const HOOP_SWEEP_SPEED = 1.5;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      // Move basket smoothly left & right when challenge mode is active
      if (isHoopMovingRef.current) {
        hoopMovePhase += dt * HOOP_SWEEP_SPEED;
        const targetOffsetX = Math.sin(hoopMovePhase) * HOOP_SWEEP_RANGE;
        hoopOffsetX += (targetOffsetX - hoopOffsetX) * Math.min(1, dt * 8);
      } else if (Math.abs(hoopOffsetX) > 0.002) {
        hoopOffsetX += (0 - hoopOffsetX) * Math.min(1, dt * 6);
      } else {
        hoopOffsetX = 0;
        hoopMovePhase = 0;
      }

      const currentHoopX = hoopPosition.x + hoopOffsetX;
      if (hoopGroup) {
        hoopGroup.position.x = currentHoopX;
      }
      if (boardBody) {
        boardBody.position.x = currentHoopX;
      }
      if (rimBody) {
        rimBody.position.x = currentHoopX;
      }
      rimCenterWorld.x = currentHoopX;
      latestHoopScreenXRef.current = 0.5 + currentHoopX / 15.6;

      world.step(1 / 60, dt, 6);

      if (ballBody && ballMesh) {
        if (shotInFlight) {
          flightSimTime += dt;
          ballMesh.position.copy(ballBody.position as unknown as THREE.Vector3);
          ballMesh.quaternion.copy(ballBody.quaternion as unknown as THREE.Quaternion);

          const currentY = ballBody.position.y;
          const distXZ = Math.hypot(
            ballBody.position.x - rimCenterWorld.x,
            ballBody.position.z - rimCenterWorld.z
          );

          if (
            !hasScoredThisShot &&
            prevBallY >= rimCenterWorld.y &&
            currentY < rimCenterWorld.y &&
            distXZ < rimRadius * 0.92 &&
            ballBody.velocity.y < -0.25
          ) {
            hasScoredThisShot = true;
            netWobble = 1.0;
            handleScoreRef.current();
          }

          prevBallY = currentY;

          if (flightSimTime > 2.6 || currentY < -3.0) {
            resetBall();
          }
        } else if (!dragging) {
          ballMesh.position.copy(ballHome);
          ballMesh.rotation.y += 0.005;
        }
      }

      if (netMesh && netWobble > 0.01) {
        netWobble *= 0.92;
        const stretch = 1.0 + Math.sin(now * 0.03) * netWobble * 0.18;
        netMesh.scale.set(1.0 + netWobble * 0.08, stretch, 1.0 + netWobble * 0.08);
      } else if (netMesh) {
        netMesh.scale.set(1, 1, 1);
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-screen bg-[#0a0b0d] select-none overflow-hidden touch-none"
      style={{
        fontFamily: 'var(--font-plus-jakarta), var(--font-geist-sans), sans-serif',
      }}
    >
      {/* Crisp Architectural Indoor Half-Court Background */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <img
          src="/images/basketball-bg.jpg"
          alt=""
          className="w-full h-full object-cover object-center brightness-[0.9] contrast-[1.04]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(8,9,11,0.78) 0%, rgba(8,9,11,0.42) 26%, rgba(8,9,11,0.06) 52%, rgba(8,9,11,0.22) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,9,11,0.76) 0%, rgba(8,9,11,0.16) 22%, rgba(8,9,11,0) 58%, rgba(8,9,11,0.46) 100%)',
          }}
        />
      </div>

      {/* Party Popper Confetti Layer */}
      <canvas
        ref={confettiCanvasRef}
        className="fixed inset-0 w-full h-full z-30 pointer-events-none"
      />

      {/* Left Side: Plain Display Typography Tech Stack List (No Box, No Eyebrow) */}
      <div className="absolute top-32 md:top-28 left-6 sm:left-12 lg:left-14 z-20 pointer-events-none max-w-[340px] sm:max-w-[400px]">
        <div className="mb-4">
          <span className="text-xs font-semibold tracking-wider text-[#f2a33a] tabular-nums block">
            {displayCategory.number}
          </span>
          <h2
            className="mt-1 text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-white leading-none"
            style={{
              fontFamily: 'var(--font-display-typing), sans-serif',
              textShadow: '0 4px 20px rgba(0,0,0,0.9)',
            }}
          >
            {displayCategory.name}
          </h2>
        </div>

        <div className="space-y-1.5 sm:space-y-2 mt-4">
          <AnimatePresence mode="popLayout">
            {displayCategory.skills.map((skill, index) => (
              <motion.div
                key={`${displayCategory.id}-${skill}`}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.22, delay: index * 0.035 }}
                className="text-lg sm:text-xl lg:text-[22px] font-semibold tracking-tight text-zinc-100 leading-snug"
                style={{ textShadow: '0 2px 12px rgba(0,0,0,0.95)' }}
              >
                {skill}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Top Center (Spacious Navigation + Aim Instruction Above Basket) */}
      <div className="absolute top-16 md:top-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none w-full max-w-[620px] px-4">
        <div className="pointer-events-auto flex items-center gap-6 sm:gap-8 flex-wrap justify-center">
          {CATEGORIES.map((cat, idx) => {
            const isActive = currentCategoryIndex === idx;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCurrentCategoryIndex(idx);
                  setDisplayCategoryIndex(idx);
                }}
                className={`pb-1.5 text-[13px] sm:text-sm tracking-normal transition-colors duration-150 cursor-pointer border-b-2 ${
                  isActive
                    ? 'border-[#f2a33a] text-white font-semibold'
                    : 'border-transparent text-zinc-400 hover:text-zinc-100 font-medium'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <span
          className={`mt-4 sm:mt-5 text-[13px] font-medium text-center transition-colors duration-150 ${
            isAiming ? 'text-[#f2a33a]' : 'text-zinc-300'
          }`}
          style={{ textShadow: '0 2px 10px rgba(0,0,0,0.95)' }}
        >
          {isAiming ? 'Release to shoot' : 'Drag the ball down and release to shoot'}
        </span>
      </div>

      {/* Top Right: Clean Sans Scoreboard & Move Basket Difficulty Control */}
      <div className="absolute top-6 sm:top-7 right-6 sm:right-12 z-20 flex flex-col items-end gap-3.5 pointer-events-auto">
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-[11px] font-medium text-zinc-400 leading-none">
              Scored
            </span>
            <span
              className="mt-1 text-2xl sm:text-[26px] font-bold text-white tabular-nums leading-none"
              style={{ fontFamily: 'var(--font-display-typing), sans-serif' }}
            >
              {scoreCount}
            </span>
          </div>

          <span className="w-px h-7 bg-white/15" aria-hidden="true" />

          <div className="flex flex-col items-end">
            <span className="text-[11px] font-medium text-zinc-400 leading-none">
              Streak
            </span>
            <span
              className="mt-1 text-2xl sm:text-[26px] font-bold text-[#f2a33a] tabular-nums leading-none"
              style={{ fontFamily: 'var(--font-display-typing), sans-serif' }}
            >
              {streakCount}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleMoveBasket}
          aria-pressed={isHoopMoving}
          className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            isHoopMoving
              ? 'bg-[#1a150e] border-[#f2a33a] text-[#f2a33a]'
              : 'bg-[#121316] border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:text-white'
          }`}
        >
          <MoveHorizontal className="w-3.5 h-3.5 shrink-0" />
          <span>Move basket</span>
          <span
            className={`pl-2 border-l text-[11px] font-semibold ${
              isHoopMoving
                ? 'border-[#f2a33a]/40 text-[#f2a33a]'
                : 'border-zinc-700 text-zinc-400'
            }`}
          >
            {isHoopMoving ? 'On' : 'Off'}
          </span>
        </button>
      </div>

      {/* On-Screen Tech Stack Reveal When Ball Goes Into Basket */}
      <AnimatePresence>
        {scoredSplash && (
          <motion.div
            key={scoredSplash.key}
            initial={{ opacity: 0, scale: 0.88, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.03, y: -12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="fixed inset-x-0 top-[61%] -translate-y-1/2 z-30 flex flex-col items-center justify-center pointer-events-none px-6 text-center"
          >
            <span
              className="text-sm text-[#f2a33a] font-semibold mb-1.5"
              style={{ textShadow: '0 2px 10px rgba(0,0,0,0.95)' }}
            >
              Swish
            </span>
            <h3
              className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-none"
              style={{
                fontFamily: 'var(--font-display-typing), sans-serif',
                textShadow: '0 8px 32px rgba(0,0,0,0.95)',
              }}
            >
              {scoredSplash.category}
            </h3>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 max-w-2xl">
              {scoredSplash.skills.map((skill, i) => (
                <motion.span
                  key={skill}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.06 + i * 0.04 }}
                  className="text-base sm:text-xl font-semibold tracking-tight text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.98)]"
                >
                  {skill}
                </motion.span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TechStackPanel;
