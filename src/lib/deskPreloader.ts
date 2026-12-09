'use client';

import { useSyncExternalStore } from 'react';
import * as THREE from 'three';
import {
  DESK_3D_OBJECTS,
  ROOM_MODEL_URL,
  TABLE_MODEL_URL,
} from '@/components/desk/deskSceneConfig';

const MODEL_TIMEOUT_MS = 10_000;

export interface PreloadAssetSpec {
  url: string;
  kind: 'glb' | 'image';
  estimatedBytes: number;
  criticalDesk: boolean;
}

const GLB_ESTIMATES: Record<string, number> = {
  '/models/desk/room.glb': 13_500,
  '/models/desk/table.glb': 1_850_000,
  '/models/desk/sony_bravia_xr-77a80l_oled_tv.glb': 29_700_000,
  '/models/desk/laptop.glb': 1_450_000,
  '/models/desk/headphones_on_stand.glb': 705_000,
  '/models/desk/logitech_keyboard_low_poly.glb': 95_000,
  '/models/desk/logitech_audio_speaker.glb': 395_000,
  '/models/rubiks_cube.glb': 1_750_000,
  '/models/desk/globe.glb': 2_850_000,
  '/models/desk/controller.glb': 6_400_000,
  '/models/desk/notebook.glb': 185_000,
  '/models/desk/phone.glb': 6_500_000,
  '/models/desk/echo.glb': 880_000,
  '/models/desk/mouse_logitech_g203.glb': 4_550_000,
  '/models/pink_panther.glb': 2_220_000,
  '/models/crystal_ball.glb': 115_000,
  '/models/basketball_hoop.glb': 125_000,
};

const SECONDARY_IMAGES: PreloadAssetSpec[] = [
  { url: '/images/basketball-bg.jpg', kind: 'image', estimatedBytes: 180_000, criticalDesk: false },
  { url: '/images/rubiks-bg.jpg', kind: 'image', estimatedBytes: 160_000, criticalDesk: false },
  { url: '/images/projects/devdebug-ai.png', kind: 'image', estimatedBytes: 240_000, criticalDesk: false },
  { url: '/images/projects/gravitas-ai.png', kind: 'image', estimatedBytes: 240_000, criticalDesk: false },
  { url: '/images/projects/dilse-tadka.png', kind: 'image', estimatedBytes: 240_000, criticalDesk: false },
  { url: '/images/projects/sorted.png', kind: 'image', estimatedBytes: 240_000, criticalDesk: false },
  { url: '/images/projects/nexus-bridge.png', kind: 'image', estimatedBytes: 240_000, criticalDesk: false },
  { url: '/images/projects/cubesnap.png', kind: 'image', estimatedBytes: 240_000, criticalDesk: false },
];

const CORE_DESK_URLS: string[] = Array.from(
  new Set([ROOM_MODEL_URL, TABLE_MODEL_URL, ...DESK_3D_OBJECTS.map((o) => o.modelUrl)])
);

const ASSET_MANIFEST: PreloadAssetSpec[] = [
  ...CORE_DESK_URLS.map((url) => ({
    url,
    kind: 'glb' as const,
    estimatedBytes: GLB_ESTIMATES[url] ?? 500_000,
    criticalDesk: true,
  })),
  {
    url: '/models/pink_panther.glb',
    kind: 'glb',
    estimatedBytes: GLB_ESTIMATES['/models/pink_panther.glb'],
    criticalDesk: false,
  },
  {
    url: '/models/crystal_ball.glb',
    kind: 'glb',
    estimatedBytes: GLB_ESTIMATES['/models/crystal_ball.glb'],
    criticalDesk: false,
  },
  {
    url: '/models/basketball_hoop.glb',
    kind: 'glb',
    estimatedBytes: GLB_ESTIMATES['/models/basketball_hoop.glb'],
    criticalDesk: false,
  },
  ...SECONDARY_IMAGES,
];

interface AssetRuntime {
  loaded: number;
  total: number;
  done: boolean;
  failed: boolean;
  fromHttpCache: boolean;
  criticalDesk: boolean;
}

export interface DeskProgressSnapshot {
  progress: number;
  loaded: number;
  total: number;
  active: boolean;
  deskReady: boolean;
  allCached: boolean;
  failedUrls: string[];
}

const runtimeMap = new Map<string, AssetRuntime>();
const listeners = new Set<() => void>();
let started = false;
let enteredDeskOnce = false;
let cachedSnapshot: DeskProgressSnapshot = {
  progress: 0,
  loaded: 0,
  total: 1,
  active: false,
  deskReady: false,
  allCached: false,
  failedUrls: [],
};

function recomputeSnapshot() {
  let loaded = 0;
  let total = 0;
  let allDone = runtimeMap.size > 0;
  let deskReady = runtimeMap.size > 0;
  let everyFromHttpCache = runtimeMap.size > 0;
  const failedUrls: string[] = [];

  for (const [url, item] of runtimeMap.entries()) {
    loaded += item.done ? item.total : Math.min(item.loaded, item.total);
    total += item.total;
    if (!item.done) {
      allDone = false;
      if (item.criticalDesk) deskReady = false;
    }
    if (item.failed) {
      failedUrls.push(url);
    }
    if (!item.done || !item.fromHttpCache) {
      everyFromHttpCache = false;
    }
  }

  const safeTotal = Math.max(1, total);
  const pct = allDone ? 100 : Math.min(99.9, (loaded / safeTotal) * 100);

  cachedSnapshot = {
    progress: pct,
    loaded,
    total: safeTotal,
    active: started && !allDone,
    deskReady,
    allCached: enteredDeskOnce || (deskReady && everyFromHttpCache),
    failedUrls,
  };
}

