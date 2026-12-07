import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createFootballProp, type FootballHandle } from './FootballProp';

export const PINK_PANTHER_MODEL_URL = '/models/pink_panther.glb';

export interface PinkPantherRig {
  /** Articulated chest/upper-body pivot used for breathing, lean, head-tilt, and bounce */
  pivotGroup: THREE.Group;
  /** Child scaled GLTF root anchored inside pivotGroup */
  modelRoot: THREE.Group;
  eyeLGroup: THREE.Object3D | null;
  eyeRGroup: THREE.Object3D | null;
  eyeLLid: THREE.Object3D | null;
  eyeRLid: THREE.Object3D | null;
  eyeLIris: THREE.Object3D | null;
  eyeRIris: THREE.Object3D | null;
  browL: THREE.Object3D | null;
  browR: THREE.Object3D | null;
  /** Independent 3D soccer ball balanced cleanly above Pinky's head */
  football: FootballHandle;
  /** Baseline local transforms captured at load so poses never accumulate drift */
  base: {
    pivotPos: THREE.Vector3;
    pivotRot: THREE.Euler;
    pivotScale: THREE.Vector3;
    eyeLLidRotX: number;
    eyeRLidRotX: number;
    eyeLIrisRot: THREE.Euler;
    eyeRIrisRot: THREE.Euler;
    eyeLScale: THREE.Vector3;
    eyeRScale: THREE.Vector3;
    browLPosY: number;
    browRPosY: number;
    browLRotZ: number;
    browRRotZ: number;
  };
  /** True if the GLB supports skeletal bones or morph targets (verified false for this static GLB) */
  hasSkeletonOrMorphs: boolean;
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

function splitEyeParts(eyeNode: THREE.Object3D | null): {
  lid: THREE.Object3D | null;
  iris: THREE.Object3D | null;
} {
  if (!eyeNode) return { lid: null, iris: null };
  let lid: THREE.Object3D | null = null;
  let iris: THREE.Object3D | null = null;

  for (const child of eyeNode.children) {
    const mesh = child as THREE.Mesh;
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const mName = mat?.name || '';
    const hasMap = Boolean((mat as THREE.MeshStandardMaterial | undefined)?.map);
    if (hasMap || mName === 'material_5') {
      iris = child;
    } else {
      lid = child;
    }
  }

  // Fallback by child order if material naming differs
  if (!lid && eyeNode.children[0]) lid = eyeNode.children[0];
  if (!iris && eyeNode.children[1]) iris = eyeNode.children[1];
  return { lid, iris };
}

/**
 * Instantiates a fresh scene graph clone of pink_panther.glb with preserved proportions,
 * tuned roughness for ambient blue lighting, and normalized eye/eyebrow/body pivots.
 */
export async function createPinkPantherRig(maxAniso: number): Promise<PinkPantherRig> {
  const gltf = await loadCachedPinkPantherGltf();
  const modelRoot = gltf.scene.clone(true) as THREE.Group;

  const clonedMaterials: THREE.Material[] = [];
  let hasSkeletonOrMorphs = false;

  modelRoot.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    const sk = obj as THREE.SkinnedMesh;
    if (sk.isSkinnedMesh || (mesh.morphTargetInfluences && mesh.morphTargetInfluences.length > 0)) {
      hasSkeletonOrMorphs = true;
    }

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
          // Preserve character material colors while gently lifting flat matte response
          // so blue studio key/rim lights model facial contours cleanly
          if (std.name === 'material' || std.name === 'material_3' || std.name === '.001') {
            std.roughness = Math.min(std.roughness, 0.72);
          } else if (std.name === 'material_5') {
            std.roughness = Math.min(std.roughness, 0.42);
          }
          std.needsUpdate = true;
        }
      }
    }
  });

  // Normalize height to ~1.90 units anchored cleanly around upper chest/shoulder pivot
  const rawBox = new THREE.Box3().setFromObject(modelRoot);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);
  const scale = 1.9 / Math.max(rawSize.y, 0.001);
  modelRoot.scale.setScalar(scale);
  modelRoot.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(modelRoot);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  // Place upper chest around pivot origin (0, 0, 0) so head & upper torso tilt naturally
  const pivotAnchorY = scaledBox.min.y + (scaledBox.max.y - scaledBox.min.y) * 0.62;
  modelRoot.position.set(-scaledCenter.x, -pivotAnchorY, -scaledCenter.z);

  const pivotGroup = new THREE.Group();
  pivotGroup.name = 'PinkPantherPivot';
  pivotGroup.position.set(0, 1.18, 0);
  // Subtle forward-angled 3/4 stance so upper face & eyes look directly at visitor over the nose
  pivotGroup.rotation.set(0.05, -0.18, 0);
  pivotGroup.add(modelRoot);
  pivotGroup.updateMatrixWorld(true);

  const eyeLGroup = modelRoot.getObjectByName('Eye_L') ?? null;
  const eyeRGroup = modelRoot.getObjectByName('Eye_R') ?? null;
  const browL = modelRoot.getObjectByName('Eyebrow_L') ?? null;
  const browR = modelRoot.getObjectByName('Eyebrow_R') ?? null;

  const { lid: eyeLLid, iris: eyeLIris } = splitEyeParts(eyeLGroup);
  const { lid: eyeRLid, iris: eyeRIris } = splitEyeParts(eyeRGroup);

  const headTopLocalY = scaledBox.max.y - pivotAnchorY;
  const football = await createFootballProp(headTopLocalY, maxAniso);
  pivotGroup.add(football.group);

  return {
    pivotGroup,
    modelRoot,
    eyeLGroup,
    eyeRGroup,
    eyeLLid,
    eyeRLid,
    eyeLIris,
    eyeRIris,
    browL,
    browR,
    football,
    base: {
      pivotPos: pivotGroup.position.clone(),
      pivotRot: pivotGroup.rotation.clone(),
      pivotScale: pivotGroup.scale.clone(),
      eyeLLidRotX: eyeLLid ? eyeLLid.rotation.x : 0,
      eyeRLidRotX: eyeRLid ? eyeRLid.rotation.x : 0,
      eyeLIrisRot: eyeLIris ? eyeLIris.rotation.clone() : new THREE.Euler(),
      eyeRIrisRot: eyeRIris ? eyeRIris.rotation.clone() : new THREE.Euler(),
      eyeLScale: eyeLGroup ? eyeLGroup.scale.clone() : new THREE.Vector3(1, 1, 1),
      eyeRScale: eyeRGroup ? eyeRGroup.scale.clone() : new THREE.Vector3(1, 1, 1),
      browLPosY: browL ? browL.position.y : 0,
      browRPosY: browR ? browR.position.y : 0,
      browLRotZ: browL ? browL.rotation.z : 0,
      browRRotZ: browR ? browR.rotation.z : 0,
    },
    hasSkeletonOrMorphs,
    disposeMaterials: () => {
      for (const m of clonedMaterials) m.dispose();
      football.dispose();
    },
  };
}
