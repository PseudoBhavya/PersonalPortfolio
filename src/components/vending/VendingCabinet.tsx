'use client';

import React, { useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { vendingAudio } from './vendingAudio';

interface VendingCabinetProps {
  statusMessage: string;
  coinInserted: boolean;
  itemInTray: boolean;
  onOpenTray: () => void;
  onKeypadPress: (key: string) => void;
  onCoinSlotClick: () => void;
  coinSlotPosition: [number, number, number];
}

export const VendingCabinet: React.FC<VendingCabinetProps> = ({
  statusMessage,
  coinInserted,
  itemInTray,
  onOpenTray,
  onKeypadPress,
  onCoinSlotClick,
  coinSlotPosition,
}) => {
  const [trayHovered, setTrayHovered] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const handleKeyClick = (key: string) => {
    setActiveKey(key);
    vendingAudio.playKeypadBeep();
    onKeypadPress(key);
    setTimeout(() => setActiveKey(null), 150);
  };

  return (
    <group>
      {/* ============================================================== */}
      {/* 1. MAIN CABINET BODY (Deep Indigo/Violet Metallic Finish)       */}
      {/* ============================================================== */}
      {/* Main Outer Shell */}
      <mesh position={[-0.2, -0.2, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[4.8, 6.6, 2.2]} />
        <meshStandardMaterial
          color="#160D27"
          metalness={0.9}
          roughness={0.25}
        />
      </mesh>

      {/* Electric Neon Purple & Magenta Accent Trims (Left & Right Vertical Edges) */}
      <mesh position={[-2.58, -0.2, 0.88]}>
        <boxGeometry args={[0.04, 6.5, 0.04]} />
        <meshStandardMaterial
          color="#C084FC"
          emissive="#C084FC"
          emissiveIntensity={2.8}
        />
      </mesh>
      <mesh position={[2.18, -0.2, 0.88]}>
        <boxGeometry args={[0.04, 6.5, 0.04]} />
        <meshStandardMaterial
          color="#E879F9"
          emissive="#E879F9"
          emissiveIntensity={2.8}
        />
      </mesh>

      {/* Machine Header Crown */}
      <mesh position={[-0.2, 3.05, 0.85]}>
        <boxGeometry args={[4.76, 0.35, 0.15]} />
        <meshStandardMaterial
          color="#22143B"
          metalness={0.92}
          roughness={0.2}
        />
      </mesh>

      {/* Header Emblem / Title via Html with Radiant Purple Gradient */}
      <Html
        transform
        position={[-0.2, 3.05, 0.94]}
        distanceFactor={4.5}
        className="pointer-events-none select-none"
      >
        <div className="flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-purple-900/90 via-fuchsia-950/90 to-purple-900/90 border border-fuchsia-400/60 shadow-[0_0_20px_rgba(217,70,239,0.7)]">
          <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-ping" />
          <span className="font-mono text-[12px] font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-white to-fuchsia-200 uppercase drop-shadow">
            BHAVYA // 3D VENDING PROTOCOL
          </span>
        </div>
      </Html>

      {/* Inner Chamber Cavity (Back & Sidewalls with subtle purple sheen) */}
      <mesh position={[-0.85, 0.35, -0.1]}>
        <boxGeometry args={[3.2, 4.4, 1.8]} />
        <meshStandardMaterial
          color="#0D0719"
          metalness={0.7}
          roughness={0.5}
        />
      </mesh>

      {/* Internal Top Showcase Strip Light (Vibrant Purple & Warm Glow) */}
      <pointLight
        position={[-0.85, 2.3, 0.5]}
        color="#F0ABFC"
        intensity={3.2}
        distance={5.0}
      />
      <pointLight
        position={[-0.85, 0.5, 0.6]}
        color="#C084FC"
        intensity={1.8}
        distance={4.0}
      />

      {/* Wire Shelves with Electric Violet Front Rails */}
      {[1.25, 0.0, -1.25].map((y, idx) => (
        <group key={idx} position={[-0.85, y, 0.2]}>
          {/* Shelf Plate */}
          <mesh>
            <boxGeometry args={[3.0, 0.04, 1.3]} />
            <meshStandardMaterial
              color="#291845"
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>
          {/* Front Neon Purple Tag Rail */}
          <mesh position={[0, -0.04, 0.65]}>
            <boxGeometry args={[3.0, 0.05, 0.03]} />
            <meshStandardMaterial
              color="#C084FC"
              emissive="#C084FC"
              emissiveIntensity={1.4}
            />
          </mesh>
        </group>
      ))}

      {/* Glass Front Panel */}
      <mesh position={[-0.85, 0.35, 0.88]}>
        <boxGeometry args={[3.2, 4.8, 0.02]} />
        <meshPhysicalMaterial
          color="#E879F9"
          transparent
          opacity={0.14}
          roughness={0.06}
          transmission={0.9}
          thickness={0.05}
        />
      </mesh>

      {/* ============================================================== */}
      {/* 2. RIGHT CONTROL TOWER (KEYPAD, DISPLAY, COIN SLOT)            */}
      {/* ============================================================== */}
      <mesh position={[1.45, 0.35, 0.82]}>
        <boxGeometry args={[1.25, 4.8, 0.2]} />
        <meshStandardMaterial
          color="#1D1133"
          metalness={0.88}
          roughness={0.25}
        />
      </mesh>

      {/* LCD Dot-Matrix Status Screen Frame */}
      <mesh position={[1.45, 2.05, 0.93]}>
        <boxGeometry args={[1.05, 0.8, 0.03]} />
        <meshStandardMaterial color="#0A0514" roughness={0.3} />
      </mesh>

      {/* LCD Screen HTML Content */}
      <Html
        transform
        position={[1.45, 2.05, 0.96]}
        distanceFactor={3.6}
        className="pointer-events-none select-none"
      >
        <div className="w-[124px] h-[78px] p-2 rounded-xl bg-gradient-to-b from-[#160B29] to-[#0A0414] border border-purple-500/50 flex flex-col justify-between shadow-[0_0_15px_rgba(168,85,247,0.3)]">
          <div className="flex items-center justify-between text-[8px] font-mono text-purple-300">
            <span className="flex items-center gap-1 font-bold">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  coinInserted ? 'bg-fuchsia-400 animate-pulse' : 'bg-purple-400'
                }`}
              />
              {coinInserted ? 'INSERTED' : 'READY'}
            </span>
            <span className="text-fuchsia-400 font-extrabold">V3-AI</span>
          </div>
          <div className="text-center font-mono font-black text-[11px] leading-tight text-fuchsia-300 tracking-wider drop-shadow-[0_0_8px_rgba(232,121,249,0.8)]">
            {statusMessage}
          </div>
          <div className="text-[7.5px] font-mono text-purple-400 font-bold text-center tracking-tight">
            24H DISPATCH GUARANTEE
          </div>
        </div>
      </Html>

      {/* Coin Slot Bevel Ring & Slot Opening */}
      <group
        position={coinSlotPosition}
        onClick={(e) => {
          e.stopPropagation();
          onCoinSlotClick();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.04, 32]} />
          <meshStandardMaterial
            color="#3B1C61"
            metalness={0.92}
            roughness={0.15}
          />
        </mesh>
        {/* Slit opening */}
        <mesh position={[0, 0, 0.025]}>
          <boxGeometry args={[0.04, 0.22, 0.02]} />
          <meshBasicMaterial color="#000000" />
        </mesh>
        {/* Blinking indicator LED */}
        <mesh position={[0.16, 0.12, 0.025]}>
          <circleGeometry args={[0.025, 16]} />
          <meshBasicMaterial
            color={coinInserted ? '#E879F9' : '#C084FC'}
          />
        </mesh>
      </group>

      {/* Keypad Matrix (HTML Interactive Buttons with Purple Gloss) */}
      <Html
        transform
        position={[1.45, 0.35, 0.94]}
        distanceFactor={3.6}
        className="select-none"
      >
        <div className="w-[124px] p-2 rounded-xl bg-gradient-to-b from-[#180E2B] to-[#0D0619] border border-purple-500/40 shadow-xl flex flex-col gap-1.5">
          <div className="grid grid-cols-3 gap-1">
            {['A', 'B', 'C'].map((char) => (
              <button
                key={char}
                onClick={(e) => {
                  e.stopPropagation();
                  handleKeyClick(char);
                }}
                className={`py-1.5 rounded-lg font-mono text-[11px] font-black text-center transition-all cursor-pointer ${
                  activeKey === char
                    ? 'bg-fuchsia-500 text-white scale-95 shadow-[0_0_12px_rgba(217,70,239,0.9)]'
                    : 'bg-[#261545] hover:bg-purple-700 text-purple-200 border border-purple-400/40'
                }`}
                aria-label={`Key ${char}`}
              >
                {char}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1">
            {['1', '2', '3'].map((num) => (
              <button
                key={num}
                onClick={(e) => {
                  e.stopPropagation();
                  handleKeyClick(num);
                }}
                className={`py-1.5 rounded-lg font-mono text-[11px] font-black text-center transition-all cursor-pointer ${
                  activeKey === num
                    ? 'bg-fuchsia-500 text-white scale-95 shadow-[0_0_12px_rgba(217,70,239,0.9)]'
                    : 'bg-[#261545] hover:bg-purple-700 text-white border border-purple-400/40'
                }`}
                aria-label={`Key ${num}`}
              >
                {num}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1 pt-0.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleKeyClick('CLR');
              }}
              className="py-1 rounded-lg font-mono text-[9px] font-black bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-500/50 cursor-pointer text-center active:scale-95"
              aria-label="Clear Input"
            >
              CLR
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleKeyClick('ENT');
              }}
              className="py-1 rounded-lg font-mono text-[9px] font-black bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white border border-fuchsia-400/60 cursor-pointer text-center active:scale-95 shadow-[0_0_10px_rgba(217,70,239,0.5)]"
              aria-label="Enter Selection"
            >
              ENT
            </button>
          </div>
        </div>
      </Html>

      {/* ============================================================== */}
      {/* 3. BOTTOM PICKUP TRAY                                          */}
      {/* ============================================================== */}
      <group
        position={[-0.85, -2.55, 0.45]}
        onClick={(e) => {
          e.stopPropagation();
          if (itemInTray) {
            onOpenTray();
          }
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setTrayHovered(true);
          if (itemInTray) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setTrayHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Recessed Bin Frame */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[2.8, 0.95, 0.8]} />
          <meshStandardMaterial
            color="#0E071A"
            metalness={0.9}
            roughness={0.25}
          />
        </mesh>

        {/* Flap Door */}
        <mesh position={[0, 0.05, 0.38]} rotation={[-0.15, 0, 0]}>
          <boxGeometry args={[2.65, 0.75, 0.04]} />
          <meshStandardMaterial
            color="#1F1138"
            metalness={0.85}
            roughness={0.3}
          />
        </mesh>

        {/* Interior Tray Illumination */}
        <pointLight
          position={[0, 0.2, 0.2]}
          color={itemInTray ? '#F0ABFC' : '#A855F7'}
          intensity={itemInTray ? 4.5 : 1.2}
          distance={1.8}
        />

        {/* Pickup Door HTML Banner */}
        <Html
          transform
          position={[0, 0.05, 0.42]}
          distanceFactor={3.6}
          className="select-none"
        >
          <div
            onClick={(e) => {
              if (itemInTray) {
                e.stopPropagation();
                onOpenTray();
              }
            }}
            className={`w-[220px] py-2 px-3 rounded-xl flex items-center justify-center gap-2 font-mono text-[11px] font-black tracking-wider transition-all duration-300 ${
              itemInTray
                ? 'bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-600 text-white shadow-[0_0_30px_rgba(217,70,239,0.9)] animate-pulse cursor-pointer hover:scale-105 border-2 border-white'
                : 'bg-[#150B26] border border-purple-500/40 text-purple-400'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                itemInTray ? 'bg-white animate-ping' : 'bg-purple-600'
              }`}
            />
            <span>{itemInTray ? '★ CLICK TO COLLECT ITEM ★' : 'PUSH DOOR // TRAY'}</span>
          </div>
        </Html>
      </group>
    </group>
  );
};