let notifyTimer: number | null = null;
let lastNotifyTime = 0;
const NOTIFY_THROTTLE_MS = 65;

function notifyImmediate() {
  if (notifyTimer !== null) {
    window.clearTimeout(notifyTimer);
    notifyTimer = null;
  }
  lastNotifyTime = performance.now();
  recomputeSnapshot();
  listeners.forEach((cb) => cb());
}

/**
 * Coalesces high-frequency stream chunk updates (~15Hz) so BallPitLoader's 60fps
 * physics canvas never stalls from hundreds of React re-renders between 17% and 72%.
 */
function scheduleNotify(forceImmediate = false) {
  if (forceImmediate) {
    notifyImmediate();
    return;
  }
  const elapsed = performance.now() - lastNotifyTime;
  if (elapsed >= NOTIFY_THROTTLE_MS) {
    notifyImmediate();
    return;
  }
  if (notifyTimer === null) {
    notifyTimer = window.setTimeout(() => {
      notifyTimer = null;
      notifyImmediate();
    }, NOTIFY_THROTTLE_MS - elapsed);
  }
}

function checkUrlServedFromHttpCache(url: string): boolean {
  if (typeof performance === 'undefined') return false;
  try {
    const absUrl = new URL(url, window.location.origin).href;
    const entries = performance.getEntriesByName(absUrl) as PerformanceResourceTiming[];
    const last = entries[entries.length - 1];
    if (!last) return false;
    return last.transferSize === 0 && last.decodedBodySize > 0;
  } catch {
    return false;
  }
}

async function fetchAssetWithTimeout(spec: PreloadAssetSpec) {
  const item = runtimeMap.get(spec.url);
  if (!item || item.done) return;

  // Already warmed inside Three.js Cache?
  if (spec.kind === 'glb' && THREE.Cache.get(`file:${spec.url}`) !== undefined) {
    item.loaded = item.total;
    item.done = true;
    item.fromHttpCache = true;
    scheduleNotify(true);
    return;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, MODEL_TIMEOUT_MS);

  try {
    const res = await fetch(spec.url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const headerLen = Number(res.headers.get('content-length') || 0);
    if (headerLen > 0) {
      item.total = headerLen;
    }

    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          item.loaded = received;
          if (received > item.total) {
            item.total = received;
          }
          scheduleNotify(false);
        }
      }

      if (spec.kind === 'glb') {
        const merged = new Uint8Array(received);
        let offset = 0;
        for (const chunk of chunks) {
          merged.set(chunk, offset);
          offset += chunk.byteLength;
        }
        THREE.Cache.enabled = true;
        THREE.Cache.add(`file:${spec.url}`, merged.buffer);
      }

      item.total = Math.max(item.total, received);
      item.loaded = item.total;
    } else {
      const buf = await res.arrayBuffer();
      if (spec.kind === 'glb') {
        THREE.Cache.enabled = true;
        THREE.Cache.add(`file:${spec.url}`, buf);
      }
      item.total = Math.max(item.total, buf.byteLength);
      item.loaded = item.total;
    }

    item.fromHttpCache = checkUrlServedFromHttpCache(spec.url);
    item.done = true;
    scheduleNotify(true);
  } catch (err) {
    console.warn(`[deskPreloader] Skipped/timed out asset: ${spec.url}`, err);
    item.failed = true;
    item.done = true;
    item.loaded = item.total;
    scheduleNotify(true);
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Starts downloading and caching all 3D desk GLBs and supporting panel assets.
 * Safe to invoke on Hero mount and DeskWorkspace mount (runs once per session).
 */
export function startDeskPreload(): void {
  if (typeof window === 'undefined' || started) return;
  started = true;
  THREE.Cache.enabled = true;

  for (const spec of ASSET_MANIFEST) {
    runtimeMap.set(spec.url, {
      loaded: 0,
      total: spec.estimatedBytes,
      done: false,
      failed: false,
      fromHttpCache: false,
      criticalDesk: spec.criticalDesk,
    });
  }
  scheduleNotify(true);

  // Queue downloads with bounded concurrency (4 workers, criticalDesk assets prioritized)
  // so main-thread decoding & network buffers don't cause FPS drops mid-load.
  const queue = [...ASSET_MANIFEST].sort((a, b) => Number(b.criticalDesk) - Number(a.criticalDesk));
  let cursor = 0;
  const worker = async () => {
    while (cursor < queue.length) {
      const next = queue[cursor++];
      await fetchAssetWithTimeout(next);
    }
  };
  const CONCURRENCY = 4;
  for (let i = 0; i < CONCURRENCY; i++) {
    void worker();
  }
}

/**
 * Marks that the user has already entered the 3D desk workspace once in this session
 * so returning via Back -> Welcome skips the ball-pit loader immediately.
 */
export function markDeskEnteredOnce(): void {
  enteredDeskOnce = true;
  scheduleNotify(true);
}

export function getDeskProgressSnapshot(): DeskProgressSnapshot {
  return cachedSnapshot;
}

const SERVER_FALLBACK_SNAPSHOT: DeskProgressSnapshot = {
  progress: 0,
  loaded: 0,
  total: 1,
  active: false,
  deskReady: false,
  allCached: false,
  failedUrls: [],
};

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * React hook providing real byte-level download progress for desk GLBs and textures.
 */
export function useProgress(): DeskProgressSnapshot {
  return useSyncExternalStore(
    subscribe,
    getDeskProgressSnapshot,
    () => SERVER_FALLBACK_SNAPSHOT
  );
}
