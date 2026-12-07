import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const FOOTBALL_MODEL_URL = '/models/football.glb';

export interface FootballHandle {
  group: THREE.Group;
  mesh: THREE.Object3D;
  basePos: THREE.Vector3;
  dispose: () => void;
}

let cachedFootballPromise: Promise<GLTF> | null = null;

function loadCachedFootballGltf(): Promise<GLTF> {
  if (!cachedFootballPromise) {
    const loader = new GLTFLoader();
    cachedFootballPromise = loader.loadAsync(FOOTBALL_MODEL_URL).catch((err) => {
      cachedFootballPromise = null;
      throw err;
    });
  }
  return cachedFootballPromise;
}

/**
 * Loads the provided 3D football.glb model, normalizes it cleanly around its center
 * at radius ~0.11, and keeps it hidden until the 5-second juggle button is triggered.
 */
export async function createFootballProp(
  headTopLocalY: number,
  maxAniso: number
): Promise<FootballHandle> {
  const gltf = await loadCachedFootballGltf();
  const cloned = gltf.scene.clone(true) as THREE.Group;

  const clonedMaterials: THREE.Material[] = [];
  const clonedGeometries: THREE.BufferGeometry[] = [];

  cloned.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    if (mesh.geometry) {
      const geo = mesh.geometry.clone();
      clonedGeometries.push(geo);
      mesh.geometry = geo;
    }

    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => {
          const copy = m.clone();
          clonedMaterials.push(copy);
          return copy;
        });
      } else {
        const copy = mesh.material.clone();
        clonedMaterials.push(copy);
        mesh.material = copy;
      }
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        const std = m as THREE.MeshStandardMaterial;
        if (std.isMeshStandardMaterial) {
          if (std.map) {
            std.map.anisotropy = maxAniso;
            std.map.needsUpdate = true;
          }
          std.roughness = Math.min(std.roughness ?? 0.55, 0.55);
          std.needsUpdate = true;
        }
      }
    }
  });

  // Measure raw bounds and normalize to a 0.22-unit diameter football centered at (0,0,0)
  const rawBox = new THREE.Box3().setFromObject(cloned);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
  const scaleFactor = 0.22 / maxDim;
  cloned.scale.setScalar(scaleFactor);
  cloned.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(cloned);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  cloned.position.sub(center);

  const spinWrap = new THREE.Group();
  spinWrap.name = 'PinkyFootballSpin';
  spinWrap.add(cloned);

  const group = new THREE.Group();
  group.name = 'PinkyFootballGroup';
  group.visible = false;

  const basePos = new THREE.Vector3(0.02, headTopLocalY + 0.145, 0.075);
  group.position.copy(basePos);
  group.add(spinWrap);

  return {
    group,
    mesh: spinWrap,
    basePos,
    dispose: () => {
      for (const g of clonedGeometries) g.dispose();
      for (const m of clonedMaterials) m.dispose();
    },
  };
}
