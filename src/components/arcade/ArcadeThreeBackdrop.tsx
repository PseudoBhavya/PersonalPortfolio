'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ArcadeThreeBackdropProps {
  reducedMotion?: boolean;
}

/**
 * Full-bleed low-res pixelated 3D retro arcade scene with floating 3D game hardware
 * & power-up artifacts behind the console cover page.
 */
export const ArcadeThreeBackdrop: React.FC<ArcadeThreeBackdropProps> = ({
  reducedMotion = false,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const PIXEL_DIVISOR = 4;
    const viewW = host.clientWidth || window.innerWidth;
    const viewH = host.clientHeight || window.innerHeight;
    const lowW = Math.max(200, Math.floor(viewW / PIXEL_DIVISOR));
    const lowH = Math.max(130, Math.floor(viewH / PIXEL_DIVISOR));

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070914');
    scene.fog = new THREE.Fog('#070914', 8.5, 29);

    const camera = new THREE.PerspectiveCamera(56, viewW / Math.max(viewH, 1), 0.1, 60);
    camera.position.set(0, 2.0, 6.8);
    camera.lookAt(0, 0.85, -8);

    // Antialias disabled + fixed 1px pixel ratio + CSS imageRendering: pixelated
    // yields authentic chunky PS1/DS/GBA pixelated 3D edges across every object.
    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(lowW, lowH, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.imageRendering = 'pixelated';
    host.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };
    const flatMat = (hex: number, emissive = 0x000000, emissiveIntensity = 0) =>
      trackMat(
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.62,
          metalness: 0.15,
          flatShading: true,
          emissive,
          emissiveIntensity,
        })
      );

    // Retro 3-point arcade lighting
    const ambient = new THREE.AmbientLight('#a8beea', 1.1);
    const keyLight = new THREE.DirectionalLight('#ffdf9e', 1.9);
    keyLight.position.set(5, 8, 6);
    const rimCyan = new THREE.DirectionalLight('#55e6ff', 1.35);
    rimCyan.position.set(-7, 3, -3);
    const rimMagenta = new THREE.DirectionalLight('#ff4d7d', 1.05);
    rimMagenta.position.set(7, -1, -4);
    scene.add(ambient, keyLight, rimCyan, rimMagenta);

    // Infinite-scroll perspective floor + ceiling cyber grid
    const makeGridPair = (y: number, colPrimary: number, colSecondary: number) => {
      const grp = new THREE.Group();
      const g1 = new THREE.GridHelper(48, 28, colPrimary, colSecondary);
      g1.position.set(0, y, -12);
      const g2 = new THREE.GridHelper(48, 28, colPrimary, colSecondary);
      g2.position.set(0, y, -60);
      grp.add(g1, g2);
      scene.add(grp);
      return { g1, g2 };
    };

    const floorGrid = makeGridPair(-1.05, 0x3b82f6, 0x1b2144);
    const ceilGrid = makeGridPair(6.4, 0xb13e53, 0x1c1738);

    // Retro square pixel starfield
    const starCount = 210;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 36;
      starPositions[i * 3 + 1] = Math.random() * 8.5 - 0.3;
      starPositions[i * 3 + 2] = -7 - Math.random() * 21;
    }
    const starGeo = trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = trackMat(
      new THREE.PointsMaterial({ color: 0xaec7e8, size: 0.14, sizeAttenuation: true })
    );
    scene.add(new THREE.Points(starGeo, starMat));

    // Distant blocky horizon monoliths on left & right flanks
    const monolithMat = flatMat(0x1f274d, 0x101734, 0.45);
    const monolithWire = trackMat(new THREE.MeshBasicMaterial({ color: 0x385094, wireframe: true }));
    const towerSpecs: Array<[number, number, number, number]> = [
      [-9.0, -14, 1.9, 3.8],
      [-6.5, -17, 1.6, 5.2],
      [-11.2, -19, 2.3, 5.6],
      [9.0, -14, 1.9, 4.0],
      [6.6, -17, 1.7, 5.1],
      [11.4, -19, 2.4, 5.7],
    ];
    for (const [tx, tz, tw, th] of towerSpecs) {
      const geo = trackGeo(new THREE.BoxGeometry(tw, th, tw));
      const solid = new THREE.Mesh(geo, monolithMat);
      solid.position.set(tx, -1.05 + th / 2, tz);
      const wire = new THREE.Mesh(geo, monolithWire);
      wire.position.copy(solid.position);
      wire.scale.setScalar(1.015);
      scene.add(solid, wire);
    }

    // Builders for chunky pixelated 3D gaming objects
    const makeCartridge = (): THREE.Group => {
      const g = new THREE.Group();
      const bodyMat = flatMat(0x36447a);
      const darkMat = flatMat(0x161a2e);
      const stickerMat = flatMat(0xffbe55, 0xff9f43, 0.25);
      const pinMat = flatMat(0xffd166, 0xffd166, 0.2);

      const shell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.48, 0.24)), bodyMat);
      const notch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.24, 0.27)), bodyMat);
      notch.position.set(0, 0.72, 0);
      const label = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.78, 0.04)), stickerMat);
      label.position.set(0, 0.05, 0.13);
      const slotEdge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.14, 0.16)), pinMat);
      slotEdge.position.set(0, -0.78, 0);
      const grip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.28)), darkMat);
      grip.position.set(0.45, 0.58, 0);
      g.add(shell, notch, label, slotEdge, grip);
      return g;
    };

    const makeJoystick = (): THREE.Group => {
      const g = new THREE.Group();
      const deckMat = flatMat(0x232948);
      const shaftMat = flatMat(0xb8c5db);
      const ballMat = flatMat(0xe84855, 0xb13e53, 0.25);
      const btnCyan = flatMat(0x55e6ff, 0x38b7d4, 0.25);
      const btnGold = flatMat(0xffd166, 0xe8a948, 0.25);

      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.36, 1.05)), deckMat);
      const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 8)), shaftMat);
      shaft.position.set(-0.34, 0.45, 0);
      const top = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.24, 0)), ballMat);
      top.position.set(-0.34, 0.82, 0);
      const b1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.15, 0.1, 8)), btnCyan);
      b1.position.set(0.25, 0.22, 0.12);
      const b2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.15, 0.1, 8)), btnGold);
      b2.position.set(0.5, 0.22, -0.14);
      g.add(base, shaft, top, b1, b2);
      return g;
    };

    const makeGamepad = (): THREE.Group => {
      const g = new THREE.Group();
      const padMat = flatMat(0xcfd8ea);
      const dpadMat = flatMat(0x1f2438);
      const btnA = flatMat(0xe84855, 0xb13e53, 0.2);
      const btnB = flatMat(0x6366f1, 0x4f46e5, 0.2);

      const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.78, 0.22)), padMat);
      const dH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.13, 0.08)), dpadMat);
      dH.position.set(-0.46, 0, 0.13);
      const dV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.38, 0.08)), dpadMat);
      dV.position.set(-0.46, 0, 0.13);
      const aMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 8)), btnA);
      aMesh.rotation.x = Math.PI / 2;
      aMesh.position.set(0.42, 0.1, 0.13);
      const bMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 8)), btnB);
      bMesh.rotation.x = Math.PI / 2;
      bMesh.position.set(0.62, -0.06, 0.13);
      g.add(plate, dH, dV, aMesh, bMesh);
      return g;
    };

    const makeRetroCrt = (): THREE.Group => {
      const g = new THREE.Group();
      const caseMat = flatMat(0x2d3556);
      const screenMat = flatMat(0x55e6ff, 0x2299bb, 0.55);
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.95, 0.9)), caseMat);
      const crt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.64, 0.08)), screenMat);
      crt.position.set(0, 0.05, 0.45);
      g.add(box, crt);
      return g;
    };

    const makeToken = (hex: number): THREE.Group => {
      const g = new THREE.Group();
      const rimMat = flatMat(hex, hex, 0.22);
      const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 0.16, 10)), rimMat);
      disc.rotation.x = Math.PI / 2;
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.48, 0.22)), flatMat(0xfff1c1));
      g.add(disc, bar);
      return g;
    };

    const props: Array<{
      obj: THREE.Object3D;
      baseY: number;
      rotSpeed: [number, number, number];
      phase: number;
    }> = [
      { obj: makeCartridge(), baseY: 3.35, rotSpeed: [0.22, 0.48, 0.12], phase: 0.2 },
      { obj: makeJoystick(), baseY: 3.25, rotSpeed: [0.18, -0.45, 0.08], phase: 1.3 },
      { obj: makeGamepad(), baseY: 0.95, rotSpeed: [-0.24, 0.42, 0.14], phase: 2.1 },
      { obj: makeRetroCrt(), baseY: 1.05, rotSpeed: [0.16, 0.36, -0.1], phase: 3.4 },
      { obj: makeToken(0xffd166), baseY: 3.7, rotSpeed: [0.1, 0.85, 0.0], phase: 0.9 },
      { obj: makeToken(0x38b764), baseY: 3.55, rotSpeed: [0.14, -0.75, 0.1], phase: 2.8 },
    ];

    const propCoords: Array<[number, number]> = [
      [-6.5, -4.4],
      [6.5, -4.4],
      [-7.6, -5.8],
      [7.7, -5.8],
      [-3.5, -6.2],
      [3.6, -6.2],
    ];

    props.forEach((p, idx) => {
      const [px, pz] = propCoords[idx];
      p.obj.position.set(px, p.baseY, pz);
      p.obj.scale.setScalar(1.16);
      p.obj.rotation.set(0.25 * idx, 0.4 * idx, 0.15);
      scene.add(p.obj);
    });

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const nw = host.clientWidth || window.innerWidth;
      const nh = host.clientHeight || window.innerHeight;
      const nlW = Math.max(200, Math.floor(nw / PIXEL_DIVISOR));
      const nlH = Math.max(130, Math.floor(nh / PIXEL_DIVISOR));
      camera.aspect = nw / Math.max(nh, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(nlW, nlH, false);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const renderLoop = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;

      if (!reducedMotion) {
        elapsed += dt;
        const step = dt * 2.6;
        for (const pair of [floorGrid, ceilGrid]) {
          pair.g1.position.z += step;
          pair.g2.position.z += step;
          if (pair.g1.position.z >= 36) pair.g1.position.z = pair.g2.position.z - 48;
          if (pair.g2.position.z >= 36) pair.g2.position.z = pair.g1.position.z - 48;
        }

        for (const p of props) {
          p.obj.rotation.x += dt * p.rotSpeed[0];
          p.obj.rotation.y += dt * p.rotSpeed[1];
          p.obj.rotation.z += dt * p.rotSpeed[2];
          p.obj.position.y = p.baseY + Math.sin(elapsed * 1.15 + p.phase) * 0.22;
        }

        camera.position.x += (pointerX * 0.55 - camera.position.x) * 0.05;
        camera.position.y += (2.0 - pointerY * 0.26 - camera.position.y) * 0.05;
        camera.lookAt(0, 0.85, -8);
      }

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderLoop);
      }
    };

    renderer.render(scene, camera);
    if (!reducedMotion) {
      rafId = requestAnimationFrame(renderLoop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [reducedMotion]);

  return <div ref={hostRef} aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none" />;
};
