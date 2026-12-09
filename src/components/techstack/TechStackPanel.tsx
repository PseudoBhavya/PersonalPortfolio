'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as CANNON from 'cannon-es';
import { motion, AnimatePresence } from 'framer-motion';
import { MoveHorizontal } from 'lucide-react';
import {
  buildCrystalCoreLogoTexture,
  pickCategoryCrystalLogo,
} from './crystalTechLogos';

interface TechStackPanelProps {
  onClose?: () => void;
}

interface SkillItem {
  label: string;
  color: string;
}

interface CategorySpec {
  id: string;
  name: string;
  number: string;
  accent: string;
  skills: SkillItem[];
}

const CATEGORIES: CategorySpec[] = [
  {
    id: 'frontend',
    name: 'Frontend',
    number: '01',
    accent: '#38bdf8',
    skills: [
      { label: 'React.js 19', color: '#61dafb' },
      { label: 'Next.js (App Router)', color: '#94a3b8' },
      { label: 'TypeScript', color: '#60a5fa' },
      { label: 'JavaScript (ES6+)', color: '#facc15' },
      { label: 'Tailwind CSS', color: '#22d3ee' },
      { label: 'HTML5 & CSS3', color: '#fb923c' },
      { label: 'Framer Motion', color: '#e879f9' },
      { label: 'Three.js (WebGL)', color: '#34d399' },
      { label: 'Context API', color: '#93c5fd' },
      { label: 'Responsive Design', color: '#38bdf8' },
    ],
  },
  {
    id: 'backend',
    name: 'Backend',
    number: '02',
    accent: '#4ade80',
    skills: [
      { label: 'Node.js', color: '#4ade80' },
      { label: 'Express.js', color: '#a3e635' },
      { label: 'Spring Boot', color: '#34d399' },
      { label: 'Flask', color: '#67e8f9' },
      { label: 'FastAPI', color: '#2dd4bf' },
      { label: 'REST APIs', color: '#38bdf8' },
      { label: 'JWT & Google OAuth', color: '#fbbf24' },
      { label: 'Auth & RBAC', color: '#c4b5fd' },
    ],
  },
  {
    id: 'database',
    name: 'Database',
    number: '03',
    accent: '#fbbf24',
    skills: [
      { label: 'PostgreSQL (Neon)', color: '#60a5fa' },
      { label: 'MySQL', color: '#38bdf8' },
      { label: 'SQL Tuning', color: '#f59e0b' },
      { label: 'JSON Datastores', color: '#fde047' },
      { label: 'File I/O (CSV / XML / Pickle)', color: '#fb923c' },
      { label: 'Relational Data Modeling', color: '#34d399' },
    ],
  },
  {
    id: 'ai-ml',
    name: 'AI & ML',
    number: '04',
    accent: '#c084fc',
    skills: [
      { label: 'Gemini API', color: '#a78bfa' },
      { label: 'Prompt Engineering', color: '#c084fc' },
      { label: 'Multi-Agent Workflows', color: '#f472b6' },
      { label: 'UiPath Studio (RPA)', color: '#fb923c' },
      { label: 'Computer Vision & OpenCV', color: '#22d3ee' },
      { label: 'Image Proc. & PCA Denoising', color: '#38bdf8' },
      { label: 'Streamlit & Pandas', color: '#fb7185' },
      { label: 'Kociemba Solver', color: '#34d399' },
    ],
  },
  {
    id: 'devops-cloud',
    name: 'Tools & Cloud',
    number: '05',
    accent: '#fb923c',
    skills: [
      { label: 'AWS Cloud Foundations', color: '#fb923c' },
      { label: 'Vercel', color: '#e2e8f0' },
      { label: 'Docker', color: '#38bdf8' },
      { label: 'Git & GitHub', color: '#f87171' },
      { label: 'Postman', color: '#fdba74' },
      { label: 'Android Studio', color: '#4ade80' },
      { label: 'Flutter & PyQt6', color: '#22d3ee' },
      { label: 'Unit Testing & Agile', color: '#a78bfa' },
    ],
  },
  {
    id: 'languages',
    name: 'Languages',
    number: '06',
    accent: '#facc15',
    skills: [
      { label: 'Java', color: '#fb923c' },
      { label: 'Python', color: '#facc15' },
      { label: 'JavaScript', color: '#fde047' },
      { label: 'TypeScript', color: '#60a5fa' },
      { label: 'C++', color: '#38bdf8' },
      { label: 'Kotlin', color: '#c084fc' },
      { label: 'Dart', color: '#22d3ee' },
      { label: 'SQL', color: '#34d399' },
    ],
  },
];

