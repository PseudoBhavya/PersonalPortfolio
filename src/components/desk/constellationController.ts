import * as THREE from 'three';
import {
  getConstellationCatalog,
  logConstellationDebugPositions,
  type ConstellationDef,
  type PlacedStar,
  type StarType,
} from '@/data/constellations';

export type ConstellationPhase = 'closed' | 'entering' | 'sky' | 'exiting';

export interface SavedDeskCameraState {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  near: number;
  far: number;
}

export interface ConstellationStepResult {
  renderScene: THREE.Scene | null;
  fadeOpacity: number;
  phase: ConstellationPhase;
  justExited: boolean;
}

interface StarVisualNode {
  star: PlacedStar;
  sprite: THREE.Sprite;
  spriteMat: THREE.SpriteMaterial;
  haloSprite: THREE.Sprite | null;
  haloMat: THREE.SpriteMaterial | null;
  hitMesh: THREE.Mesh;
  baseScale: number;
  hoverAmt: number;
  opacityAmt: number;
  twinklePhase: number;
  twinkleSpeed: number;
  worldPos: THREE.Vector3;
}

interface AnimatedLinkLine {
  from: THREE.Vector3;
  to: THREE.Vector3;
  positions: Float32Array;
  geometry: THREE.BufferGeometry;
  material: THREE.LineBasicMaterial;
  line: THREE.Line;
  delaySec: number;
  durationSec: number;
  elapsedSec: number;
  maxOpacity: number;
}

interface ConstellationAnchor {
  def: ConstellationDef;
  centerDir: THREE.Vector3;
  labelPos: THREE.Vector3;
}

interface ConstellationOutline {
  constellationId: string;
  geometry: THREE.BufferGeometry;
  material: THREE.LineBasicMaterial;
  line: THREE.Line;
}

interface ShootingStar {
  line: THREE.Line;
  geometry: THREE.BufferGeometry;
  material: THREE.LineBasicMaterial;
  positions: Float32Array;
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  speed: number;
  tailLen: number;
  lifeSec: number;
  durationSec: number;
  cooldownSec: number;
  active: boolean;
}

const SKY_FOV = 62;
const SKY_NEAR = 0.1;
const SKY_FAR = 140;
const PITCH_MIN = -1.12;
const PITCH_MAX = 1.18;

const STAR_BASE_SCALE: Record<StarType, number> = {
  skill: 1.45,
  project: 2.1,
  achievement: 2.1,
  certification: 2.9,
};

/**
 * Generates a crisp, clean rounded celestial star orb sprite (no pointed spikes).
 */
function createRoundedStarTexture(isHero: boolean): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer soft round atmospheric bloom
  const halo = ctx.createRadialGradient(c, c, 0, c, c, c * 0.9);
  halo.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  halo.addColorStop(isHero ? 0.18 : 0.14, 'rgba(255, 255, 255, 0.96)');
  halo.addColorStop(isHero ? 0.34 : 0.28, 'rgba(255, 255, 255, 0.45)');
  halo.addColorStop(0.62, 'rgba(255, 255, 255, 0.11)');
  halo.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Dense luminous circular stellar core so the center feels solid and round
  const core = ctx.createRadialGradient(c, c, 0, c, c, c * (isHero ? 0.26 : 0.21));
  core.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  core.addColorStop(0.6, 'rgba(255, 255, 255, 0.98)');
  core.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(c, c, c * (isHero ? 0.26 : 0.21), 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Generates a soft warm-gold outer aura halo for certification stars.
 */
function createCertificationHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  const aura = ctx.createRadialGradient(c, c, c * 0.14, c, c, c * 0.96);
  aura.addColorStop(0.0, 'rgba(255, 226, 138, 0.85)');
  aura.addColorStop(0.28, 'rgba(232, 169, 72, 0.42)');
  aura.addColorStop(0.62, 'rgba(232, 169, 72, 0.12)');
  aura.addColorStop(1.0, 'rgba(232, 169, 72, 0.0)');

  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.96, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Generates a soft shaded banded sphere texture for distant sky planets.
 */
function createPlanetTexture(topHex: string, midHex: string, shadowHex: string): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.45, midHex);
  grad.addColorStop(0.72, topHex);
  grad.addColorStop(1.0, shadowHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Faint atmospheric cloud bands
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let y = 18; y < h - 18; y += 16) {
    ctx.fillRect(0, y, w, 4);
  }

  // Night terminator shadow gradient horizontally
  const night = ctx.createLinearGradient(0, 0, w, 0);
  night.addColorStop(0.0, 'rgba(3, 5, 10, 0.88)');
  night.addColorStop(0.42, 'rgba(3, 5, 10, 0.22)');
  night.addColorStop(0.75, 'rgba(3, 5, 10, 0.0)');
  night.addColorStop(1.0, 'rgba(3, 5, 10, 0.85)');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a subtle concentric translucent ring texture for the ringed planet.
 */
function createPlanetRingTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(c, c, c * 0.48, c, c, c * 0.96);
  g.addColorStop(0.0, 'rgba(220, 198, 162, 0.0)');
  g.addColorStop(0.14, 'rgba(220, 198, 162, 0.42)');
  g.addColorStop(0.36, 'rgba(180, 162, 138, 0.22)');
  g.addColorStop(0.55, 'rgba(220, 198, 162, 0.36)');
  g.addColorStop(0.85, 'rgba(150, 138, 122, 0.14)');
  g.addColorStop(1.0, 'rgba(150, 138, 122, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.96, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural faint background starfield points shader.
 */
function createBackgroundSkyPoints(isMobile: boolean): {
  points: THREE.Points;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
} {
  const count = isMobile ? 1500 : 4000;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  let seed = 0x5f3759df;
  const nextRand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const u = nextRand();
    const v = nextRand();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const radius = 58 + nextRand() * 28;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    sizes[i] = 1.6 + Math.pow(nextRand(), 2.2) * 3.8;
    phases[i] = nextRand() * Math.PI * 2;

    const tint = nextRand();
    if (tint < 0.28) {
      colors[i * 3] = 0.78;
      colors[i * 3 + 1] = 0.87;
      colors[i * 3 + 2] = 1.0;
    } else if (tint < 0.5) {
      colors[i * 3] = 1.0;
      colors[i * 3 + 1] = 0.91;
      colors[i * 3 + 2] = 0.76;
    } else {
      const lum = 0.82 + nextRand() * 0.18;
      colors[i * 3] = lum;
      colors[i * 3 + 1] = lum;
      colors[i * 3 + 2] = Math.min(1, lum + 0.05);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uReducedMotion: { value: 0 },
    },
    vertexShader: `
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uReducedMotion;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(aSize * uPixelRatio * (112.0 / max(-mvPosition.z, 1.0)), 1.5, 7.5);
        float pulse = uReducedMotion > 0.5 ? 1.0 : (0.76 + 0.24 * sin(uTime * 1.45 + aPhase));
        vColor = aColor;
        vAlpha = 0.72 * pulse;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 cxy = 2.0 * gl_PointCoord - 1.0;
        float r2 = dot(cxy, cxy);
        if (r2 > 1.0) discard;
        float falloff = pow(1.0 - r2, 2.8);
        gl_FragColor = vec4(vColor, vAlpha * falloff);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, geometry, material };
}

function wrapYawDelta(fromYaw: number, toYaw: number): number {
  let diff = (toYaw - fromYaw) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function sphericalDir(yaw: number, pitch: number, radius: number): THREE.Vector3 {
  const cosP = Math.cos(pitch);
  return new THREE.Vector3(
    Math.sin(yaw) * cosP * radius,
    Math.sin(pitch) * radius,
    -Math.cos(yaw) * cosP * radius
  );
}

/**
 * Manages Constellation Mode inside DeskWorkspace's single WebGLRenderer & rAF loop.
 */
export class ConstellationModeController {
  private phase: ConstellationPhase = 'closed';
  private fadeOpacity = 0;
  private transitionProgress = 0;
  private exitBlackHoldDone = false;

  private reducedMotion = false;
  private isMobile = false;

  private savedDeskCamera: SavedDeskCameraState | null = null;
  private globeFocusPos = new THREE.Vector3(0.81, 0.94, -0.23);
  private enterGoalPos = new THREE.Vector3();
  private enterStartPos = new THREE.Vector3();
  private enterStartTarget = new THREE.Vector3();
  private currentLookTarget = new THREE.Vector3();

  // Sky scene + interactive star resources
  private skyScene: THREE.Scene | null = null;
  private bgSky: ReturnType<typeof createBackgroundSkyPoints> | null = null;
  private skyDomeGeo: THREE.SphereGeometry | null = null;
  private skyDomeMat: THREE.MeshBasicMaterial | null = null;
  private skyDomeTex: THREE.Texture | null = null;

  private decorGeos: THREE.BufferGeometry[] = [];
  private decorMats: THREE.Material[] = [];
  private decorTexs: THREE.Texture[] = [];
  private decorMeshes: Array<{ obj: THREE.Object3D; spinSpeed: number }> = [];
  private shootingStars: ShootingStar[] = [];

  private starRoundTexSmall: THREE.CanvasTexture | null = null;
  private starRoundTexHero: THREE.CanvasTexture | null = null;
  private starCertHaloTex: THREE.CanvasTexture | null = null;
  private sharedHitGeo: THREE.SphereGeometry | null = null;
  private sharedHitMat: THREE.MeshBasicMaterial | null = null;
  private starNodes: StarVisualNode[] = [];
  private hitMeshes: THREE.Mesh[] = [];
  private starNodeById = new Map<string, StarVisualNode>();

  // Step 3 animated link lines & dimming
  private activeLines: AnimatedLinkLine[] = [];
  private litPrimaryIds = new Set<string>();
  private litSecondaryIds = new Set<string>();

  // Step 4 constellation labels & faint outlines
  private constellationAnchors: ConstellationAnchor[] = [];
  private constellationOutlines: ConstellationOutline[] = [];
  private camForwardVec = new THREE.Vector3();

  // Raycast & hover projection state
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(-9, -9);
  private projVec = new THREE.Vector3();
  private shootHeadVec = new THREE.Vector3();
  private shootTailVec = new THREE.Vector3();
  private hoveredStarId: string | null = null;
  private selectedStarId: string | null = null;

  // Look orientation & fly-to state
  private yaw = 0;
  private pitch = 0.14;
  private yawVel = 0;
  private pitchVel = 0;
  private flyTargetYaw: number | null = null;
  private flyTargetPitch: number | null = null;
  private isDragging = false;
  private lastDragMs = 0;
  private lookDir = new THREE.Vector3();

  private onPhaseChange?: (phase: ConstellationPhase) => void;
  private onHoverStarChange?: (star: PlacedStar | null) => void;
  private onSelectStarChange?: (star: PlacedStar | null) => void;

  constructor(
    reducedMotion: boolean,
    isMobile: boolean,
    callbacks?: {
      onPhaseChange?: (phase: ConstellationPhase) => void;
      onHoverStarChange?: (star: PlacedStar | null) => void;
      onSelectStarChange?: (star: PlacedStar | null) => void;
    }
  ) {
    this.reducedMotion = reducedMotion;
    this.isMobile = isMobile;
    this.onPhaseChange = callbacks?.onPhaseChange;
    this.onHoverStarChange = callbacks?.onHoverStarChange;
    this.onSelectStarChange = callbacks?.onSelectStarChange;
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (this.bgSky) {
      this.bgSky.material.uniforms.uReducedMotion.value = reduced ? 1 : 0;
    }
  }

  setIsMobile(mobile: boolean): void {
    this.isMobile = mobile;
  }

  isActive(): boolean {
    return this.phase !== 'closed';
  }

  getPhase(): ConstellationPhase {
    return this.phase;
  }

  getSelectedStarId(): string | null {
    return this.selectedStarId;
  }

  getHoveredStarId(): string | null {
    return this.hoveredStarId;
  }

  startEnter(
    camera: THREE.PerspectiveCamera,
    deskTarget: THREE.Vector3,
    globeWorldCenter: THREE.Vector3
  ): void {
    if (this.phase !== 'closed') return;

    this.savedDeskCamera = {
      position: camera.position.clone(),
      target: deskTarget.clone(),
      fov: camera.fov,
      near: camera.near,
      far: camera.far,
    };

    this.globeFocusPos.copy(globeWorldCenter);
    this.enterStartPos.copy(camera.position);
    this.enterStartTarget.copy(deskTarget);
    this.enterGoalPos.set(
      globeWorldCenter.x,
      globeWorldCenter.y + 0.015,
      globeWorldCenter.z + 0.2
    );

    this.transitionProgress = 0;
    this.yaw = 0;
    this.pitch = 0.14;
    this.yawVel = 0;
    this.pitchVel = 0;
    this.flyTargetYaw = null;
    this.flyTargetPitch = null;
    this.hoveredStarId = null;
    this.selectedStarId = null;
    this.isDragging = false;
    this.onHoverStarChange?.(null);
    this.onSelectStarChange?.(null);

    if (this.reducedMotion) {
      this.mountSky(camera);
      this.phase = 'sky';
      this.fadeOpacity = 0;
      this.onPhaseChange?.('sky');
      return;
    }

    this.phase = 'entering';
    this.fadeOpacity = 0;
    this.onPhaseChange?.('entering');
  }

  startExit(camera: THREE.PerspectiveCamera, deskTarget: THREE.Vector3): void {
    if (this.phase === 'closed' || this.phase === 'exiting') return;

    this.hoveredStarId = null;
    this.selectedStarId = null;
    this.flyTargetYaw = null;
    this.flyTargetPitch = null;
    this.onHoverStarChange?.(null);
    this.onSelectStarChange?.(null);

    if (this.reducedMotion) {
      this.disposeSky();
      this.restoreDeskCamera(camera, deskTarget);
      this.phase = 'closed';
      this.fadeOpacity = 0;
      this.onPhaseChange?.('closed');
      return;
    }

    this.phase = 'exiting';
    this.transitionProgress = 0;
    this.exitBlackHoldDone = false;
    this.isDragging = false;
    this.onPhaseChange?.('exiting');
  }

  forceImmediateExit(camera: THREE.PerspectiveCamera, deskTarget: THREE.Vector3): void {
    if (this.phase === 'closed') return;
    this.hoveredStarId = null;
    this.selectedStarId = null;
    this.flyTargetYaw = null;
    this.flyTargetPitch = null;
    this.isDragging = false;
    this.onHoverStarChange?.(null);
    this.onSelectStarChange?.(null);
    this.disposeSky();
    this.restoreDeskCamera(camera, deskTarget);
    this.phase = 'closed';
    this.fadeOpacity = 0;
    this.onPhaseChange?.('closed');
  }

  cycleStar(delta: 1 | -1): PlacedStar | null {
    if (this.phase !== 'sky') return null;
    const ordered = this.getOrderedStars();
    if (ordered.length === 0) return null;

    const currentId = this.hoveredStarId ?? this.selectedStarId;
    const curIdx = currentId ? ordered.findIndex((s) => s.id === currentId) : -1;
    let nextIdx: number;
    if (curIdx === -1) {
      nextIdx = delta === 1 ? 0 : ordered.length - 1;
    } else {
      nextIdx = (curIdx + delta + ordered.length) % ordered.length;
    }

    const nextStar = ordered[nextIdx];
    const node = this.starNodeById.get(nextStar.id);
    if (!node) return null;
    this.setHoveredId(nextStar.id);
    this.flyToDirection(node.worldPos);
    return nextStar;
  }

  beginDrag(): void {
    if (this.phase !== 'sky') return;
    this.isDragging = true;
    this.flyTargetYaw = null;
    this.flyTargetPitch = null;
    this.lastDragMs = performance.now();
  }

  dragDelta(dxPx: number, dyPx: number, viewportHeight: number): void {
    if (this.phase !== 'sky' || !this.isDragging) return;
    const scale = 2.15 / Math.max(viewportHeight, 320);
    const dYaw = dxPx * scale;
    const dPitch = dyPx * scale;
    this.yaw -= dYaw;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dPitch, PITCH_MIN, PITCH_MAX);
    this.yawVel = -dYaw * 24;
    this.pitchVel = dPitch * 24;
    this.lastDragMs = performance.now();
  }

  endDrag(): void {
    this.isDragging = false;
  }

  updateHoverAtClient(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    camera: THREE.PerspectiveCamera
  ): PlacedStar | null {
    if (this.phase !== 'sky' || rect.width <= 0 || rect.height <= 0 || this.hitMeshes.length === 0) {
      this.setHoveredId(null);
      return null;
    }

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);

    const hitStarId =
      hits.length > 0 ? (hits[0].object.userData?.starId as string | undefined) ?? null : null;
    this.setHoveredId(hitStarId);
    return hitStarId ? this.starNodeById.get(hitStarId)?.star ?? null : null;
  }

  clearHover(): void {
    this.setHoveredId(null);
  }

  handleClickAtClient(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    camera: THREE.PerspectiveCamera
  ): PlacedStar | null {
    if (this.phase !== 'sky') return null;
    const star = this.updateHoverAtClient(clientX, clientY, rect, camera);
    if (star) {
      this.selectStar(star.id);
      return star;
    }
    this.selectStar(null);
    return null;
  }

  selectStar(starId: string | null): void {
    this.clearActiveLines();
    this.litPrimaryIds.clear();
    this.litSecondaryIds.clear();

    for (const outline of this.constellationOutlines) {
      this.skyScene?.remove(outline.line);
      outline.geometry.dispose();
      outline.material.dispose();
    }
    this.constellationOutlines = [];
    this.constellationAnchors = [];

    if (starId === null) {
      this.selectedStarId = null;
      this.onSelectStarChange?.(null);
      return;
    }

    const rootNode = this.starNodeById.get(starId);
    if (!rootNode) return;

    this.selectedStarId = starId;
    this.litPrimaryIds.add(starId);
    this.flyToDirection(rootNode.worldPos);

    // Deduplicate every undirected edge cleanly with sorted key `a|b`
    const drawnEdges = new Set<string>();
    const edgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

    const hop1Ids = rootNode.star.linkSet;
    for (const nId of hop1Ids) {
      const nNode = this.starNodeById.get(nId);
      if (!nNode) continue;
      this.litPrimaryIds.add(nId);
      const k1 = edgeKey(starId, nId);
      if (!drawnEdges.has(k1)) {
        drawnEdges.add(k1);
        this.spawnLinkLine(rootNode.worldPos, nNode.worldPos, rootNode.star.constellationColor, 0, 0.6, 0.84);
      }
    }

    // One level further out, fainter, forming the constellation web shape
    for (const nId of hop1Ids) {
      const nNode = this.starNodeById.get(nId);
      if (!nNode) continue;
      for (const mId of nNode.star.linkSet) {
        const mNode = this.starNodeById.get(mId);
        if (!mNode) continue;
        const k2 = edgeKey(nId, mId);
        if (!drawnEdges.has(k2)) {
          drawnEdges.add(k2);
          if (!this.litPrimaryIds.has(mId)) {
            this.litSecondaryIds.add(mId);
          }
          this.spawnLinkLine(
            nNode.worldPos,
            mNode.worldPos,
            nNode.star.constellationColor,
            0.16,
            0.56,
            0.34
          );
        }
      }
    }

    this.onSelectStarChange?.(rootNode.star);
  }

  private spawnLinkLine(
    from: THREE.Vector3,
    to: THREE.Vector3,
    hexColor: string,
    delaySec: number,
    durationSec: number,
    maxOpacity: number
  ): void {
    if (!this.skyScene) return;
    const positions = new Float32Array(6);
    positions[0] = from.x;
    positions[1] = from.y;
    positions[2] = from.z;

    const initProgress = this.reducedMotion ? 1 : 0;
    positions[3] = THREE.MathUtils.lerp(from.x, to.x, initProgress);
    positions[4] = THREE.MathUtils.lerp(from.y, to.y, initProgress);
    positions[5] = THREE.MathUtils.lerp(from.z, to.z, initProgress);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const lineColor = new THREE.Color(hexColor).lerp(new THREE.Color('#ffffff'), 0.45);
    const material = new THREE.LineBasicMaterial({
      color: lineColor,
      transparent: true,
      opacity: this.reducedMotion ? maxOpacity : 0,
      depthWrite: false,
    });

    const line = new THREE.Line(geometry, material);
    line.renderOrder = 2;
    this.skyScene.add(line);

    this.activeLines.push({
      from: from.clone(),
      to: to.clone(),
      positions,
      geometry,
      material,
      line,
      delaySec: this.reducedMotion ? 0 : delaySec,
      durationSec,
      elapsedSec: this.reducedMotion ? delaySec + durationSec : 0,
      maxOpacity,
    });
  }

  private clearActiveLines(): void {
    for (const item of this.activeLines) {
      this.skyScene?.remove(item.line);
      item.geometry.dispose();
      item.material.dispose();
    }
    this.activeLines = [];
  }

  flyToConstellation(constellationId: string): void {
    if (this.phase !== 'sky') return;
    const anchor = this.constellationAnchors.find((a) => a.def.id === constellationId);
    if (!anchor) return;
    if (this.selectedStarId) {
      const sel = this.starNodeById.get(this.selectedStarId)?.star;
      if (sel && sel.constellation !== constellationId) {
        this.selectStar(null);
      }
    }
    this.flyToDirection(anchor.centerDir);
  }

  getOrderedStars(): PlacedStar[] {
    if (this.starNodes.length === 0) return [];
    const orderMap = new Map<string, number>();
    this.constellationAnchors.forEach((a, idx) => orderMap.set(a.def.id, idx));
    return [...this.starNodes]
      .map((n) => n.star)
      .sort((a, b) => {
        const ca = orderMap.get(a.constellation) ?? 99;
        const cb = orderMap.get(b.constellation) ?? 99;
        if (ca !== cb) return ca - cb;
        return a.label.localeCompare(b.label);
      });
  }

  private flyToDirection(dirPoint: THREE.Vector3): void {
    const len = dirPoint.length() || 1;
    const targetYaw = Math.atan2(dirPoint.x, -dirPoint.z);
    const targetPitch = THREE.MathUtils.clamp(Math.asin(dirPoint.y / len), PITCH_MIN, PITCH_MAX);

    if (this.reducedMotion) {
      this.yaw = targetYaw;
      this.pitch = targetPitch;
      this.flyTargetYaw = null;
      this.flyTargetPitch = null;
    } else {
      this.yawVel = 0;
      this.pitchVel = 0;
      this.flyTargetYaw = targetYaw;
      this.flyTargetPitch = targetPitch;
    }
  }

  private setHoveredId(nextId: string | null): void {
    if (nextId === this.hoveredStarId) return;
    this.hoveredStarId = nextId;
    this.onHoverStarChange?.(nextId ? this.starNodeById.get(nextId)?.star ?? null : null);
  }

  step(
    dt: number,
    nowMs: number,
    camera: THREE.PerspectiveCamera,
    deskTarget: THREE.Vector3,
    hoverLabelEl?: HTMLElement | null,
    viewportW = 0,
    viewportH = 0,
    constellationLabelRefs?: Partial<Record<string, HTMLButtonElement | null>>
  ): ConstellationStepResult {
    if (this.phase === 'closed') {
      return { renderScene: null, fadeOpacity: 0, phase: 'closed', justExited: false };
    }

    if (this.phase === 'entering') {
      this.transitionProgress = Math.min(1, this.transitionProgress + dt / 0.85);
      const t = 1 - Math.pow(1 - this.transitionProgress, 3);
      camera.position.lerpVectors(this.enterStartPos, this.enterGoalPos, t);
      this.currentLookTarget.lerpVectors(this.enterStartTarget, this.globeFocusPos, t);
      camera.lookAt(this.currentLookTarget);

      this.fadeOpacity = THREE.MathUtils.clamp((this.transitionProgress - 0.38) / 0.58, 0, 1);

      if (this.transitionProgress >= 1) {
        this.mountSky(camera);
        this.phase = 'sky';
        this.onPhaseChange?.('sky');
      }
      return {
        renderScene: null,
        fadeOpacity: this.fadeOpacity,
        phase: this.phase,
        justExited: false,
      };
    }

    if (this.phase === 'exiting') {
      this.transitionProgress = Math.min(1, this.transitionProgress + dt / 0.45);
      if (!this.exitBlackHoldDone) {
        this.fadeOpacity = Math.min(1, this.transitionProgress * 2.1);
        if (this.fadeOpacity >= 0.99 || this.transitionProgress >= 0.5) {
          this.exitBlackHoldDone = true;
          this.disposeSky();
          this.restoreDeskCamera(camera, deskTarget);
        }
        return {
          renderScene: this.skyScene,
          fadeOpacity: this.fadeOpacity,
          phase: 'exiting',
          justExited: false,
        };
      }

      this.fadeOpacity = Math.max(0, 1 - (this.transitionProgress - 0.5) * 2.1);
      if (this.transitionProgress >= 1) {
        this.fadeOpacity = 0;
        this.phase = 'closed';
        this.onPhaseChange?.('closed');
        return { renderScene: null, fadeOpacity: 0, phase: 'closed', justExited: true };
      }
      return {
        renderScene: null,
        fadeOpacity: this.fadeOpacity,
        phase: 'exiting',
        justExited: false,
      };
    }

    // Active 'sky' phase
    if (this.fadeOpacity > 0) {
      this.fadeOpacity = Math.max(0, this.fadeOpacity - dt * 2.2);
    }

    if (!this.isDragging) {
      if (this.flyTargetYaw !== null && this.flyTargetPitch !== null) {
        const dYaw = wrapYawDelta(this.yaw, this.flyTargetYaw);
        const dPitch = this.flyTargetPitch - this.pitch;
        const flyDamp = 1 - Math.exp(-7.5 * dt);
        this.yaw += dYaw * flyDamp;
        this.pitch += dPitch * flyDamp;
        if (Math.abs(dYaw) < 0.002 && Math.abs(dPitch) < 0.002) {
          this.yaw = this.flyTargetYaw;
          this.pitch = this.flyTargetPitch;
          this.flyTargetYaw = null;
          this.flyTargetPitch = null;
        }
      } else {
        const damping = this.reducedMotion ? 0 : Math.exp(-5.5 * dt);
        if (Math.abs(this.yawVel) > 1e-4 || Math.abs(this.pitchVel) > 1e-4) {
          this.yaw += this.yawVel * dt;
          this.pitch = THREE.MathUtils.clamp(this.pitch + this.pitchVel * dt, PITCH_MIN, PITCH_MAX);
          this.yawVel *= damping;
          this.pitchVel *= damping;
        } else if (!this.reducedMotion && !this.selectedStarId && nowMs - this.lastDragMs > 900) {
          this.yaw += dt * 0.016;
        }
      }
    }

    this.applySkyCameraLook(camera);

    const elapsed = nowMs / 1000;
    if (this.bgSky) {
      this.bgSky.material.uniforms.uTime.value = elapsed;
      this.bgSky.material.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
      this.bgSky.material.uniforms.uReducedMotion.value = this.reducedMotion ? 1 : 0;
    }

    // Slow planet axial rotation + ambient shooting stars
    if (!this.reducedMotion) {
      for (const d of this.decorMeshes) {
        d.obj.rotation.y += dt * d.spinSpeed;
      }
      this.stepShootingStars(dt);
    }

    // Step animated constellation link lines (outward over ~600ms)
    for (let i = 0; i < this.activeLines.length; i++) {
      const item = this.activeLines[i];
      if (!this.reducedMotion) {
        item.elapsedSec += dt;
      }
      const localT = THREE.MathUtils.clamp(
        (item.elapsedSec - item.delaySec) / item.durationSec,
        0,
        1
      );
      const eased = 1 - Math.pow(1 - localT, 3);
      item.positions[3] = THREE.MathUtils.lerp(item.from.x, item.to.x, eased);
      item.positions[4] = THREE.MathUtils.lerp(item.from.y, item.to.y, eased);
      item.positions[5] = THREE.MathUtils.lerp(item.from.z, item.to.z, eased);
      item.geometry.attributes.position.needsUpdate = true;
      item.material.opacity = item.maxOpacity * eased;
    }

    // Animate rounded star hover scale, gentle twinkle, and selection dimming (~25% unrelated)
    const hasSelection = this.selectedStarId !== null;
    for (let i = 0; i < this.starNodes.length; i++) {
      const node = this.starNodes[i];
      const isHovered = node.star.id === this.hoveredStarId;
      const isSelected = node.star.id === this.selectedStarId;
      const targetHover = isHovered || isSelected ? 1 : 0;
      node.hoverAmt += (targetHover - node.hoverAmt) * Math.min(1, dt * 14);

      let targetBaseOpacity = 1;
      if (hasSelection) {
        if (this.litPrimaryIds.has(node.star.id)) {
          targetBaseOpacity = 1;
        } else if (this.litSecondaryIds.has(node.star.id)) {
          targetBaseOpacity = 0.72;
        } else if (isHovered) {
          targetBaseOpacity = 0.65;
        } else {
          targetBaseOpacity = 0.25;
        }
      }
      node.opacityAmt += (targetBaseOpacity - node.opacityAmt) * Math.min(1, dt * 10);

      const twinkle = this.reducedMotion
        ? 1
        : 0.88 + 0.12 * Math.sin(elapsed * node.twinkleSpeed + node.twinklePhase);
      const scaleMult = (1 + node.hoverAmt * 0.34) * (0.94 + 0.06 * twinkle);
      node.sprite.scale.setScalar(node.baseScale * scaleMult);
      node.spriteMat.opacity = node.opacityAmt * (isHovered || isSelected ? 1 : twinkle);
      if (node.haloSprite && node.haloMat) {
        const haloPulse = this.reducedMotion ? 1 : 0.9 + 0.1 * Math.cos(elapsed * 1.15 + node.twinklePhase);
        node.haloSprite.scale.setScalar(node.baseScale * 1.85 * (1 + node.hoverAmt * 0.25) * haloPulse);
        node.haloMat.opacity = node.opacityAmt * (isHovered || isSelected ? 0.92 : 0.68);
      }
    }

    // Faint constellation outlines adjust gently with active star selection
    const selectedConstellationId = this.selectedStarId
      ? this.starNodeById.get(this.selectedStarId)?.star.constellation ?? null
      : null;
    for (let i = 0; i < this.constellationOutlines.length; i++) {
      const outline = this.constellationOutlines[i];
      const targetOutlineOp = !hasSelection
        ? 0.14
        : outline.constellationId === selectedConstellationId
          ? 0.2
          : 0.05;
      outline.material.opacity += (targetOutlineOp - outline.material.opacity) * Math.min(1, dt * 8);
    }

    // Project constellation names & subtitles in screen space, fading with look-angle alignment
    if (constellationLabelRefs && viewportW > 0 && viewportH > 0) {
      camera.getWorldDirection(this.camForwardVec);
      for (let i = 0; i < this.constellationAnchors.length; i++) {
        const anchor = this.constellationAnchors[i];
        const el = constellationLabelRefs[anchor.def.id];
        if (!el) continue;

        const dot = this.camForwardVec.dot(anchor.centerDir);
        if (dot <= 0.5) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        this.projVec.copy(anchor.labelPos).project(camera);
        if (this.projVec.z > 1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = (this.projVec.x * 0.5 + 0.5) * viewportW;
        const sy = (-this.projVec.y * 0.5 + 0.5) * viewportH;
        let fade = THREE.MathUtils.clamp((dot - 0.5) / 0.3, 0, 1);
        if (hasSelection && anchor.def.id !== selectedConstellationId) {
          fade *= 0.14;
        }

        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = fade.toFixed(3);
        el.style.pointerEvents = fade > 0.32 ? 'auto' : 'none';
      }
    }

    // Project hovered star label via DOM ref (hide when already expanded in detail card)
    if (hoverLabelEl) {
      const hovNode =
        this.hoveredStarId && this.hoveredStarId !== this.selectedStarId
          ? this.starNodeById.get(this.hoveredStarId)
          : null;
      if (hovNode && viewportW > 0 && viewportH > 0) {
        this.projVec.copy(hovNode.worldPos).project(camera);
        if (this.projVec.z <= 1) {
          const sx = (this.projVec.x * 0.5 + 0.5) * viewportW;
          const sy = (-this.projVec.y * 0.5 + 0.5) * viewportH;
          hoverLabelEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy - 26).toFixed(1)}px, 0) translate(-50%, -100%)`;
          hoverLabelEl.style.opacity = '1';
        } else {
          hoverLabelEl.style.opacity = '0';
        }
      } else {
        hoverLabelEl.style.opacity = '0';
      }
    }

    return {
      renderScene: this.skyScene,
      fadeOpacity: this.fadeOpacity,
      phase: 'sky',
      justExited: false,
    };
  }

  private stepShootingStars(dt: number): void {
    for (let i = 0; i < this.shootingStars.length; i++) {
      const s = this.shootingStars[i];
      if (!s.active) {
        s.cooldownSec -= dt;
        if (s.cooldownSec <= 0) {
          s.active = true;
          s.lifeSec = 0;
          s.durationSec = 0.9 + ((i * 0.27) % 0.5);
          const startYaw = (performance.now() * 0.0007 + i * 2.1) % (Math.PI * 2);
          const startPitch = 0.24 + ((i * 0.17) % 0.45);
          s.origin.copy(sphericalDir(startYaw, startPitch, 56));
          const tangentYaw = startYaw + 0.35;
          const endPt = sphericalDir(tangentYaw, startPitch - 0.24, 56);
          s.dir.copy(endPt).sub(s.origin).normalize();
          s.line.visible = true;
        }
        continue;
      }

      s.lifeSec += dt;
      const p = s.lifeSec / s.durationSec;
      if (p >= 1) {
        s.active = false;
        s.line.visible = false;
        s.cooldownSec = 3.0 + i * 1.9;
        continue;
      }

      const travel = s.lifeSec * s.speed;
      this.shootHeadVec.copy(s.origin).addScaledVector(s.dir, travel);
      this.shootTailVec.copy(s.origin).addScaledVector(s.dir, Math.max(0, travel - s.tailLen));
      s.positions[0] = this.shootTailVec.x;
      s.positions[1] = this.shootTailVec.y;
      s.positions[2] = this.shootTailVec.z;
      s.positions[3] = this.shootHeadVec.x;
      s.positions[4] = this.shootHeadVec.y;
      s.positions[5] = this.shootHeadVec.z;
      s.geometry.attributes.position.needsUpdate = true;
      s.material.opacity = Math.sin(p * Math.PI) * 0.55;
    }
  }

  private applySkyCameraLook(camera: THREE.PerspectiveCamera): void {
    const cosP = Math.cos(this.pitch);
    this.lookDir.set(
      Math.sin(this.yaw) * cosP,
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * cosP
    );
    camera.position.set(0, 0, 0);
    camera.lookAt(this.lookDir);
  }

  private mountSky(camera: THREE.PerspectiveCamera): void {
    this.disposeSky();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#03050a');

    // Generated globe panorama (mountains + aurora + cosmos)
    const domeGeo = new THREE.SphereGeometry(96, 48, 32);
    const domeMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#c8d4eb'),
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    domeMesh.renderOrder = 0;
    scene.add(domeMesh);
    this.skyDomeGeo = domeGeo;
    this.skyDomeMat = domeMat;

    const texLoader = new THREE.TextureLoader();
    texLoader.load(
      '/globe/sky.webp',
      (tex) => {
        if (this.skyScene !== scene) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        domeMat.map = tex;
        domeMat.opacity = 0.85;
        domeMat.needsUpdate = true;
        this.skyDomeTex = tex;
      },
      undefined,
      () => {
        // Fallback smoothly to procedural star sky
      }
    );

    const bg = createBackgroundSkyPoints(this.isMobile);
    bg.material.uniforms.uReducedMotion.value = this.reducedMotion ? 1 : 0;
    bg.points.renderOrder = 1;
    scene.add(bg.points);

    this.addCelestialDecor(scene);

    const smallTex = createRoundedStarTexture(false);
    const heroTex = createRoundedStarTexture(true);
    const certHaloTex = createCertificationHaloTexture();
    const hitGeo = new THREE.SphereGeometry(1.65, 10, 8);
    const hitMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    const catalog = getConstellationCatalog();
    const nodes: StarVisualNode[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const nodeMap = new Map<string, StarVisualNode>();

    catalog.stars.forEach((star, idx) => {
      const baseColor =
        star.type === 'certification'
          ? new THREE.Color('#ffe085')
          : new THREE.Color(star.constellationColor).lerp(new THREE.Color('#ffffff'), 0.56);

      const spriteMat = new THREE.SpriteMaterial({
        map: star.type === 'skill' ? smallTex : heroTex,
        color: baseColor,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const sprite = new THREE.Sprite(spriteMat);
      sprite.renderOrder = 3;
      const worldPos = new THREE.Vector3(star.pos[0], star.pos[1], star.pos[2]);
      sprite.position.copy(worldPos);
      const baseScale = STAR_BASE_SCALE[star.type] ?? 1.6;
      sprite.scale.setScalar(baseScale);
      scene.add(sprite);

      let haloSprite: THREE.Sprite | null = null;
      let haloMat: THREE.SpriteMaterial | null = null;
      if (star.type === 'certification') {
        haloMat = new THREE.SpriteMaterial({
          map: certHaloTex,
          transparent: true,
          opacity: 0.68,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        haloSprite = new THREE.Sprite(haloMat);
        haloSprite.renderOrder = 2;
        haloSprite.position.copy(worldPos);
        haloSprite.scale.setScalar(baseScale * 1.85);
        scene.add(haloSprite);
      }

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.copy(worldPos);
      hitMesh.userData.starId = star.id;
      scene.add(hitMesh);

      const node: StarVisualNode = {
        star,
        sprite,
        spriteMat,
        haloSprite,
        haloMat,
        hitMesh,
        baseScale,
        hoverAmt: 0,
        opacityAmt: 1,
        twinklePhase: (idx * 1.73) % (Math.PI * 2),
        twinkleSpeed: 1.4 + ((idx * 0.37) % 1.3),
        worldPos,
      };
      nodes.push(node);
      hitMeshes.push(hitMesh);
      nodeMap.set(star.id, node);
    });

    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('debug') === 'stars'
    ) {
      logConstellationDebugPositions();
    }

    this.skyScene = scene;
    this.bgSky = bg;
    this.starRoundTexSmall = smallTex;
    this.starRoundTexHero = heroTex;
    this.starCertHaloTex = certHaloTex;
    this.sharedHitGeo = hitGeo;
    this.sharedHitMat = hitMat;
    this.starNodes = nodes;
    this.hitMeshes = hitMeshes;
    this.starNodeById = nodeMap;

    // Build faint constellation outlines (nearest-neighbor chains) & sky label anchors
    const starsByConstellation = new Map<string, PlacedStar[]>();
    for (const star of catalog.stars) {
      const list = starsByConstellation.get(star.constellation) ?? [];
      list.push(star);
      starsByConstellation.set(star.constellation, list);
    }

    const anchors: ConstellationAnchor[] = [];
    const outlines: ConstellationOutline[] = [];

    for (const c of catalog.constellations) {
      const centerRaw = catalog.constellationCenters.get(c.id);
      if (centerRaw) {
        const centerDir = new THREE.Vector3(centerRaw[0], centerRaw[1], centerRaw[2]).normalize();
        const labelPos = centerDir.clone().multiplyScalar(28);
        labelPos.y += 2.35;
        labelPos.normalize().multiplyScalar(28);
        anchors.push({ def: c, centerDir, labelPos });
      }

      const group = starsByConstellation.get(c.id);
      if (!group || group.length < 2) continue;

      const remaining = [...group];
      const chain: THREE.Vector3[] = [];
      let current = remaining.shift()!;
      chain.push(new THREE.Vector3(current.pos[0], current.pos[1], current.pos[2]));

      while (remaining.length > 0) {
        let bestIdx = 0;
        let bestDistSq = Infinity;
        for (let i = 0; i < remaining.length; i++) {
          const cand = remaining[i];
          const dx = cand.pos[0] - current.pos[0];
          const dy = cand.pos[1] - current.pos[1];
          const dz = cand.pos[2] - current.pos[2];
          const dSq = dx * dx + dy * dy + dz * dz;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestIdx = i;
          }
        }
        current = remaining.splice(bestIdx, 1)[0];
        chain.push(new THREE.Vector3(current.pos[0], current.pos[1], current.pos[2]));
      }

      const geometry = new THREE.BufferGeometry().setFromPoints(chain);
      const material = new THREE.LineBasicMaterial({
        color: new THREE.Color(c.color).lerp(new THREE.Color('#ffffff'), 0.3),
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      });
      const line = new THREE.Line(geometry, material);
      line.renderOrder = 1;
      scene.add(line);
      outlines.push({ constellationId: c.id, geometry, material, line });
    }

    this.constellationAnchors = anchors;
    this.constellationOutlines = outlines;

    camera.fov = SKY_FOV;
    camera.near = SKY_NEAR;
    camera.far = SKY_FAR;
    camera.updateProjectionMatrix();
    this.applySkyCameraLook(camera);
  }

  private addCelestialDecor(scene: THREE.Scene): void {
    // 1. Distant ringed golden-ochre gas planet (upper-left sky)
    const ringedGroup = new THREE.Group();
    ringedGroup.position.copy(sphericalDir(-1.18, 0.36, 68));
    const satGeo = new THREE.SphereGeometry(2.15, 28, 20);
    const satTex = createPlanetTexture('#8b7556', '#bfa57c', '#181410');
    const satMat = new THREE.MeshBasicMaterial({ map: satTex });
    const satMesh = new THREE.Mesh(satGeo, satMat);
    satMesh.renderOrder = 1;
    ringedGroup.add(satMesh);

    const ringGeo = new THREE.RingGeometry(2.85, 5.1, 48);
    const ringTex = createPlanetRingTexture();
    const ringMat = new THREE.MeshBasicMaterial({
      map: ringTex,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.38;
    ringMesh.rotation.y = 0.25;
    ringMesh.renderOrder = 1;
    ringedGroup.add(ringMesh);
    scene.add(ringedGroup);

    this.decorGeos.push(satGeo, ringGeo);
    this.decorMats.push(satMat, ringMat);
    this.decorTexs.push(satTex, ringTex);
    this.decorMeshes.push({ obj: satMesh, spinSpeed: 0.04 });

    // 2. Distant ice-blue planet (rear-right sky)
    const iceGeo = new THREE.SphereGeometry(1.5, 24, 18);
    const iceTex = createPlanetTexture('#4a698e', '#7fa6cf', '#0a1019');
    const iceMat = new THREE.MeshBasicMaterial({ map: iceTex });
    const iceMesh = new THREE.Mesh(iceGeo, iceMat);
    iceMesh.position.copy(sphericalDir(2.24, 0.26, 72));
    iceMesh.renderOrder = 1;
    scene.add(iceMesh);
    this.decorGeos.push(iceGeo);
    this.decorMats.push(iceMat);
    this.decorTexs.push(iceTex);
    this.decorMeshes.push({ obj: iceMesh, spinSpeed: -0.03 });

    // 3. Distant warm amber-terracotta moon near aurora horizon (front-right sky)
    const moonGeo = new THREE.SphereGeometry(1.05, 22, 16);
    const moonTex = createPlanetTexture('#88543d', '#ba7f5c', '#130b08');
    const moonMat = new THREE.MeshBasicMaterial({ map: moonTex });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    moonMesh.position.copy(sphericalDir(0.56, -0.05, 64));
    moonMesh.renderOrder = 1;
    scene.add(moonMesh);
    this.decorGeos.push(moonGeo);
    this.decorMats.push(moonMat);
    this.decorTexs.push(moonTex);
    this.decorMeshes.push({ obj: moonMesh, spinSpeed: 0.025 });

    // 4. Subtle shooting star pool (disabled under prefers-reduced-motion)
    for (let i = 0; i < 3; i++) {
      const positions = new Float32Array(6);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = new THREE.LineBasicMaterial({
        color: i === 1 ? '#d8e9ff' : '#fff3db',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const line = new THREE.Line(geometry, material);
      line.visible = false;
      line.renderOrder = 1;
      scene.add(line);
      this.shootingStars.push({
        line,
        geometry,
        material,
        positions,
        origin: new THREE.Vector3(),
        dir: new THREE.Vector3(1, -0.3, 0),
        speed: 22 + i * 4,
        tailLen: 4.5 + i * 1.1,
        lifeSec: 0,
        durationSec: 1.0,
        cooldownSec: 1.4 + i * 2.2,
        active: false,
      });
    }
  }

  private restoreDeskCamera(camera: THREE.PerspectiveCamera, deskTarget: THREE.Vector3): void {
    if (!this.savedDeskCamera) return;
    camera.position.copy(this.savedDeskCamera.position);
    camera.fov = this.savedDeskCamera.fov;
    camera.near = this.savedDeskCamera.near;
    camera.far = this.savedDeskCamera.far;
    camera.updateProjectionMatrix();
    deskTarget.copy(this.savedDeskCamera.target);
    camera.lookAt(deskTarget);
    this.savedDeskCamera = null;
  }

  disposeSky(): void {
    this.clearActiveLines();
    this.litPrimaryIds.clear();
    this.litSecondaryIds.clear();

    for (const outline of this.constellationOutlines) {
      this.skyScene?.remove(outline.line);
      outline.geometry.dispose();
      outline.material.dispose();
    }
    this.constellationOutlines = [];
    this.constellationAnchors = [];

    if (this.bgSky) {
      this.bgSky.geometry.dispose();
      this.bgSky.material.dispose();
      this.bgSky = null;
    }
    if (this.skyDomeGeo) {
      this.skyDomeGeo.dispose();
      this.skyDomeGeo = null;
    }
    if (this.skyDomeMat) {
      this.skyDomeMat.dispose();
      this.skyDomeMat = null;
    }
    if (this.skyDomeTex) {
      this.skyDomeTex.dispose();
      this.skyDomeTex = null;
    }

    for (const g of this.decorGeos) g.dispose();
    for (const m of this.decorMats) m.dispose();
    for (const t of this.decorTexs) t.dispose();
    this.decorGeos = [];
    this.decorMats = [];
    this.decorTexs = [];
    this.decorMeshes = [];

    for (const s of this.shootingStars) {
      s.geometry.dispose();
      s.material.dispose();
    }
    this.shootingStars = [];

    for (const node of this.starNodes) {
      node.spriteMat.dispose();
      node.haloMat?.dispose();
    }
    this.starNodes = [];
    this.hitMeshes = [];
    this.starNodeById.clear();

    if (this.starRoundTexSmall) {
      this.starRoundTexSmall.dispose();
      this.starRoundTexSmall = null;
    }
    if (this.starRoundTexHero) {
      this.starRoundTexHero.dispose();
      this.starRoundTexHero = null;
    }
    if (this.starCertHaloTex) {
      this.starCertHaloTex.dispose();
      this.starCertHaloTex = null;
    }
    if (this.sharedHitGeo) {
      this.sharedHitGeo.dispose();
      this.sharedHitGeo = null;
    }
    if (this.sharedHitMat) {
      this.sharedHitMat.dispose();
      this.sharedHitMat = null;
    }
    this.skyScene = null;
  }

  dispose(): void {
    this.disposeSky();
    this.savedDeskCamera = null;
    this.phase = 'closed';
  }
}
