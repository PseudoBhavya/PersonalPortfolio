'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as CANNON from 'cannon-es';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw } from 'lucide-react';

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
    number: '01 / 05',
    skills: [
      'React.js 19',
      'Next.js (App Router)',
      'TypeScript',
      'Tailwind CSS',
      'Framer Motion',
      'Context API',
      'Responsive UI Systems'
    ],
  },
  {
    id: 'backend',
    name: 'Backend',
    number: '02 / 05',
    skills: [
      'Node.js',
      'Express.js',
      'Spring Boot',
      'Flask',
      'RESTful APIs',
      'Authentication & RBAC'
    ],
  },
  {
    id: 'database',
    name: 'Database',
    number: '03 / 05',
    skills: [
      'MySQL (3NF Schemas)',
      'PostgreSQL',
      'SQL Query Optimization',
      'JSON Datastores',
      'Data Modeling'
    ],
  },
  {
    id: 'ai-ml',
    name: 'AI / ML',
    number: '04 / 05',
    skills: [
      'Gemini API Integration',
      'Prompt Engineering',
      'Multi-Agent Workflows',
      'UiPath Studio Automation',
      'Computer Vision & Filtering'
    ],
  },
  {
    id: 'devops-cloud',
    name: 'DevOps & Cloud',
    number: '05 / 05',
    skills: [
      'Git & GitHub Workflows',
      'Vercel Deployment',
      'Postman API Testing',
      'Android Studio',
      'Agile Collaboration'
    ],
  },
];

