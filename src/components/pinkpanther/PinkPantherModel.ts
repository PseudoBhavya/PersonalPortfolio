import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinnedScene } from 'three/examples/jsm/utils/SkeletonUtils.js';

export const PINK_PANTHER_MODEL_URL = '/models/pink_panther.glb';

export interface PinkPantherRig {
  /** Root container placed in the scene; normalized to ~1.90m standing height */
  pivotGroup: THREE.Group;
  /** Skinned GLTF scene root inside pivotGroup */
  modelRoot: THREE.Group;
  /** Baked AnimationClips loaded from pink_panther.glb */
  clips: THREE.AnimationClip[];
  /** Primary skeleton root bone used to lock residual horizontal root drift */
  hipsBone: THREE.Object3D | null;
  /** Baseline Hips local position so XZ remains centered across every clip */
  restHipsPos: THREE.Vector3;
  /** Cleanly disposes cloned scene materials */
  disposeMaterials: () => void;
}

let cachedGltfPromise: Promise<GLTF> | null = null;

function loadCachedPinkPantherGltf(): Promise<GLTF> {
  if (!cachedGltfPromise) {
    const loader = new GLTFLoader();
    cachedGltfPromise = loader.loadAsync(PINK_PANTHER_MODEL_URL).catch((err) => {
      cachedGltfPromise = null;
      throw err;
    });
  }
  return cachedGltfPromise;
}

/**
 * Instantiates a fresh SkinnedMesh-safe clone of pink_panther.glb with its 13 skeletal
 * AnimationClips, normalized height, tuned studio materials, and hips root anchor.
 */
export async function createPinkPantherRig(maxAniso: number): Promise<PinkPantherRig> {
  const gltf = await loadCachedPinkPantherGltf();
  const modelRoot = cloneSkinnedScene(gltf.scene) as THREE.Group;

  const clonedMaterials: THREE.Material[] = [];

  modelRoot.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;

    mesh.castShadow = false;
    mesh.receiveShadow = false;
    // Prevent skinned limbs/body from being culled during dramatic poses (Death 3, Bow, Dance)
    mesh.frustumCulled = false;

    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => {
          const clone = m.clone();
          clonedMaterials.push(clone);
          return clone;
        });
      } else {
        const clone = mesh.material.clone();
        clonedMaterials.push(clone);
        mesh.material = clone;
      }

      const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of matList) {
        const std = mat as THREE.MeshStandardMaterial;
        if (std.isMeshStandardMaterial) {
          if (std.map) {
            std.map.anisotropy = maxAniso;
            std.map.needsUpdate = true;
          }
          if (std.name === 'material_5' || std.name.toLowerCase().includes('eye')) {
            std.roughness = Math.min(std.roughness, 0.42);
          } else {
            std.roughness = Math.min(std.roughness, 0.72);
          }
          std.needsUpdate = true;
        }
      }
    }
  });

  // Normalize full standing height to ~1.90 units with feet grounded at y = 0
  const rawBox = new THREE.Box3().setFromObject(modelRoot);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const scale = 1.9 / Math.max(rawSize.y, 0.001);
  modelRoot.scale.setScalar(scale);
  modelRoot.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(modelRoot);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  modelRoot.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

  const pivotGroup = new THREE.Group();
  pivotGroup.name = 'PinkPantherPivot';
  pivotGroup.position.set(0, 0, 0);
  // Subtle 3/4 stance toward the visitor on the left chat panel
  pivotGroup.rotation.set(0, -0.22, 0);
  pivotGroup.add(modelRoot);
  pivotGroup.updateMatrixWorld(true);

  const hipsBone = modelRoot.getObjectByName('Hips') ?? null;
  const restHipsPos = hipsBone ? hipsBone.position.clone() : new THREE.Vector3(0, 0.95, 0.209);

  return {
    pivotGroup,
    modelRoot,
    clips: gltf.animations ?? [],
    hipsBone,
    restHipsPos,
    disposeMaterials: () => {
      for (const m of clonedMaterials) m.dispose();
    },
  };
}
