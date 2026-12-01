'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { VendingCabinet } from './VendingCabinet';
import { VendingProduct } from './VendingProduct';
import { VendingCoin } from './VendingCoin';
import { VENDING_ITEMS, VendingItem, getSlotCodeForIndex } from './vendingConfig';
import { vendingAudio } from './vendingAudio';

interface VendingSceneProps {
  onSelectItem: (item: VendingItem) => void;
  selectedDeliveredItem: VendingItem | null;
  onClearDeliveredItem: () => void;
  isReducedMotion?: boolean;
}

export const VendingScene: React.FC<VendingSceneProps> = ({
  onSelectItem,
  selectedDeliveredItem,
  onClearDeliveredItem,
  isReducedMotion = false,
}) => {
  const [coinInserted, setCoinInserted] = useState(false);
  const [statusMessage, setStatusMessage] = useState('INSERT COIN');
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const [dispensingSlot, setDispensingSlot] = useState<string | null>(null);
  const [itemInTray, setItemInTray] = useState<VendingItem | null>(null);
  const [keypadInput, setKeypadInput] = useState('');

  const coinSlotPos: [number, number, number] = useMemo(() => [1.45, 1.25, 0.94], []);

  // Compute shelf positions
  const itemPositions = useMemo(() => {
    return VENDING_ITEMS.map((_, index) => {
      const row = Math.floor(index / 3);
      const col = index % 3;
      const y = 1.25 - row * 1.25;
      const x = -1.75 + col * 0.9;
      const z = 0.45;
      return [x, y, z] as [number, number, number];
    });
  }, []);

  // Idle status message flipper
  useEffect(() => {
    if (coinInserted || dispensingSlot || itemInTray) return;
    const interval = setInterval(() => {
      setStatusMessage((prev) =>
        prev === 'INSERT COIN' ? 'RESP: <24H' : 'INSERT COIN'
      );
    }, 3200);
    return () => clearInterval(interval);
  }, [coinInserted, dispensingSlot, itemInTray]);

  // Insert Coin Handler
  const handleInsertCoin = useCallback(() => {
    if (coinInserted) return;
    vendingAudio.playCoinInsert();
    setCoinInserted(true);
    setStatusMessage('SELECT (A1-C3)');
  }, [coinInserted]);

  // Dispense Slot Item Logic
  const triggerDispense = useCallback(
    (item: VendingItem, slotCode: string) => {
      if (dispensingSlot) return;

      // Auto-insert coin if not yet inserted for instant delightful UX
      if (!coinInserted) {
        vendingAudio.playCoinInsert();
        setCoinInserted(true);
      }

      setDispensingSlot(slotCode);
      setStatusMessage(`VENDING ${slotCode}...`);
      vendingAudio.playSpiralMotor();

      if (isReducedMotion) {
        // Fast path for reduced motion preference
        setItemInTray(item);
        setDispensingSlot(null);
        setStatusMessage('DELIVERED!');
        vendingAudio.playDropThud();
        return;
      }

      // Timing drop sequence: spiral push (650ms) -> drop thud (1100ms)
      const dropTimer = setTimeout(() => {
        vendingAudio.playDropThud();
        setItemInTray(item);
        setStatusMessage('DELIVERED! TAKE ITEM');
        setDispensingSlot(null);
      }, 1150);

      return () => clearTimeout(dropTimer);
    },
    [coinInserted, dispensingSlot, isReducedMotion]
  );

  // Keypad code handler
  const handleKeypadPress = useCallback(
    (key: string) => {
      if (dispensingSlot) return;

      if (key === 'CLR') {
        setKeypadInput('');
        setStatusMessage(coinInserted ? 'SELECT (A1-C3)' : 'INSERT COIN');
        return;
      }

      if (key === 'ENT') {
        if (!keypadInput) return;
        const matched = VENDING_ITEMS.find(
          (it, idx) => getSlotCodeForIndex(idx, it.slotCode) === keypadInput.toUpperCase()
        );
        if (matched) {
          triggerDispense(matched, keypadInput.toUpperCase());
          setKeypadInput('');
        } else {
          setStatusMessage('INVALID CODE');
          setTimeout(() => {
            setStatusMessage(coinInserted ? 'SELECT (A1-C3)' : 'INSERT COIN');
            setKeypadInput('');
          }, 1200);
        }
        return;
      }

      const nextInput = (keypadInput + key).slice(0, 2).toUpperCase();
      setKeypadInput(nextInput);
      setStatusMessage(`CODE: ${nextInput}`);

      // Auto-submit if 2 characters match a slot code
      if (nextInput.length === 2) {
        const matched = VENDING_ITEMS.find(
          (it, idx) => getSlotCodeForIndex(idx, it.slotCode) === nextInput
        );
        if (matched) {
          setTimeout(() => {
            triggerDispense(matched, nextInput);
            setKeypadInput('');
          }, 300);
        } else {
          setTimeout(() => {
            setStatusMessage('INVALID CODE');
            setTimeout(() => {
              setStatusMessage(coinInserted ? 'SELECT (A1-C3)' : 'INSERT COIN');
              setKeypadInput('');
            }, 1000);
          }, 300);
        }
      }
    },
    [coinInserted, dispensingSlot, keypadInput, triggerDispense]
  );

  // Keyboard shortcut listener (visitor can type 'A1', 'B2', etc. or Space to insert coin)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input form
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const key = e.key.toUpperCase();
      if (key === ' ' && !coinInserted) {
        e.preventDefault();
        handleInsertCoin();
      } else if (['A', 'B', 'C', '1', '2', '3'].includes(key)) {
        handleKeypadPress(key);
      } else if (key === 'BACKSPACE' || key === 'ESCAPE') {
        handleKeypadPress('CLR');
      } else if (key === 'ENTER') {
        handleKeypadPress('ENT');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [coinInserted, handleInsertCoin, handleKeypadPress]);

  // Open Pickup Tray / Deliver Card
  const handleOpenTray = useCallback(() => {
    if (!itemInTray) return;
    vendingAudio.playCardChime();
    onSelectItem(itemInTray);
    // Reset machine state for next turn
    setItemInTray(null);
    setCoinInserted(false);
    setStatusMessage('INSERT COIN');
  }, [itemInTray, onSelectItem]);

  return (
    <div className="relative w-full h-full min-h-[500px] flex items-center justify-center select-none overflow-hidden">
      <Canvas
        camera={{ position: [0, 0.05, 5.1], fov: 40 }}
        gl={{ antialias: true, alpha: true }}
        className="w-full h-full"
      >
        {/* Environmental Lighting & Purple Stage Glow */}
        <ambientLight intensity={1.1} />
        <directionalLight position={[6, 9, 6]} intensity={1.6} castShadow />
        <directionalLight position={[-6, 4, 3]} intensity={0.9} color="#D8B4FE" />
        <pointLight position={[0, 0, -0.8]} intensity={3.2} distance={6} color="#A855F7" />
        <pointLight position={[0, -2.5, 3]} intensity={1.2} color="#E879F9" />

        {/* 3D Vending Cabinet Shell & Controls */}
        <VendingCabinet
          statusMessage={statusMessage}
          coinInserted={coinInserted}
          itemInTray={Boolean(itemInTray)}
          onOpenTray={handleOpenTray}
          onKeypadPress={handleKeypadPress}
          onCoinSlotClick={handleInsertCoin}
          coinSlotPosition={coinSlotPos}
        />

        {/* 3D Golden Coin (Click or Drag into slot) */}
        <VendingCoin
          coinInserted={coinInserted}
          onInsert={handleInsertCoin}
          coinSlotPosition={coinSlotPos}
        />

        {/* 3D Product Slots */}
        {VENDING_ITEMS.map((item, index) => {
          const slotCode = getSlotCodeForIndex(index, item.slotCode);
          const position = itemPositions[index] || [0, 0, 0];
          const isDispensing = dispensingSlot === slotCode;
          const isCurrentInTray = itemInTray?.id === item.id;

          return (
            <VendingProduct
              key={item.id}
              item={item}
              slotCode={slotCode}
              shelfPosition={position}
              isDispensing={isDispensing}
              isInTray={isCurrentInTray}
              isHovered={hoveredSlot === slotCode}
              onHover={(hov) => setHoveredSlot(hov ? slotCode : null)}
              onClick={() => triggerDispense(item, slotCode)}
            />
          );
        })}
      </Canvas>
    </div>
  );
};
