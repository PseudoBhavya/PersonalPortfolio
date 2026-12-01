'use client';

import React, { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { VendingItem } from './vendingConfig';

interface VendingProductProps {
  item: VendingItem;
  slotCode: string;
  shelfPosition: [number, number, number];
  isDispensing: boolean;
  isInTray: boolean;
  isHovered: boolean;
  onHover: (hovered: boolean) => void;
  onClick: () => void;
}

export const VendingProduct: React.FC<VendingProductProps> = ({
  item,
  slotCode,
  shelfPosition,
  isDispensing,
  isInTray,
  isHovered,
  onHover,
  onClick,
}) => {
  const meshRef = useRef<THREE.Group>(null);
  const spiralRef = useRef<THREE.Group>(null);

  // Animation state
  // Phase 0: Idle on shelf
  // Phase 1: Spiral rotating, item pushing forward
  // Phase 2: Dropping down with gravity & bouncing
  // Phase 3: Resting in tray
  const animState = useRef({
    zOffset: 0,
    yOffset: 0,
    velocityY: 0,
    rotationX: 0,
    rotationY: 0,
    spiralAngle: 0,
    bounces: 0,
    isFalling: false,
    hasLanded: false,
  });

  // Helical curve for realistic vending spiral using CatmullRomCurve3
  const spiralGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const turns = 4.5;
    const radius = 0.36;
    const length = 1.1;
    const totalPoints = 120;
    for (let i = 0; i <= totalPoints; i++) {
      const t = i / totalPoints;
      const angle = t * Math.PI * 2 * turns;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      const z = (t - 0.5) * length;
      points.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 80, 0.022, 8, false);
  }, []);

  useFrame((_, delta) => {
    if (!meshRef.current || !spiralRef.current) return;
    const clampedDelta = Math.min(delta, 0.05);

    if (isDispensing && !animState.current.hasLanded) {
      // 1. Rotate spiral
      animState.current.spiralAngle += clampedDelta * 9.0;
      spiralRef.current.rotation.z = animState.current.spiralAngle;

      // 2. Push item forward
      if (!animState.current.isFalling) {
        animState.current.zOffset += clampedDelta * 1.35;
        // Check if item reached the edge of shelf (zOffset > 0.72)
        if (animState.current.zOffset > 0.72) {
          animState.current.isFalling = true;
          animState.current.velocityY = 0.5;
        }
      } else {
        // 3. Falling physics with gravity and bounce
        const gravity = -17.5;
        animState.current.velocityY += gravity * clampedDelta;
        animState.current.yOffset += animState.current.velocityY * clampedDelta;

        // Tumble slightly
        animState.current.rotationX += clampedDelta * 4.0;
        animState.current.rotationY += clampedDelta * 2.0;

        // Tray floor relative to shelf
        // Tray is at y = -2.55; shelf is at shelfPosition[1]
        const targetFloorY = -2.55 - shelfPosition[1];

        if (animState.current.yOffset <= targetFloorY) {
          animState.current.yOffset = targetFloorY;
          if (animState.current.bounces < 2) {
            // Bounce
            animState.current.velocityY = -animState.current.velocityY * 0.38;
            animState.current.bounces += 1;
          } else {
            // Settle in tray
            animState.current.velocityY = 0;
            animState.current.hasLanded = true;
            animState.current.rotationX = 0;
          }
        }
      }
    } else if (!isDispensing && !isInTray) {
      // Reset if not dispensing
      animState.current.zOffset = 0;
      animState.current.yOffset = 0;
      animState.current.velocityY = 0;
      animState.current.rotationX = 0;
      animState.current.rotationY = 0;
      animState.current.spiralAngle = 0;
      animState.current.bounces = 0;
      animState.current.isFalling = false;
      animState.current.hasLanded = false;
      spiralRef.current.rotation.z = 0;
    }

    // Apply calculated offsets to item mesh
    meshRef.current.position.set(
      shelfPosition[0],
      shelfPosition[1] + animState.current.yOffset,
      shelfPosition[2] + animState.current.zOffset
    );

    meshRef.current.rotation.x = animState.current.rotationX;
    meshRef.current.rotation.y = animState.current.rotationY;

    // Subtle hover bob when idle
    if (isHovered && !isDispensing) {
      meshRef.current.position.y += Math.sin(Date.now() * 0.006) * 0.02;
    }
  });

  const IconComponent = item.icon;

  return (
    <group>
      {/* Vending Spiral Coil behind the item */}
      <group
        ref={spiralRef}
        position={[shelfPosition[0], shelfPosition[1], shelfPosition[2] - 0.28]}
      >
        <mesh geometry={spiralGeometry}>
          <meshStandardMaterial
            color="#D1D5DB"
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* The Physical Product (Cylinder Can / Tech Box) */}
      <group
        ref={meshRef}
        position={shelfPosition}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(true);
          if (!isDispensing) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        {/* Soft Hover Spotlight / Floor Glow */}
        <pointLight
          position={[0, 0, 0.4]}
          distance={1.2}
          intensity={isHovered ? 2.2 : 0.6}
          color={item.accentColor}
        />

        {/* Can / Box Body with Deep Purple Metallic Tone */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.31, 0.31, 0.72, 32]} />
          <meshStandardMaterial
            color="#22123B"
            metalness={0.88}
            roughness={0.2}
          />
        </mesh>

        {/* Colored Accent Ring Top */}
        <mesh position={[0, 0.31, 0]}>
          <cylinderGeometry args={[0.315, 0.315, 0.06, 32]} />
          <meshStandardMaterial
            color={item.accentColor}
            emissive={item.accentColor}
            emissiveIntensity={isHovered ? 0.8 : 0.3}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>

        {/* Colored Accent Ring Bottom */}
        <mesh position={[0, -0.31, 0]}>
          <cylinderGeometry args={[0.315, 0.315, 0.06, 32]} />
          <meshStandardMaterial
            color={item.accentColor}
            emissive={item.accentColor}
            emissiveIntensity={isHovered ? 0.8 : 0.3}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>

        {/* Chrome Rim Caps */}
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.29, 0.29, 0.03, 32]} />
          <meshStandardMaterial color="#E5E7EB" metalness={0.95} roughness={0.1} />
        </mesh>
        <mesh position={[0, -0.36, 0]}>
          <cylinderGeometry args={[0.29, 0.29, 0.03, 32]} />
          <meshStandardMaterial color="#E5E7EB" metalness={0.95} roughness={0.1} />
        </mesh>

        {/* HTML Transform Label & Icon on Product Front */}
        <Html
          transform
          position={[0, 0, 0.32]}
          distanceFactor={3.2}
          zIndexRange={[100, 0]}
          className="pointer-events-none select-none"
        >
          <div
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300 ${
              isHovered ? 'scale-110 drop-shadow-[0_0_12px_rgba(242,163,58,0.8)]' : ''
            }`}
            style={{
              width: '82px',
              height: '96px',
            }}
          >
            {/* Slot Code Tag (A1, B2, etc.) */}
            <span
              className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider mb-1"
              style={{
                backgroundColor: 'rgba(0, 0, 0, 0.85)',
                color: item.accentColor,
                border: `1px solid ${item.accentColor}55`,
              }}
            >
              {slotCode}
            </span>

            {/* Icon Component */}
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300"
              style={{
                backgroundColor: 'rgba(15, 17, 23, 0.95)',
                color: item.accentColor,
                border: `1.5px solid ${item.accentColor}${isHovered ? 'FF' : '77'}`,
                boxShadow: isHovered
                  ? `0 0 16px ${item.glowColor}`
                  : `0 0 8px ${item.glowColor}`,
              }}
            >
              <IconComponent size={19} />
            </div>

            {/* Item Name */}
            <span
              className="text-[9px] font-mono font-semibold text-center mt-1 truncate max-w-[76px]"
              style={{
                color: isHovered ? '#FFFFFF' : '#D1D5DB',
                textShadow: '0 1px 3px rgba(0,0,0,0.9)',
              }}
            >
              {item.name}
            </span>
          </div>
        </Html>
      </group>
    </group>
  );
};
