'use client';

import React, { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

interface VendingCoinProps {
  coinInserted: boolean;
  onInsert: () => void;
  coinSlotPosition: [number, number, number];
}

export const VendingCoin: React.FC<VendingCoinProps> = ({
  coinInserted,
  onInsert,
  coinSlotPosition,
}) => {
  const coinRef = useRef<THREE.Group>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isAnimatingInsert, setIsAnimatingInsert] = useState(false);
  const animProgress = useRef(0);

  // Initial resting position (floating beside the machine)
  const homePos = useRef(new THREE.Vector3(1.95, 0.2, 1.15));

  useFrame((_, delta) => {
    if (!coinRef.current) return;

    if (isAnimatingInsert) {
      animProgress.current += delta * 2.8;
      const t = Math.min(animProgress.current, 1);

      // Smooth cubic curve toward coin slot
      const targetPos = new THREE.Vector3(...coinSlotPosition);
      coinRef.current.position.lerpVectors(homePos.current, targetPos, t);

      // Rotate to orient edge-first into the slot
      coinRef.current.rotation.y = THREE.MathUtils.lerp(
        coinRef.current.rotation.y,
        Math.PI / 2,
        t
      );
      coinRef.current.rotation.x = THREE.MathUtils.lerp(
        coinRef.current.rotation.x,
        0,
        t
      );

      // Shrink scale as it goes inside
      const scale = 1 - t * 0.7;
      coinRef.current.scale.set(scale, scale, scale);

      if (t >= 1) {
        setIsAnimatingInsert(false);
        onInsert();
      }
    } else if (!coinInserted) {
      // Gentle floating animation
      const time = Date.now() * 0.003;
      coinRef.current.position.set(
        homePos.current.x,
        homePos.current.y + Math.sin(time) * 0.06,
        homePos.current.z + Math.cos(time * 0.8) * 0.03
      );
      coinRef.current.rotation.y += delta * 1.5;
      coinRef.current.rotation.x = Math.sin(time * 0.5) * 0.15;
    }
  });

  const handleClick = () => {
    if (coinInserted || isAnimatingInsert) return;
    setIsAnimatingInsert(true);
    animProgress.current = 0;
  };

  if (coinInserted && !isAnimatingInsert) {
    return null;
  }

  return (
    <group
      ref={coinRef}
      position={[homePos.current.x, homePos.current.y, homePos.current.z]}
      onClick={(e) => {
        e.stopPropagation();
        handleClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setIsHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setIsHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Coin Glow Light */}
      <pointLight
        color="#F59E0B"
        intensity={isHovered ? 2.5 : 1.2}
        distance={1.5}
      />

      {/* Main Golden Coin Body */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.045, 36]} />
        <meshStandardMaterial
          color="#F59E0B"
          metalness={0.96}
          roughness={0.15}
          emissive="#D97706"
          emissiveIntensity={isHovered ? 0.45 : 0.15}
        />
      </mesh>

      {/* Outer Coin Rim */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.29, 0.024, 16, 36]} />
        <meshStandardMaterial
          color="#FDE68A"
          metalness={0.98}
          roughness={0.12}
        />
      </mesh>

      {/* Inner Raised Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.22, 0.015, 16, 36]} />
        <meshStandardMaterial
          color="#FCD34D"
          metalness={0.95}
          roughness={0.2}
        />
      </mesh>

      {/* Central Star / Crest */}
      <Html
        transform
        position={[0, 0, 0.03]}
        distanceFactor={3.2}
        className="pointer-events-none select-none"
      >
        <div className="flex flex-col items-center justify-center font-mono font-bold text-[#78350F] text-[13px] leading-none drop-shadow">
          ★
        </div>
      </Html>

      {/* "INSERT COIN" Floating Hint Pill */}
      {!isAnimatingInsert && (
        <Html
          position={[0, 0.45, 0]}
          center
          distanceFactor={5.5}
          className="pointer-events-none select-none"
        >
          <div
            className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-bold tracking-wider text-black bg-[#F59E0B] shadow-[0_0_12px_rgba(245,158,11,0.8)] border border-amber-300 whitespace-nowrap transition-transform duration-200 ${
              isHovered ? 'scale-110' : 'animate-bounce'
            }`}
          >
            INSERT COIN
          </div>
        </Html>
      )}
    </group>
  );
};
