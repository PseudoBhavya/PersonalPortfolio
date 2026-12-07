import rawData from '../../public/globe/constellations.json';

export type StarType = 'skill' | 'project' | 'achievement' | 'certification';

export interface ConstellationDef {
  id: string;
  name: string;
  subtitle: string;
  color: string;
}

export interface StarRawDef {
  id: string;
  type: StarType;
  label: string;
  constellation: string;
  description: string;
  links: string[];
  issuer?: string;
  year?: string;
  date?: string;
  hours?: number;
  image?: string;
  verifyUrl?: string;
  position?: [number, number, number];
}

export interface ConstellationJsonRoot {
  constellations: ConstellationDef[];
  stars: StarRawDef[];
}

export interface PlacedStar extends StarRawDef {
  pos: [number, number, number];
  linkSet: string[];
  constellationColor: string;
  constellationName: string;
}

export interface ConstellationCatalog {
  constellations: ConstellationDef[];
  stars: PlacedStar[];
  starById: Map<string, PlacedStar>;
  constellationById: Map<string, ConstellationDef>;
  constellationCenters: Map<string, [number, number, number]>;
}

const SKY_RADIUS = 28;
const MIN_STAR_SPACING = 4.35;

const CONSTELLATION_ANCHORS: Record<string, { yaw: number; pitch: number }> = {
  builder: { yaw: 0.0, pitch: 0.14 },
  workshop: { yaw: -0.78, pitch: 0.24 },
  engine: { yaw: 0.84, pitch: 0.12 },
  oracle: { yaw: 0.36, pitch: 0.56 },
  artist: { yaw: -1.62, pitch: -0.06 },
  operator: { yaw: 1.78, pitch: 0.22 },
  captain: { yaw: -2.68, pitch: 0.18 },
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sphericalToCartesian(yaw: number, pitch: number, radius: number): [number, number, number] {
  const cosP = Math.cos(pitch);
  const x = Math.sin(yaw) * cosP * radius;
  const y = Math.sin(pitch) * radius;
  const z = -Math.cos(yaw) * cosP * radius;
  return [x, y, z];
}

function normalizeToRadius(v: [number, number, number], radius: number): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [(v[0] / len) * radius, (v[1] / len) * radius, (v[2] / len) * radius];
}

