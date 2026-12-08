import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { TV_CONFIG } from '@/data/channels';

export type RemoteButtonAction = 'left' | 'right' | 'back' | 'guide' | 'select';

interface RemoteButtonZone {
  action: RemoteButtonAction;
  label: string;
  zoneMesh: THREE.Mesh;
  highlightMat: THREE.MeshBasicMaterial;
  baseY: number;
  pressAmount: number;
}

export interface TvRemoteHandle {
  outerGroup: THREE.Group;
  hitMeshes: THREE.Object3D[];
  getActionForObject: (obj: THREE.Object3D | null) => {
    action: RemoteButtonAction;
    label: string;
  } | null;
  setHoveredAction: (action: RemoteButtonAction | null) => void;
  triggerPress: (action: RemoteButtonAction) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

/**
 * Instantiates `public/tv/remote/remote.glb` (`Kumanda_Material_0`) on the desk
 * and attaches clickable/hoverable button zones matching projects.json button IDs.
 */
export function buildTvRemoteProp(
  gltf: GLTF,
  tableTopY: number,
  enhanceTextureQuality: (mat: THREE.Material) => void
): TvRemoteHandle {
  const outerGroup = new THREE.Group();
  outerGroup.name = 'tv_remote_root';

  const bodyPivot = new THREE.Group();
  const model = gltf.scene;

  const targetWidth = 0.056;
  const rawBox = new THREE.Box3().setFromObject(model);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const scaleFactor = targetWidth / Math.max(rawSize.x, 0.001);
  model.scale.setScalar(scaleFactor);
  model.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = new THREE.Vector3();
  const scaledSize = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  scaledBox.getSize(scaledSize);

  model.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

  const bodyMaterials: THREE.MeshStandardMaterial[] = [];

  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.remoteAction = 'select';
      m.userData.remoteLabel = 'TV Remote · Select / Next';
      if (m.material) {
        const list = Array.isArray(m.material) ? m.material : [m.material];
        list.forEach((mat) => {
          enhanceTextureQuality(mat);
          const std = mat as THREE.MeshStandardMaterial;
          if (std.isMeshStandardMaterial) {
            std.envMapIntensity = 1.05;
            std.userData.origEmissive = std.emissive ? std.emissive.clone() : new THREE.Color(0x000000);
            std.userData.origEmissiveIntensity = std.emissiveIntensity ?? 0;
            bodyMaterials.push(std);
          }
        });
      }
    }
  });

  bodyPivot.add(model);
  outerGroup.add(bodyPivot);

  // Sit squarely on top of the walnut deck with positive clearance so zero geometry dips into the table
  outerGroup.position.set(-0.66, tableTopY + 0.012, 0.23);
  outerGroup.rotation.y = -0.16;

  // Build invisible clickable button zones aligned onto D-pad Left/Right, OK, Back, & Guide
  const W = scaledSize.x;
  const L = scaledSize.z;
  const topY = scaledSize.y * 0.93;

  const zoneSpecs: Array<{
    action: RemoteButtonAction;
    name: string;
    label: string;
    x: number;
    z: number;
    bw: number;
    bh: number;
  }> = [
    {
      action: 'left',
      name: TV_CONFIG.remote.buttons.left,
      label: 'Remote: Prev Channel',
      x: -W * 0.28,
      z: L * 0.015,
      bw: W * 0.34,
      bh: L * 0.11,
    },
    {
      action: 'right',
      name: TV_CONFIG.remote.buttons.right,
      label: 'Remote: Next Channel',
      x: W * 0.28,
      z: L * 0.015,
      bw: W * 0.34,
      bh: L * 0.11,
    },
    {
      action: 'select',
      name: TV_CONFIG.remote.buttons.select,
      label: 'Remote: Select / View',
      x: 0,
      z: L * 0.015,
      bw: W * 0.28,
      bh: L * 0.1,
    },
    {
      action: 'back',
      name: TV_CONFIG.remote.buttons.back,
      label: 'Remote: Back',
      x: -W * 0.26,
      z: L * 0.145,
      bw: W * 0.36,
      bh: L * 0.09,
    },
    {
      action: 'guide',
      name: TV_CONFIG.remote.buttons.guide,
      label: 'Remote: Guide',
      x: W * 0.26,
      z: L * 0.145,
      bw: W * 0.36,
      bh: L * 0.09,
    },
  ];

  const zones: RemoteButtonZone[] = [];
  const hitMeshes: THREE.Object3D[] = [model];
  const geos: THREE.BufferGeometry[] = [];

  for (const zs of zoneSpecs) {
    const geo = new THREE.BoxGeometry(zs.bw, 0.008, zs.bh);
    geos.push(geo);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const zoneMesh = new THREE.Mesh(geo, mat);
    zoneMesh.name = zs.name;
    zoneMesh.position.set(zs.x, topY, zs.z);
    zoneMesh.userData.remoteAction = zs.action;
    zoneMesh.userData.remoteLabel = zs.label;
    bodyPivot.add(zoneMesh);
    hitMeshes.push(zoneMesh);

    zones.push({
      action: zs.action,
      label: zs.label,
      zoneMesh,
      highlightMat: mat,
      baseY: topY,
      pressAmount: 0,
    });
  }

  let hoveredAction: RemoteButtonAction | null = null;
  let bodyPress = 0;

  return {
    outerGroup,
    hitMeshes,
    getActionForObject: (obj) => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur.userData?.remoteAction) {
          return {
            action: cur.userData.remoteAction as RemoteButtonAction,
            label: cur.userData.remoteLabel as string,
          };
        }
        cur = cur.parent;
      }
      return null;
    },
    setHoveredAction: (action) => {
      hoveredAction = action;
    },
    triggerPress: (action) => {
      bodyPress = 1;
      for (const z of zones) {
        if (z.action === action) {
          z.pressAmount = 1;
        }
      }
    },
    update: (dt) => {
      bodyPress = Math.max(0, bodyPress - dt * 6.5);
      // Slight upward lift on hover/tap while never dipping below tableTopY + 0.012
      const hoverLift = hoveredAction ? 0.003 : 0;
      bodyPivot.position.y = hoverLift + Math.sin(bodyPress * Math.PI) * 0.0025;
      bodyPivot.rotation.x = 0;

      const glowAmt = hoveredAction ? 0.35 : 0;
      for (const std of bodyMaterials) {
        if (std.userData.origEmissive) {
          if (glowAmt > 0.01) {
            std.emissive.lerpColors(
              std.userData.origEmissive as THREE.Color,
              new THREE.Color('#283344'),
              glowAmt
            );
            std.emissiveIntensity = (std.userData.origEmissiveIntensity ?? 0) + 0.25;
          } else {
            std.emissive.copy(std.userData.origEmissive as THREE.Color);
            std.emissiveIntensity = std.userData.origEmissiveIntensity ?? 0;
          }
        }
      }

      for (const z of zones) {
        z.pressAmount = Math.max(0, z.pressAmount - dt * 5.8);
        const isHovered = hoveredAction === z.action;
        const targetOp = z.pressAmount > 0.05 ? 0.36 : isHovered ? 0.2 : 0;
        z.highlightMat.opacity += (targetOp - z.highlightMat.opacity) * Math.min(1, dt * 16);
        z.zoneMesh.position.y = z.baseY - z.pressAmount * 0.0025;
      }
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      zones.forEach((z) => z.highlightMat.dispose());
    },
  };
}
