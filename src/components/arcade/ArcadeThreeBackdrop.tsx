'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ArcadeThreeBackdropProps {
  reducedMotion?: boolean;
}

/**
 * Full-bleed 90s retro wireframe synth/arcade 3D scene behind the console overlay.
 */
export const ArcadeThreeBackdrop: React.FC<ArcadeThreeBackdropProps> = ({ reducedMotion = false }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090a15');
    scene.fog = new THREE.Fog('#090a15', 7, 30);

    const camera = new THREE.PerspectiveCamera(58, w / Math.max(h, 1), 0.1, 60);
    camera.position.set(0, 2.2, 6.4);
    camera.lookAt(0, 0.8, -8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.className = 'block w-full h-full';
    host.appendChild(renderer.domElement);

    // Dual infinite-looping perspective arcade grids (floor + ceiling horizon)
    const makeGridPair = (y: number, colPrimary: number, colSecondary: number) => {
      const grp = new THREE.Group();
      const g1 = new THREE.GridHelper(48, 32, colPrimary, colSecondary);
      g1.position.set(0, y, -12);
      const g2 = new THREE.GridHelper(48, 32, colPrimary, colSecondary);
      g2.position.set(0, y, -60);
      grp.add(g1, g2);
      scene.add(grp);
      return { g1, g2 };
    };

    const floorGrid = makeGridPair(-0.85, 0x41a6f6, 0x222952);
    const ceilGrid = makeGridPair(6.2, 0xb13e53, 0x221b46);

    // Crisp retro pixel starfield behind skyline
    const starCount = 220;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 34;
      starPositions[i * 3 + 1] = Math.random() * 8 - 0.4;
      starPositions[i * 3 + 2] = -6 - Math.random() * 22;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0x94b0c2, size: 0.08, sizeAttenuation: true });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Stepped 16-bit retro wireframe horizon towers on left & right flanks
    const towerMat = new THREE.MeshBasicMaterial({ color: 0x3b4884, wireframe: true });
    const towerSpecs: Array<[number, number, number, number]> = [
      [-8.5, -14, 1.8, 3.6],
      [-6.2, -16, 1.5, 4.8],
      [-10.8, -18, 2.2, 5.2],
      [8.5, -14, 1.8, 3.8],
      [6.4, -17, 1.6, 5.0],
      [11.0, -19, 2.4, 5.4],
    ];
    const towerGeos: THREE.BufferGeometry[] = [];
    for (const [tx, tz, tw, th] of towerSpecs) {
      const geo = new THREE.BoxGeometry(tw, th, tw);
      towerGeos.push(geo);
      const m = new THREE.Mesh(geo, towerMat);
      m.position.set(tx, -0.85 + th / 2, tz);
      scene.add(m);
    }

    // Floating 90s wireframe arcade tokens / polyhedra gently orbiting flanks
    const tokenDefs: Array<{
      geo: THREE.BufferGeometry;
      color: number;
      pos: [number, number, number];
      speed: [number, number];
      phase: number;
    }> = [
      { geo: new THREE.OctahedronGeometry(0.68, 0), color: 0xffcd75, pos: [-6.4, 2.6, -5.2], speed: [0.45, 0.7], phase: 0 },
      { geo: new THREE.IcosahedronGeometry(0.62, 0), color: 0x73eff7, pos: [6.4, 2.7, -5.5], speed: [0.38, -0.65], phase: 1.4 },
      { geo: new THREE.TorusGeometry(0.55, 0.16, 8, 18), color: 0x38b764, pos: [-7.0, 0.7, -7.8], speed: [-0.3, 0.55], phase: 2.3 },
      { geo: new THREE.OctahedronGeometry(0.54, 0), color: 0xb13e53, pos: [7.0, 0.9, -7.4], speed: [0.5, 0.42], phase: 3.1 },
    ];
    const tokens = tokenDefs.map((t) => {
      const mat = new THREE.MeshBasicMaterial({ color: t.color, wireframe: true });
      const mesh = new THREE.Mesh(t.geo, mat);
      mesh.position.set(...t.pos);
      scene.add(mesh);
      return { ...t, mesh, mat, baseY: t.pos[1] };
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
      camera.aspect = nw / Math.max(nh, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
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
        const step = dt * 3.2;
        for (const pair of [floorGrid, ceilGrid]) {
          pair.g1.position.z += step;
          pair.g2.position.z += step;
          if (pair.g1.position.z >= 36) pair.g1.position.z = pair.g2.position.z - 48;
          if (pair.g2.position.z >= 36) pair.g2.position.z = pair.g1.position.z - 48;
        }

        for (const tok of tokens) {
          tok.mesh.rotation.x += dt * tok.speed[0];
          tok.mesh.rotation.y += dt * tok.speed[1];
          tok.mesh.position.y = tok.baseY + Math.sin(elapsed * 1.1 + tok.phase) * 0.24;
        }

        camera.position.x += (pointerX * 0.55 - camera.position.x) * 0.05;
        camera.position.y += (2.2 - pointerY * 0.28 - camera.position.y) * 0.05;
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
      starGeo.dispose();
      starMat.dispose();
      towerMat.dispose();
      towerGeos.forEach((g) => g.dispose());
      tokens.forEach((t) => {
        t.geo.dispose();
        t.mat.dispose();
      });
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [reducedMotion]);

  return <div ref={hostRef} aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none" />;
};