const FLASH_ANCHOR_SLOTS: ReadonlyArray<{ xPct: number; yPct: number; rotDeg: number }> = [
  { xPct: 40, yPct: 26, rotDeg: -6 },
  { xPct: 68, yPct: 24, rotDeg: 5 },
  { xPct: 37, yPct: 48, rotDeg: 4 },
  { xPct: 72, yPct: 45, rotDeg: -5 },
  { xPct: 44, yPct: 69, rotDeg: -4 },
  { xPct: 66, yPct: 68, rotDeg: 6 },
];

function pickRandomFlashSkills(skills: SkillItem[]): Array<{
  skill: SkillItem;
  xPct: number;
  yPct: number;
  rotDeg: number;
  delay: number;
}> {
  const pool = [...skills];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const chosen = pool.slice(0, Math.min(FLASH_ANCHOR_SLOTS.length, pool.length));
  return chosen.map((skill, idx) => {
    const slot = FLASH_ANCHOR_SLOTS[idx];
    return {
      skill,
      xPct: slot.xPct + (Math.random() - 0.5) * 4,
      yPct: slot.yPct + (Math.random() - 0.5) * 4,
      rotDeg: slot.rotDeg,
      delay: idx * 0.075,
    };
  });
}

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
  const currentCategoryIdRef = useRef<string>(CATEGORIES[0].id);
  const shotSerialRef = useRef(0);
  const updateCrystalCoreLogoRef = useRef<(catId: string, seed: number) => void>(() => {});
  const [scoredSplash, setScoredSplash] = useState<{
    key: number;
    category: string;
    accent: string;
    spotlightSkill: SkillItem;
    flashNodes: ReturnType<typeof pickRandomFlashSkills>;
  } | null>(null);

  const toggleMoveBasket = useCallback(() => {
    setIsHoopMoving((prev) => {
      const next = !prev;
      isHoopMovingRef.current = next;
      return next;
    });
  }, []);

  const displayCategory = CATEGORIES[displayCategoryIndex];

  useEffect(() => {
    const catId = CATEGORIES[currentCategoryIndex]?.id ?? 'frontend';
    currentCategoryIdRef.current = catId;
    updateCrystalCoreLogoRef.current(catId, shotSerialRef.current);
  }, [currentCategoryIndex]);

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
      const flashNodes = pickRandomFlashSkills(scoredCat.skills);
      setScoredSplash({
        key: Date.now(),
        category: scoredCat.name,
        accent: scoredCat.accent,
        spotlightSkill:
          flashNodes[0]?.skill ?? scoredCat.skills[0],
        flashNodes,
      });

      if (splashTimeoutRef.current) clearTimeout(splashTimeoutRef.current);
      splashTimeoutRef.current = setTimeout(() => {
        setScoredSplash(null);
        setDisplayCategoryIndex(nextIndex);
      }, 3000);

      return nextIndex;
    });
  }, [firePartyPoppers]);

  useEffect(() => {
    handleScoreRef.current = handleScore;
  }, [handleScore]);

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

    const activeLogoTexCache = new Map<string, THREE.CanvasTexture>();
    let coreSpriteMat: THREE.SpriteMaterial | null = null;
    let coreSprite: THREE.Sprite | null = null;

    const getLogoTex = (catId: string, seed: number) => {
      const spec = pickCategoryCrystalLogo(catId, seed);
      let tex = activeLogoTexCache.get(spec.id);
      if (!tex) {
        tex = buildCrystalCoreLogoTexture(spec);
        activeLogoTexCache.set(spec.id, tex);
      }
      return tex;
    };

    updateCrystalCoreLogoRef.current = (catId: string, seed: number) => {
      if (!coreSpriteMat) return;
      coreSpriteMat.map = getLogoTex(catId, seed);
      coreSpriteMat.needsUpdate = true;
    };

    loader.load(
      '/models/crystal_ball.glb',
      (gltf) => {
        const rawBall = gltf.scene;
        const ballBox = new THREE.Box3().setFromObject(rawBall);
        const ballSize = new THREE.Vector3();
        const ballCenter = new THREE.Vector3();
        ballBox.getSize(ballSize);
        ballBox.getCenter(ballCenter);

        const targetBallDiameter = rimRadius * 2 * 0.5;
        ballRadius = targetBallDiameter / 2;
        const ballScale = targetBallDiameter / Math.max(ballSize.x, ballSize.y, ballSize.z, 0.05);

        rawBall.scale.setScalar(ballScale);
        rawBall.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(rawBall);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);
        rawBall.position.sub(scaledCenter);

        rawBall.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = child as THREE.Mesh;
            m.castShadow = true;
            m.renderOrder = 2;
            const srcMat = m.material as THREE.MeshStandardMaterial;
            m.material = new THREE.MeshPhysicalMaterial({
              color: new THREE.Color('#dbeafe'),
              map: srcMat?.map ?? null,
              transparent: true,
              opacity: 0.42,
              roughness: 0.08,
              metalness: 0.08,
              clearcoat: 1.0,
              clearcoatRoughness: 0.06,
              reflectivity: 0.95,
              depthWrite: false,
            });
          }
        });

        const orbGroup = new THREE.Group();
        orbGroup.position.copy(ballHome);

        // Suspended full-color tech stack medallion floating cleanly at exact center inside crystal
        const initTex = getLogoTex(currentCategoryIdRef.current, shotSerialRef.current);
        coreSpriteMat = new THREE.SpriteMaterial({
          map: initTex,
          transparent: true,
          depthWrite: false,
        });
        coreSprite = new THREE.Sprite(coreSpriteMat);
        coreSprite.scale.set(targetBallDiameter * 0.80, targetBallDiameter * 0.80, 1);
        coreSprite.renderOrder = 1;
        orbGroup.add(coreSprite);
        orbGroup.add(rawBall);

        ballMesh = orbGroup;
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
      (err) => console.error('Error loading crystal_ball.glb:', err)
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
      shotSerialRef.current += 1;
      updateCrystalCoreLogoRef.current(currentCategoryIdRef.current, shotSerialRef.current);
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
      for (const t of activeLogoTexCache.values()) {
        t.dispose();
      }
      activeLogoTexCache.clear();
      coreSpriteMat?.dispose();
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

      {/* Left Side: Crisp Color-Separated Display Stack List (No Box, No Eyebrow) */}
      <div className="absolute top-28 md:top-24 left-6 sm:left-12 lg:left-14 z-20 pointer-events-none max-w-[340px] sm:max-w-[410px]">
        <div className="mb-3.5">
          <span
            className="text-xs font-bold tracking-widest tabular-nums block"
            style={{ color: displayCategory.accent }}
          >
            {displayCategory.number}
          </span>
          <h2
            className="mt-1 text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-none"
            style={{
              fontFamily: 'var(--font-display-typing), sans-serif',
              textShadow: '0 4px 20px rgba(0,0,0,0.9)',
            }}
          >
            {displayCategory.name}
          </h2>
          <div
            className="mt-2.5 h-[2px] w-14 rounded-full"
            style={{ backgroundColor: displayCategory.accent }}
          />
        </div>

        <div className="space-y-1.5 sm:space-y-2 mt-3.5">
          <AnimatePresence mode="popLayout">
            {displayCategory.skills.map((skill, index) => (
              <motion.div
                key={`${displayCategory.id}-${skill.label}`}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.22, delay: index * 0.03 }}
                className="flex items-center gap-2.5 text-[16px] sm:text-[18px] lg:text-[20px] font-semibold tracking-tight leading-snug"
                style={{
                  color: skill.color,
                  textShadow: '0 2px 14px rgba(0,0,0,0.95)',
                }}
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: skill.color,
                    boxShadow: `0 0 8px ${skill.color}`,
                  }}
                />
                <span>{skill.label}</span>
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
                    ? 'text-white font-semibold'
                    : 'border-transparent text-zinc-400 hover:text-zinc-100 font-medium'
                }`}
                style={isActive ? { borderBottomColor: cat.accent } : undefined}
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

      {/* On-Screen Eye-Catchy Random Tech Stack Flashes & Swish Banner When Scoring a Basket */}
      <AnimatePresence>
        {scoredSplash && (
          <motion.div
            key={scoredSplash.key}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-30 pointer-events-none overflow-hidden"
          >
            {/* Dynamic Kinetic Flash Screen Sweep */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.35, 0] }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 55% 42%, ${scoredSplash.accent}55 0%, transparent 64%)`,
              }}
            />

            {/* Scattered Randomized Glowing Stack Flashes From Active Category */}
            {scoredSplash.flashNodes.map((node) => (
              <motion.div
                key={`${scoredSplash.key}-${node.skill.label}`}
                initial={{
                  opacity: 0,
                  scale: 0.45,
                  y: 18,
                  rotate: node.rotDeg * 1.4,
                }}
                animate={{
                  opacity: [0, 1, 1, 0],
                  scale: [0.45, 1.16, 1.0, 0.92],
                  y: [18, -6, -16, -28],
                  rotate: node.rotDeg,
                }}
                transition={{
                  duration: 2.35,
                  delay: node.delay,
                  times: [0, 0.18, 0.75, 1],
                  ease: 'easeOut',
                }}
                style={{
                  left: `${node.xPct}%`,
                  top: `${node.yPct}%`,
                  color: node.skill.color,
                  borderColor: `${node.skill.color}88`,
                  boxShadow: `0 0 28px ${node.skill.color}55, inset 0 0 14px ${node.skill.color}22`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 px-4 py-2 rounded-full border bg-[#0d1017]/95 text-sm sm:text-lg font-bold tracking-tight whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: node.skill.color,
                      boxShadow: `0 0 10px ${node.skill.color}`,
                    }}
                  />
                  {node.skill.label}
                </span>
              </motion.div>
            ))}

            {/* Center Swish Hero Flash */}
            <motion.div
              initial={{ opacity: 0, scale: 0.82, y: 16 }}
              animate={{ opacity: 1, scale: [0.82, 1.06, 1], y: 0 }}
              exit={{ opacity: 0, scale: 1.04, y: -12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              className="fixed inset-x-0 top-[59%] -translate-y-1/2 flex flex-col items-center justify-center px-6 text-center"
            >
              <span
                className="text-sm font-bold tracking-[0.25em] uppercase mb-1.5"
                style={{
                  color: scoredSplash.accent,
                  textShadow: `0 0 18px ${scoredSplash.accent}`,
                }}
              >
                SWISH · {scoredSplash.category}
              </span>
              <h3
                className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-none"
                style={{
                  fontFamily: 'var(--font-display-typing), sans-serif',
                  color: scoredSplash.spotlightSkill.color,
                  textShadow: `0 0 36px ${scoredSplash.spotlightSkill.color}88, 0 8px 28px rgba(0,0,0,0.95)`,
                }}
              >
                {scoredSplash.spotlightSkill.label}
              </h3>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TechStackPanel;