function distance3(a: [number, number, number], b: [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function buildCatalog(): ConstellationCatalog {
  const parsed = rawData as ConstellationJsonRoot;
  const constellations = parsed.constellations ?? [];
  const rawStars = parsed.stars ?? [];

  const constellationById = new Map<string, ConstellationDef>();
  const anchorByConstellation = new Map<string, { yaw: number; pitch: number }>();

  constellations.forEach((c, idx) => {
    constellationById.set(c.id, c);
    if (CONSTELLATION_ANCHORS[c.id]) {
      anchorByConstellation.set(c.id, CONSTELLATION_ANCHORS[c.id]);
    } else {
      const yaw = -Math.PI + (idx / Math.max(constellations.length, 1)) * Math.PI * 2;
      anchorByConstellation.set(c.id, { yaw, pitch: 0.15 });
    }
  });

  const coordsMap = new Map<string, [number, number, number]>();
  const hasExplicitPos = new Set<string>();

  for (const star of rawStars) {
    if (Array.isArray(star.position) && star.position.length === 3) {
      coordsMap.set(star.id, [star.position[0], star.position[1], star.position[2]]);
      hasExplicitPos.add(star.id);
      continue;
    }

    const anchor = anchorByConstellation.get(star.constellation) ?? { yaw: 0, pitch: 0.1 };
    const rand = mulberry32(hashString(star.id));
    const angle = rand() * Math.PI * 2;
    const dist = 0.08 + rand() * 0.27;
    const yaw = anchor.yaw + Math.cos(angle) * dist * 1.15;
    const pitch = Math.max(-0.78, Math.min(0.84, anchor.pitch + Math.sin(angle) * dist * 0.85));
    const radius = SKY_RADIUS + (rand() - 0.5) * 2.8;
    coordsMap.set(star.id, sphericalToCartesian(yaw, pitch, radius));
  }

  // Deterministic spacing relaxation so auto-placed stars never collide visually
  const autoIds = rawStars.filter((s) => !hasExplicitPos.has(s.id)).map((s) => s.id);
  for (let pass = 0; pass < 24; pass++) {
    for (let i = 0; i < autoIds.length; i++) {
      const idA = autoIds[i];
      const pA = coordsMap.get(idA)!;
      for (let j = i + 1; j < autoIds.length; j++) {
        const idB = autoIds[j];
        const pB = coordsMap.get(idB)!;
        const d = distance3(pA, pB);
        if (d < MIN_STAR_SPACING) {
          const push = (MIN_STAR_SPACING - d) * 0.55;
          const dx = pA[0] - pB[0] || 0.1;
          const dy = pA[1] - pB[1] || 0.07;
          const dz = pA[2] - pB[2] || -0.1;
          const norm = Math.hypot(dx, dy, dz) || 1;
          const nextA = normalizeToRadius(
            [pA[0] + (dx / norm) * push, pA[1] + (dy / norm) * push, pA[2] + (dz / norm) * push],
            Math.hypot(pA[0], pA[1], pA[2]) || SKY_RADIUS
          );
          const nextB = normalizeToRadius(
            [pB[0] - (dx / norm) * push, pB[1] - (dy / norm) * push, pB[2] - (dz / norm) * push],
            Math.hypot(pB[0], pB[1], pB[2]) || SKY_RADIUS
          );
          pA[0] = nextA[0];
          pA[1] = nextA[1];
          pA[2] = nextA[2];
          pB[0] = nextB[0];
          pB[1] = nextB[1];
          pB[2] = nextB[2];
        }
      }
    }
  }

  // Build deduplicated bidirectional links
  const validIds = new Set(rawStars.map((s) => s.id));
  const linkSets = new Map<string, Set<string>>();
  for (const s of rawStars) {
    linkSets.set(s.id, new Set());
  }
  for (const s of rawStars) {
    for (const target of s.links ?? []) {
      if (target !== s.id && validIds.has(target)) {
        linkSets.get(s.id)!.add(target);
        linkSets.get(target)!.add(s.id);
      }
    }
  }

  const stars: PlacedStar[] = rawStars.map((s) => {
    const cDef = constellationById.get(s.constellation);
    return {
      ...s,
      pos: coordsMap.get(s.id) ?? [0, 0, -SKY_RADIUS],
      linkSet: Array.from(linkSets.get(s.id) ?? []),
      constellationColor: cDef?.color ?? '#ffffff',
      constellationName: cDef?.name ?? s.constellation,
    };
  });

  const starById = new Map<string, PlacedStar>();
  stars.forEach((s) => starById.set(s.id, s));

  const constellationCenters = new Map<string, [number, number, number]>();
  for (const c of constellations) {
    const groupStars = stars.filter((s) => s.constellation === c.id);
    if (groupStars.length === 0) {
      const a = anchorByConstellation.get(c.id) ?? { yaw: 0, pitch: 0.1 };
      constellationCenters.set(c.id, sphericalToCartesian(a.yaw, a.pitch, SKY_RADIUS));
    } else {
      let sx = 0;
      let sy = 0;
      let sz = 0;
      for (const gs of groupStars) {
        sx += gs.pos[0];
        sy += gs.pos[1];
        sz += gs.pos[2];
      }
      const n = groupStars.length;
      constellationCenters.set(
        c.id,
        normalizeToRadius([sx / n, sy / n, sz / n], SKY_RADIUS)
      );
    }
  }

  return {
    constellations,
    stars,
    starById,
    constellationById,
    constellationCenters,
  };
}

let cachedCatalog: ConstellationCatalog | null = null;

export function getConstellationCatalog(): ConstellationCatalog {
  if (!cachedCatalog) {
    cachedCatalog = buildCatalog();
  }
  return cachedCatalog;
}

/** Debug utility for reading computed [x, y, z] coordinates to paste into constellations.json */
export function logConstellationDebugPositions(): Record<string, [number, number, number]> {
  const catalog = getConstellationCatalog();
  const out: Record<string, [number, number, number]> = {};
  for (const star of catalog.stars) {
    out[star.id] = [
      Number(star.pos[0].toFixed(2)),
      Number(star.pos[1].toFixed(2)),
      Number(star.pos[2].toFixed(2)),
    ];
  }
  console.table(out);
  return out;
}