// Web Audio API Synthesizer (Zero External Dependencies)
function playSound(type: 'swish' | 'bounce' | 'aim' | 'launch') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
      // Solid rim / backboard thump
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
      // Gentle flick whoosh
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

  // Game state
  const [currentCategoryIndex, setCurrentCategoryIndex] = useState(0);
  const [scoreCount, setScoreCount] = useState(0);
  const [streakCount, setStreakCount] = useState(0);
  const [revealedSkills, setRevealedSkills] = useState<string[]>(CATEGORIES[0].skills);
  const [isAiming, setIsAiming] = useState(false);
  const [lastScoredCategory, setLastScoredCategory] = useState<string | null>(null);

  const currentCategory = CATEGORIES[currentCategoryIndex];

  // Callbacks to update react state from Three/Cannon loop
  const handleScoreRef = useRef<() => void>(() => {});
  const handleScore = useCallback(() => {
    playSound('swish');
    setScoreCount((s) => s + 1);
    setStreakCount((st) => st + 1);

    setCurrentCategoryIndex((prevIndex) => {
      const nextIndex = (prevIndex + 1) % CATEGORIES.length;
      setRevealedSkills(CATEGORIES[nextIndex].skills);
      setLastScoredCategory(CATEGORIES[prevIndex].name);
      return nextIndex;
    });
  }, []);
  handleScoreRef.current = handleScore;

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
      alpha: true, // Completely transparent background
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0); // 100% transparent
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.className = 'absolute inset-0 w-full h-full block touch-none';
    container.appendChild(canvas);

    // ==============================================================
    // 2. LIGHTING
    // ==============================================================
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2.2);
    dirLight.position.set(5, 12, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.0);
    rimLight.position.set(-6, 8, -4);
    scene.add(rimLight);

    // ==============================================================
    // 3. CANNON-ES PHYSICS WORLD
    // ==============================================================
    const world = new CANNON.World();
    world.gravity.set(0, -18, 0); // Balanced physics gravity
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

    // Ground plane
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
    let netMesh: THREE.Mesh | null = null;
    let ballMesh: THREE.Group | null = null;
    let ballBody: CANNON.Body | null = null;

    // Measurements & Normalized Coordinates
    // Decreased zoom & size for hoop and basketball, centered with generous drag space
    const hoopPosition = new THREE.Vector3(0, 3.8, -1.5);
    const ballHome = new THREE.Vector3(0, 0.7, 6.8);
    let rimRadius = 0.52;
    let ballRadius = 0.26;
    const rimCenterWorld = new THREE.Vector3(0, 3.19, -0.83);

    // Minimalist 3D Trajectory Curve (Three.js Line)
    const trajectoryMaxPoints = 28;
    const trajectoryGeo = new THREE.BufferGeometry();
    const trajectoryPositions = new Float32Array(trajectoryMaxPoints * 3);
    trajectoryGeo.setAttribute('position', new THREE.BufferAttribute(trajectoryPositions, 3));
    const trajectoryMat = new THREE.LineDashedMaterial({
      color: 0xf59e0b,
      dashSize: 0.25,
      gapSize: 0.18,
      linewidth: 2,
      transparent: true,
      opacity: 0,
    });
    const trajectoryLine = new THREE.Line(trajectoryGeo, trajectoryMat);
    trajectoryLine.computeLineDistances();
    scene.add(trajectoryLine);

    // Load Basketball Hoop
    loader.load(
      '/models/basketball_hoop.glb',
      (gltf) => {
        hoopGroup = gltf.scene;

        // Compute Bounding Box of loaded model
        const hoopBox = new THREE.Box3().setFromObject(hoopGroup);
        const hoopSize = new THREE.Vector3();
        hoopBox.getSize(hoopSize);

        // Normalize scale: make backboard ~ 2.4 world units wide (sleek and uncrowded)
        const desiredWidth = 2.4;
        const scaleFactor = desiredWidth / Math.max(hoopSize.x, 1);
        hoopGroup.scale.setScalar(scaleFactor);
        hoopGroup.position.copy(hoopPosition);

        // Enable shadows and find net mesh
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

        // Compute exact normalized rim radius and world center
        rimRadius = 23.5 * scaleFactor;
        rimCenterWorld.set(
          hoopPosition.x,
          hoopPosition.y - 27.8 * scaleFactor,
          hoopPosition.z + 30.43 * scaleFactor
        );

        // --- Backboard Cannon Collider ---
        const boardBody = new CANNON.Body({
          mass: 0,
          material: boardMaterial,
          position: new CANNON.Vec3(hoopPosition.x, hoopPosition.y, hoopPosition.z),
        });
        boardBody.addShape(new CANNON.Box(new CANNON.Vec3(1.2, 0.85, 0.06)));
        world.addBody(boardBody);

        // --- Circular Rim Cannon Colliders (Ring of 16 spheres) ---
        const rimBody = new CANNON.Body({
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

        // Rim bounce audio listener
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

    // Load Basketball
    loader.load(
      '/models/basketball.glb',
      (gltf) => {
        ballMesh = gltf.scene;

        // Compute Bounding Box of loaded ball
        const ballBox = new THREE.Box3().setFromObject(ballMesh);
        const ballSize = new THREE.Vector3();
        ballBox.getSize(ballSize);

        // Physically accurate ratio: ball diameter is ~0.50x of rim diameter
        const targetBallDiameter = rimRadius * 2 * 0.50;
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

        // --- Basketball Cannon Body ---
        ballBody = new CANNON.Body({
          mass: 0.62,
          material: ballMaterial,
          linearDamping: 0.04,
          angularDamping: 0.08,
          position: new CANNON.Vec3(ballHome.x, ballHome.y, ballHome.z),
        });
        ballBody.addShape(new CANNON.Sphere(ballRadius));
        world.addBody(ballBody);

        // Floor bounce audio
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
    let currentDrag = { x: 0, y: 0 };
    let shotInFlight = false;
    let shotTime = 0;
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
      // Pulling down (positive deltaY) charges upward arc & forward thrust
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
      // Allow interaction starting anywhere in the lower 65% of screen
      if (clickY < rect.height * 0.35) return;

      dragging = true;
      dragStart = { x: e.clientX, y: e.clientY };
      currentDrag = { x: 0, y: 0 };
      setIsAiming(true);
      canvas.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || shotInFlight) return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      currentDrag = { x: dx, y: dy };

      if (ballMesh) {
        // Visually stretch slingshot pullback downwards & towards the player with ample drag room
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
        // Execute Shot with Physics
        shotInFlight = true;
        shotTime = performance.now();
        hasScoredThisShot = false;
        trajectoryMat.opacity = 0;

        ballBody.position.set(ballMesh.position.x, ballMesh.position.y, ballMesh.position.z);
        ballBody.velocity.set(vx, vy, vz);
        ballBody.angularVelocity.set(-14 - power * 0.04, 0, 0); // Natural backspin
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

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;

      // Step Cannon physics
      world.step(1 / 60, dt, 3);

      // Sync Basketball Mesh with Cannon Body
      if (ballBody && ballMesh) {
        if (shotInFlight) {
          ballMesh.position.copy(ballBody.position as unknown as THREE.Vector3);
          ballMesh.quaternion.copy(ballBody.quaternion as unknown as THREE.Quaternion);

          // Score Trigger Detection: ball passing downward through the rim ring
          const currentY = ballBody.position.y;
          const distXZ = Math.hypot(
            ballBody.position.x - rimCenterWorld.x,
            ballBody.position.z - rimCenterWorld.z
          );

          if (
            !hasScoredThisShot &&
            prevBallY >= rimCenterWorld.y &&
            currentY < rimCenterWorld.y &&
            distXZ < rimRadius * 0.82 &&
            ballBody.velocity.y < -0.3
          ) {
            hasScoredThisShot = true;
            netWobble = 1.0;
            handleScoreRef.current();
          }

          prevBallY = currentY;

          // Auto-reset after shot resolves (either after 2.8s or fallen below floor)
          if (now - shotTime > 2800 || currentY < -3.0) {
            resetBall();
          }
        } else if (!dragging) {
          ballMesh.position.copy(ballHome);
          ballMesh.rotation.y += 0.005; // Gentle idle spin
        }
      }

      // Net ripple wobble animation upon scoring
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

    // Responsive Resize Handler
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
      className="relative w-full h-full min-h-screen bg-transparent select-none overflow-hidden touch-none"
    >
      {/* ============================================================== */}
      {/* MINIMALIST FLOATING TYPOGRAPHY OVER TRANSPARENT 3D CANVAS       */}
      {/* (All top-of-basket text removed per user specification)        */}
      {/* ============================================================== */}

      {/* Left Floating Revealed Tech Stack Items */}
      <div className="absolute top-20 sm:top-24 left-6 sm:left-12 z-20 pointer-events-none max-w-[260px]">
        <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-2.5">
          {currentCategory.name} SKILLS
        </div>
        <div className="space-y-1.5">
          <AnimatePresence mode="popLayout">
            {revealedSkills.map((skill, index) => (
              <motion.div
                key={skill}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.22, delay: index * 0.04 }}
                className="font-mono text-xs sm:text-sm text-zinc-200 tracking-wide flex items-center gap-2 drop-shadow-sm"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span>{skill}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Minimal Status on the Right: Score, Streak, & Active Category */}
      <div className="absolute top-20 sm:top-24 right-6 sm:right-12 z-20 pointer-events-auto flex flex-col items-end text-right">
        <div className="font-mono text-xs text-zinc-300 flex items-center gap-2.5 sm:gap-3 flex-wrap justify-end">
          <span>
            SCORED: <strong className="text-white font-bold">{scoreCount}</strong>
          </span>
          <span className="text-zinc-600">•</span>
          <span>
            STREAK: <strong className="text-amber-400 font-bold">{streakCount}</strong>
          </span>
          <span className="text-zinc-600">•</span>
          <span className="text-zinc-400 uppercase tracking-wider">
            CATEGORY: <strong className="text-white font-bold">{currentCategory.name}</strong>
          </span>
        </div>

        {/* Minimal Category Selector directly beneath status */}
        <div className="flex items-center gap-2 sm:gap-3.5 font-mono text-[10px] sm:text-[11px] tracking-wider mt-2.5 text-zinc-500">
          {CATEGORIES.map((cat, idx) => (
            <button
              key={cat.id}
              onClick={() => {
                setCurrentCategoryIndex(idx);
                setRevealedSkills(cat.skills);
              }}
              className={`transition-colors cursor-pointer ${
                currentCategoryIndex === idx
                  ? 'text-white font-bold underline underline-offset-4 decoration-amber-400'
                  : 'hover:text-zinc-300'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {lastScoredCategory && (
          <motion.div
            key={lastScoredCategory + scoreCount}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-[11px] font-mono text-emerald-400 mt-2 uppercase tracking-wider"
          >
            SWISH! {lastScoredCategory} UNLOCKED
          </motion.div>
        )}
      </div>

      {/* Bottom Floating Minimalist Instructions */}
      <div className="absolute bottom-6 sm:bottom-8 inset-x-0 z-20 flex flex-col items-center pointer-events-none text-center px-4">
        <div className="font-mono text-[11px] sm:text-xs text-zinc-400 tracking-wider">
          {isAiming ? 'Release to shoot' : 'Drag ball down to aim • Release to shoot'}
        </div>
      </div>
    </div>
  );
};

export default TechStackPanel;
