import * as THREE from 'three';
import {
  TV_CONFIG,
  TV_PROJECT_CHANNELS,
  GITHUB_CHANNEL_NUMBER,
  TOTAL_TV_CHANNELS,
  type TvGitHubRepoEntry,
  type TvProjectChannel,
} from '@/data/channels';

export type TvDisplayMode = 'boot' | 'channel' | 'teletext' | 'guide' | 'idle' | 'live';

export interface TvUiSnapshot {
  channelNumber: number;
  mode: TvDisplayMode;
  osdText: string;
  osdVisible: boolean;
  project: TvProjectChannel | null;
  repos: TvGitHubRepoEntry[];
  teletextSelectedIdx: number;
  teletextPage: number;
  teletextTotalPages: number;
  guideOpen: boolean;
  guideSelectedIdx: number;
  isPoweredOn: boolean;
  inStatic: boolean;
  liveMode: boolean;
}

const REPOS_PER_PAGE = 6;
const IDLE_TIMEOUT_MS = 8000;
const SCREENSAVER_VIDEO_URL = '/videos/tv-screensaver.webm';
const SCREENSAVER_POSTER_URL = '/images/tv-screensaver-bg.png';

/**
 * Normalizes UVs on Sony Bravia screen mesh (`Object_1_Custom (1)_0`) to exact [0..1]
 * spanning screen left->right (`u`) and bottom->top (`v`) in upright display coordinates.
 */
export function normalizeTvScreenUvs(
  screenMesh: THREE.Mesh,
  tvOuterGroup: THREE.Object3D
): void {
  const geo = screenMesh.geometry;
  const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
  const uvAttr = geo.attributes.uv as THREE.BufferAttribute | undefined;
  if (!posAttr || !uvAttr) return;

  tvOuterGroup.updateMatrixWorld(true);
  const invOuter = new THREE.Matrix4().copy(tvOuterGroup.matrixWorld).invert();
  const toOuter = new THREE.Matrix4().multiplyMatrices(invOuter, screenMesh.matrixWorld);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const v = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i).applyMatrix4(toOuter);
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  }

  const spanX = Math.max(maxX - minX, 0.0001);
  const spanY = Math.max(maxY - minY, 0.0001);

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i).applyMatrix4(toOuter);
    const u = (v.x - minX) / spanX;
    const w = (v.y - minY) / spanY;
    uvAttr.setXY(i, u, w);
  }
  uvAttr.needsUpdate = true;
}

interface CachedVideoEntry {
  video: HTMLVideoElement;
  texture: THREE.VideoTexture;
  failed: boolean;
}

/**
 * Controller driving Bhavya TV boot screen, channels, VideoTexture neighbor preloading,
 * canvas-based GitHub Teletext & Guide, 8-second DVD screensaver + corner confetti, and Live Mode.
 */
export class BhavyaTvController {
  private readonly screenMesh: THREE.Mesh;
  private readonly screenMat: THREE.MeshStandardMaterial;
  private readonly onUiChange: (snap: TvUiSnapshot) => void;

  private channelNumber = 1;
  private guideOpen = false;
  private guideSelectedIdx = 0;
  private teletextSelectedIdx = 0;
  private teletextPage = 0;
  private repos: TvGitHubRepoEntry[] = TV_CONFIG.fallbackRepos;

  private osdText = '';
  private osdVisible = false;
  private osdTimer: number | null = null;

  private reducedMotion = false;
  private isMobile = false;
  private powerTimer: number | null = null;
  private bootTimer: number | null = null;
  private isPoweredOn = false;
  private inBootScreen = false;
  private inStatic = false;
  private staticUntil = 0;
  private liveMode = false;
  private hasUserInteracted = false;

  // Idle animated video screensaver state ("@pseudoBhavya" Bikini Bottom loop)
  private lastActivityMs = performance.now();
  private inIdleScreensaver = false;
  private screensaverVideo: HTMLVideoElement | null = null;
  private screensaverTex: THREE.VideoTexture | null = null;
  private screensaverVideoReady = false;
  private screensaverVideoFailed = false;
  private screensaverPosterImg: HTMLImageElement | null = null;
  private screensaverPosterReady = false;

  private readonly videoCache = new Map<number, CachedVideoEntry>();

  // Procedural offscreen canvases
  private readonly blackCanvas: HTMLCanvasElement;
  private readonly blackTex: THREE.CanvasTexture;

  private readonly teletextCanvas: HTMLCanvasElement;
  private readonly teletextCtx: CanvasRenderingContext2D;
  private readonly teletextTex: THREE.CanvasTexture;

  private readonly fxCanvas: HTMLCanvasElement;
  private readonly fxCtx: CanvasRenderingContext2D;
  private readonly fxTex: THREE.CanvasTexture;

  private readonly dvdCanvas: HTMLCanvasElement;
  private readonly dvdCtx: CanvasRenderingContext2D;
  private readonly dvdTex: THREE.CanvasTexture;

  constructor(
    screenMesh: THREE.Mesh,
    tvOuterGroup: THREE.Object3D,
    reducedMotion: boolean,
    isMobile: boolean,
    onUiChange: (snap: TvUiSnapshot) => void
  ) {
    this.screenMesh = screenMesh;
    this.reducedMotion = reducedMotion;
    this.isMobile = isMobile;
    this.onUiChange = onUiChange;

    normalizeTvScreenUvs(screenMesh, tvOuterGroup);

    this.blackCanvas = document.createElement('canvas');
    this.blackCanvas.width = 64;
    this.blackCanvas.height = 36;
    const bctx = this.blackCanvas.getContext('2d')!;
    bctx.fillStyle = '#000000';
    bctx.fillRect(0, 0, 64, 36);
    this.blackTex = new THREE.CanvasTexture(this.blackCanvas);
    this.blackTex.colorSpace = THREE.SRGBColorSpace;

    this.teletextCanvas = document.createElement('canvas');
    this.teletextCanvas.width = 1024;
    this.teletextCanvas.height = 576;
    this.teletextCtx = this.teletextCanvas.getContext('2d')!;
    this.teletextTex = new THREE.CanvasTexture(this.teletextCanvas);
    this.teletextTex.colorSpace = THREE.SRGBColorSpace;
    this.teletextTex.minFilter = THREE.LinearFilter;
    this.teletextTex.magFilter = THREE.LinearFilter;

    this.fxCanvas = document.createElement('canvas');
    this.fxCanvas.width = 320;
    this.fxCanvas.height = 180;
    this.fxCtx = this.fxCanvas.getContext('2d')!;
    this.fxTex = new THREE.CanvasTexture(this.fxCanvas);
    this.fxTex.colorSpace = THREE.SRGBColorSpace;
    this.fxTex.minFilter = THREE.NearestFilter;
    this.fxTex.magFilter = THREE.NearestFilter;

    this.dvdCanvas = document.createElement('canvas');
    this.dvdCanvas.width = 960;
    this.dvdCanvas.height = 540;
    this.dvdCtx = this.dvdCanvas.getContext('2d')!;
    this.dvdTex = new THREE.CanvasTexture(this.dvdCanvas);
    this.dvdTex.colorSpace = THREE.SRGBColorSpace;
    this.dvdTex.minFilter = THREE.LinearFilter;
    this.dvdTex.magFilter = THREE.LinearFilter;

    this.screenMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#08080a'),
      map: this.blackTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: this.blackTex,
      emissiveIntensity: 0.96,
      roughness: 0.76,
      metalness: 0.0,
      envMapIntensity: 0.1,
    });
    this.screenMesh.material = this.screenMat;
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) {
      this.inStatic = false;
      this.inIdleScreensaver = false;
      this.pauseScreensaverVideo();
      this.inBootScreen = false;
      this.isPoweredOn = true;
      this.applyActiveTexture();
    }
  }

  setIsMobile(mobile: boolean): void {
    this.isMobile = mobile;
  }

  markUserInteracted(): void {
    this.hasUserInteracted = true;
  }

  recordActivity(): void {
    this.lastActivityMs = performance.now();
    if (this.inIdleScreensaver) {
      this.inIdleScreensaver = false;
      this.pauseScreensaverVideo();
      this.applyActiveTexture();
      this.emitUi();
    }
  }

  powerOn(): void {
    this.lastActivityMs = performance.now();
    if (this.reducedMotion) {
      this.isPoweredOn = true;
      this.inBootScreen = false;
      this.tuneTo(1, { playStatic: false, playClickSound: false });
      return;
    }

    this.isPoweredOn = false;
    this.inBootScreen = false;
    this.setScreenTexture(this.fxTex);
    this.playSound(TV_CONFIG.sounds.powerOn, 0.35);

    const start = performance.now();
    const slitDuration = 520;
    const stepPower = () => {
      const p = Math.min(1, (performance.now() - start) / slitDuration);
      this.drawPowerOnFrame(p);
      this.setScreenTexture(this.fxTex);
      if (p < 1) {
        this.powerTimer = window.requestAnimationFrame(stepPower);
      } else {
        this.powerTimer = null;
        this.isPoweredOn = true;
        this.showBootIntroScreen();
      }
    };
    this.powerTimer = window.requestAnimationFrame(stepPower);
  }

  private showBootIntroScreen(): void {
    this.inBootScreen = true;
    this.drawBootScreenCanvas();
    this.setScreenTexture(this.teletextTex);
    this.preloadAdjacentChannels(1);
    this.emitUi();

    this.bootTimer = window.setTimeout(() => {
      this.bootTimer = null;
      this.inBootScreen = false;
      this.lastActivityMs = performance.now();
      this.tuneTo(1, { playStatic: true, playClickSound: false });
    }, 1850);
  }

  setRepos(repos: TvGitHubRepoEntry[]): void {
    if (repos.length > 0) {
      this.repos = repos;
      if ((this.channelNumber === GITHUB_CHANNEL_NUMBER || this.guideOpen) && !this.inBootScreen) {
        this.renderCurrentCanvas();
      }
      this.emitUi();
    }
  }

  getChannelCount(): number {
    return TOTAL_TV_CHANNELS;
  }

  getSnapshot(): TvUiSnapshot {
    const project = this.getCurrentProject();
    const totalPages = Math.max(1, Math.ceil(this.repos.length / REPOS_PER_PAGE));
    return {
      channelNumber: this.channelNumber,
      mode: this.liveMode
        ? 'live'
        : this.inBootScreen
          ? 'boot'
          : this.inIdleScreensaver
            ? 'idle'
            : this.guideOpen
              ? 'guide'
              : this.channelNumber === GITHUB_CHANNEL_NUMBER
                ? 'teletext'
                : 'channel',
      osdText: this.osdText,
      osdVisible: this.osdVisible,
      project,
      repos: this.repos,
      teletextSelectedIdx: this.teletextSelectedIdx,
      teletextPage: this.teletextPage,
      teletextTotalPages: totalPages,
      guideOpen: this.guideOpen,
      guideSelectedIdx: this.guideSelectedIdx,
      isPoweredOn: this.isPoweredOn,
      inStatic: this.inStatic,
      liveMode: this.liveMode,
    };
  }

  getCurrentProject(): TvProjectChannel | null {
    return TV_PROJECT_CHANNELS.find((c) => c.channelNumber === this.channelNumber) ?? null;
  }

  enterLiveMode(): boolean {
    const ch = this.getCurrentProject();
    if (!ch) return false;
    this.liveMode = true;
    this.inBootScreen = false;
    this.inIdleScreensaver = false;
    this.pauseScreensaverVideo();
    this.guideOpen = false;
    if (this.bootTimer !== null) {
      window.clearTimeout(this.bootTimer);
      this.bootTimer = null;
    }
    // Pause background video while showing zoomed project/live viewport
    for (const entry of this.videoCache.values()) {
      if (!entry.video.paused) entry.video.pause();
    }
    this.setScreenTexture(this.blackTex);
    this.emitUi();
    return true;
  }

  exitLiveMode(): void {
    if (!this.liveMode) return;
    this.liveMode = false;
    this.lastActivityMs = performance.now();
    this.applyActiveTexture();
    this.emitUi();
  }

  nextChannel(preserveLive = false): void {
    this.lastActivityMs = performance.now();
    this.inBootScreen = false;
    this.inIdleScreensaver = false;
    this.pauseScreensaverVideo();
    if (this.bootTimer !== null) {
      window.clearTimeout(this.bootTimer);
      this.bootTimer = null;
    }
    if (preserveLive && this.liveMode) {
      const nextProj =
        this.channelNumber >= TV_PROJECT_CHANNELS.length ? 1 : this.channelNumber + 1;
      this.channelNumber = nextProj;
      const ch = this.getCurrentProject();
      if (ch) this.showOsd(`CH ${String(ch.channelNumber).padStart(2, '0')} · ${ch.title}`);
      this.playSound(TV_CONFIG.sounds.channelClick, 0.35);
      this.emitUi();
      return;
    }
    this.liveMode = false;
    const next = this.channelNumber >= TOTAL_TV_CHANNELS ? 1 : this.channelNumber + 1;
    this.guideOpen = false;
    this.tuneTo(next, { playStatic: true, playClickSound: true });
  }

  prevChannel(preserveLive = false): void {
    this.lastActivityMs = performance.now();
    this.inBootScreen = false;
    this.inIdleScreensaver = false;
    this.pauseScreensaverVideo();
    if (this.bootTimer !== null) {
      window.clearTimeout(this.bootTimer);
      this.bootTimer = null;
    }
    if (preserveLive && this.liveMode) {
      const prevProj =
        this.channelNumber <= 1 ? TV_PROJECT_CHANNELS.length : this.channelNumber - 1;
      this.channelNumber = prevProj;
      const ch = this.getCurrentProject();
      if (ch) this.showOsd(`CH ${String(ch.channelNumber).padStart(2, '0')} · ${ch.title}`);
      this.playSound(TV_CONFIG.sounds.channelClick, 0.35);
      this.emitUi();
      return;
    }
    this.liveMode = false;
    const prev = this.channelNumber <= 1 ? TOTAL_TV_CHANNELS : this.channelNumber - 1;
    this.guideOpen = false;
    this.tuneTo(prev, { playStatic: true, playClickSound: true });
  }

  jumpToChannel(chNum: number, preserveLive = false): void {
    if (chNum < 1 || chNum > TOTAL_TV_CHANNELS) return;
    this.lastActivityMs = performance.now();
    this.inBootScreen = false;
    this.inIdleScreensaver = false;
    this.pauseScreensaverVideo();
    if (preserveLive && this.liveMode && chNum <= TV_PROJECT_CHANNELS.length) {
      this.channelNumber = chNum;
      const ch = this.getCurrentProject();
      if (ch) this.showOsd(`CH ${String(ch.channelNumber).padStart(2, '0')} · ${ch.title}`);
      this.playSound(TV_CONFIG.sounds.channelClick, 0.35);
      this.emitUi();
      return;
    }
    this.liveMode = false;
    this.guideOpen = false;
    this.tuneTo(chNum, { playStatic: true, playClickSound: true });
  }

  toggleGuide(forceState?: boolean): void {
    if (this.liveMode) return;
    this.lastActivityMs = performance.now();
    this.inBootScreen = false;
    this.inIdleScreensaver = false;
    this.pauseScreensaverVideo();
    if (this.bootTimer !== null) {
      window.clearTimeout(this.bootTimer);
      this.bootTimer = null;
    }
    this.guideOpen = typeof forceState === 'boolean' ? forceState : !this.guideOpen;
    if (this.guideOpen) {
      this.guideSelectedIdx = 0;
      this.drawGuideCanvas();
      this.setScreenTexture(this.teletextTex);
      this.showOsd('CH GUIDE · CHANNELS & REPOS');
    } else {
      this.applyActiveTexture();
      const ch = this.getCurrentProject();
      this.showOsd(
        ch
          ? `CH ${String(ch.channelNumber).padStart(2, '0')} · ${ch.title}`
          : `CH ${String(GITHUB_CHANNEL_NUMBER).padStart(2, '0')} · GITHUB`
      );
    }
    this.emitUi();
  }

  moveSelection(delta: -1 | 1): void {
    this.recordActivity();
    if (this.liveMode) return;

    if (this.guideOpen) {
      const totalItems = TV_PROJECT_CHANNELS.length + this.repos.length;
      if (totalItems === 0) return;
      this.guideSelectedIdx = (this.guideSelectedIdx + delta + totalItems) % totalItems;
      this.drawGuideCanvas();
      this.setScreenTexture(this.teletextTex);
      this.emitUi();
      return;
    }

    if (this.channelNumber === GITHUB_CHANNEL_NUMBER) {
      const totalPages = Math.max(1, Math.ceil(this.repos.length / REPOS_PER_PAGE));
      const slice = this.getPageRepos();
      const rowCount = slice.length + (totalPages > 1 ? 1 : 0);
      if (rowCount === 0) return;
      const nextIdx = this.teletextSelectedIdx + delta;
      if (nextIdx >= rowCount) {
        if (totalPages > 1) {
          this.teletextPage = (this.teletextPage + 1) % totalPages;
          this.teletextSelectedIdx = 0;
        } else {
          this.teletextSelectedIdx = 0;
        }
      } else if (nextIdx < 0) {
        if (totalPages > 1) {
          this.teletextPage = (this.teletextPage - 1 + totalPages) % totalPages;
          const newSlice = this.getPageRepos();
          this.teletextSelectedIdx = newSlice.length;
        } else {
          this.teletextSelectedIdx = rowCount - 1;
        }
      } else {
        this.teletextSelectedIdx = nextIdx;
      }
      this.drawTeletextCanvas();
      this.setScreenTexture(this.teletextTex);
      this.emitUi();
    }
  }

  activateSelection(): 'jumped' | 'opened-link' | 'enter-live' | 'none' {
    this.recordActivity();
    if (this.guideOpen) {
      if (this.guideSelectedIdx < TV_PROJECT_CHANNELS.length) {
        const ch = TV_PROJECT_CHANNELS[this.guideSelectedIdx];
        this.jumpToChannel(ch.channelNumber);
        return 'jumped';
      }
      const repoIdx = this.guideSelectedIdx - TV_PROJECT_CHANNELS.length;
      const repo = this.repos[repoIdx];
      if (repo) {
        if (repo.channel) {
          this.jumpToChannel(repo.channel);
          return 'jumped';
        }
        if (repo.htmlUrl) {
          window.open(repo.htmlUrl, '_blank', 'noopener,noreferrer');
          return 'opened-link';
        }
      }
      return 'none';
    }

    if (this.channelNumber === GITHUB_CHANNEL_NUMBER) {
      const totalPages = Math.max(1, Math.ceil(this.repos.length / REPOS_PER_PAGE));
      const slice = this.getPageRepos();
      if (totalPages > 1 && this.teletextSelectedIdx >= slice.length) {
        this.teletextPage = (this.teletextPage + 1) % totalPages;
        this.teletextSelectedIdx = 0;
        this.drawTeletextCanvas();
        this.setScreenTexture(this.teletextTex);
        this.emitUi();
        return 'jumped';
      }
      const repo = slice[this.teletextSelectedIdx];
      if (repo) {
        if (repo.channel) {
          this.jumpToChannel(repo.channel);
          return 'jumped';
        }
        if (repo.htmlUrl) {
          window.open(repo.htmlUrl, '_blank', 'noopener,noreferrer');
          return 'opened-link';
        }
      }
      return 'none';
    }

    if (this.getCurrentProject()) {
      this.enterLiveMode();
      return 'enter-live';
    }

    return 'none';
  }

  /**
   * Called each frame from DeskWorkspace WebGL render loop.
   */
  updateFrame(nowMs: number, panelOpen: boolean): void {
    if (!this.isPoweredOn || this.liveMode || this.inBootScreen || panelOpen) {
      this.lastActivityMs = nowMs;
      return;
    }

    if (this.inStatic) {
      if (nowMs >= this.staticUntil) {
        this.inStatic = false;
        this.applyActiveTexture();
        this.emitUi();
      } else {
        this.drawStaticNoiseFrame();
        this.setScreenTexture(this.fxTex);
      }
      return;
    }

    // Preload poster & video early so idle screensaver begins seamlessly on frame 1
    this.ensureScreensaverAssets();

    // Trigger 8s inactivity video screensaver (disabled under prefers-reduced-motion)
    if (!this.reducedMotion && !this.inIdleScreensaver && nowMs - this.lastActivityMs >= IDLE_TIMEOUT_MS) {
      this.inIdleScreensaver = true;
      // Pause active channel video while screensaver runs
      for (const entry of this.videoCache.values()) {
        if (!entry.video.paused) entry.video.pause();
      }
      if (this.screensaverVideo && !this.screensaverVideoFailed) {
        void this.screensaverVideo.play().catch(() => {
          // Poster fallback renders automatically if browser pauses muted video
        });
      }
      this.emitUi();
    }

    if (this.inIdleScreensaver) {
      this.stepAndDrawScreensaver();
    }
  }

  dispose(): void {
    if (this.osdTimer !== null) window.clearTimeout(this.osdTimer);
    if (this.powerTimer !== null) window.cancelAnimationFrame(this.powerTimer);
    if (this.bootTimer !== null) window.clearTimeout(this.bootTimer);

    if (this.screensaverVideo) {
      this.screensaverVideo.pause();
      this.screensaverVideo.removeAttribute('src');
      this.screensaverVideo.load();
      this.screensaverVideo = null;
    }
    this.screensaverTex?.dispose();
    this.screensaverTex = null;
    this.screensaverPosterImg = null;

    for (const entry of this.videoCache.values()) {
      this.disposeVideoEntry(entry);
    }
    this.videoCache.clear();
    this.blackTex.dispose();
    this.teletextTex.dispose();
    this.fxTex.dispose();
    this.dvdTex.dispose();
    this.screenMat.dispose();
  }

  private emitUi(): void {
    this.onUiChange(this.getSnapshot());
  }

  private tuneTo(
    channelNumber: number,
    opts: { playStatic: boolean; playClickSound: boolean }
  ): void {
    this.channelNumber = channelNumber;
    if (channelNumber === GITHUB_CHANNEL_NUMBER) {
      this.teletextPage = 0;
      this.teletextSelectedIdx = 0;
    }

    const ch = this.getCurrentProject();
    const label = ch
      ? `CH ${String(ch.channelNumber).padStart(2, '0')} · ${ch.title}`
      : `CH ${String(GITHUB_CHANNEL_NUMBER).padStart(2, '0')} · GITHUB`;
    this.showOsd(label);

    if (opts.playClickSound) {
      this.playSound(TV_CONFIG.sounds.channelClick, 0.35);
    }

    if (opts.playStatic && !this.reducedMotion) {
      this.inStatic = true;
      this.staticUntil = performance.now() + 300;
      this.playSound(TV_CONFIG.sounds.staticBurst, 0.18);
      this.drawStaticNoiseFrame();
      this.setScreenTexture(this.fxTex);
    } else {
      this.inStatic = false;
      this.applyActiveTexture();
    }

    this.preloadAdjacentChannels(channelNumber);
    this.emitUi();
  }

  private showOsd(text: string): void {
    this.osdText = text;
    this.osdVisible = true;
    if (this.osdTimer !== null) {
      window.clearTimeout(this.osdTimer);
    }
    this.osdTimer = window.setTimeout(() => {
      this.osdVisible = false;
      this.osdTimer = null;
      this.emitUi();
    }, 2200);
  }

  private applyActiveTexture(): void {
    if (this.liveMode) {
      this.setScreenTexture(this.blackTex);
      return;
    }
    if (this.inBootScreen) {
      this.drawBootScreenCanvas();
      this.setScreenTexture(this.teletextTex);
      return;
    }
    if (this.guideOpen) {
      this.drawGuideCanvas();
      this.setScreenTexture(this.teletextTex);
      return;
    }
    if (this.channelNumber === GITHUB_CHANNEL_NUMBER) {
      this.drawTeletextCanvas();
      this.setScreenTexture(this.teletextTex);
      return;
    }

    const ch = this.getCurrentProject();
    if (!ch || !ch.videoUrl) {
      this.setScreenTexture(this.blackTex);
      return;
    }

    for (const [num, entry] of this.videoCache.entries()) {
      if (num !== ch.channelNumber && !entry.video.paused) {
        entry.video.pause();
      }
    }

    const cached = this.ensureVideoEntry(ch);
    if (cached.failed) {
      this.setScreenTexture(this.blackTex);
      return;
    }

    void cached.video.play().catch(() => {
      // Autoplay handled silently if restricted
    });
    this.setScreenTexture(cached.texture);
  }

  private ensureVideoEntry(ch: TvProjectChannel): CachedVideoEntry {
    const existing = this.videoCache.get(ch.channelNumber);
    if (existing) return existing;

    const video = document.createElement('video');
    video.src = ch.videoUrl;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = this.isMobile ? 'metadata' : 'auto';
    video.crossOrigin = 'anonymous';

    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;

    const entry: CachedVideoEntry = { video, texture, failed: false };
    video.addEventListener('error', () => {
      entry.failed = true;
      if (this.channelNumber === ch.channelNumber && !this.inStatic && !this.guideOpen && !this.liveMode) {
        this.setScreenTexture(this.blackTex);
      }
    });

    this.videoCache.set(ch.channelNumber, entry);
    return entry;
  }

  private preloadAdjacentChannels(currentChannel: number): void {
    const keepSet = new Set<number>();
    if (currentChannel <= TV_PROJECT_CHANNELS.length) {
      keepSet.add(currentChannel);
    }

    // Mobile: keep only current channel loaded to stay lightweight
    if (!this.isMobile) {
      const prevCh = currentChannel <= 1 ? TV_PROJECT_CHANNELS.length : currentChannel - 1;
      const nextCh =
        currentChannel >= TV_PROJECT_CHANNELS.length ? 1 : currentChannel + 1;
      keepSet.add(prevCh);
      keepSet.add(nextCh);
    }

    for (const chNum of keepSet) {
      const spec = TV_PROJECT_CHANNELS.find((c) => c.channelNumber === chNum);
      if (spec && spec.videoUrl) {
        this.ensureVideoEntry(spec);
      }
    }

    for (const [chNum, entry] of this.videoCache.entries()) {
      if (!keepSet.has(chNum)) {
        this.disposeVideoEntry(entry);
        this.videoCache.delete(chNum);
      }
    }
  }

  private disposeVideoEntry(entry: CachedVideoEntry): void {
    entry.video.pause();
    entry.video.removeAttribute('src');
    entry.video.load();
    entry.texture.dispose();
  }

  private setScreenTexture(tex: THREE.Texture): void {
    if (this.screenMat.map !== tex) {
      this.screenMat.map = tex;
      this.screenMat.emissiveMap = tex;
      this.screenMat.needsUpdate = true;
    }
  }

  private availableSounds: Set<string> = new Set();

  setAvailableSounds(urls: string[]): void {
    this.availableSounds = new Set(urls);
  }

  private playSound(url: string, volume: number): void {
    if (!this.hasUserInteracted || this.reducedMotion || !url || !this.availableSounds.has(url)) return;
    try {
      const a = new Audio(url);
      a.volume = volume;
      void a.play().catch(() => {
        // Missing audio file or autoplay restriction: skip silently
      });
    } catch {
      // Ignore audio errors cleanly
    }
  }

  private drawPowerOnFrame(progress: number): void {
    const W = this.fxCanvas.width;
    const H = this.fxCanvas.height;
    const ctx = this.fxCtx;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    const flicker = progress < 0.72 && Math.sin(progress * 52) < -0.2 ? 0.35 : 1;
    const lineH = progress < 0.28 ? 3 : 3 + Math.pow((progress - 0.28) / 0.72, 1.8) * (H - 3);
    const y = (H - lineH) * 0.5;
    ctx.fillStyle = progress < 0.55
      ? `rgba(220, 238, 255, ${flicker})`
      : `rgba(38, 48, 68, ${flicker})`;
    ctx.fillRect(0, y, W, Math.max(2, lineH));
  }

  private drawBootScreenCanvas(): void {
    const W = this.teletextCanvas.width;
    const H = this.teletextCanvas.height;
    const ctx = this.teletextCtx;

    ctx.fillStyle = '#05060b';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 54px "JetBrains Mono", ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('BHAVYA TV', W / 2, H / 2 - 54);

    ctx.font = '600 22px "JetBrains Mono", ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('TUNING IN · DISPLAYING FEATURED PROJECTS...', W / 2, H / 2 + 12);

    ctx.font = '500 17px "JetBrains Mono", ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('USE LEFT / RIGHT ARROWS · CLICK TV OR ENTER FOR DETAILS · G GUIDE', W / 2, H / 2 + 68);

    ctx.textAlign = 'left';
    this.teletextTex.needsUpdate = true;
  }

  private drawStaticNoiseFrame(): void {
    const W = this.fxCanvas.width;
    const H = this.fxCanvas.height;
    const ctx = this.fxCtx;
    const img = ctx.createImageData(W, H);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() * 215) | 0;
      data[i] = n;
      data[i + 1] = n;
      data[i + 2] = Math.min(255, n + 12);
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    for (let y = 0; y < H; y += 3) {
      ctx.fillRect(0, y, W, 1);
    }
    this.fxTex.needsUpdate = true;
  }

  private pauseScreensaverVideo(): void {
    if (this.screensaverVideo && !this.screensaverVideo.paused) {
      this.screensaverVideo.pause();
    }
  }

  private ensureScreensaverAssets(): void {
    if (!this.screensaverPosterImg) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.screensaverPosterReady = true;
      };
      img.src = SCREENSAVER_POSTER_URL;
      this.screensaverPosterImg = img;
    }

    if (!this.screensaverVideo && !this.screensaverVideoFailed) {
      const video = document.createElement('video');
      video.src = SCREENSAVER_VIDEO_URL;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.preload = this.isMobile ? 'metadata' : 'auto';
      video.crossOrigin = 'anonymous';

      const markReady = () => {
        if (video.readyState >= 2) {
          this.screensaverVideoReady = true;
        }
      };
      video.addEventListener('canplay', markReady);
      video.addEventListener('loadeddata', markReady);
      video.addEventListener('error', () => {
        this.screensaverVideoFailed = true;
      });

      const tex = new THREE.VideoTexture(video);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;

      this.screensaverVideo = video;
      this.screensaverTex = tex;
    }
  }

  private stepAndDrawScreensaver(): void {
    this.ensureScreensaverAssets();

    if (
      this.screensaverTex &&
      this.screensaverVideo &&
      !this.screensaverVideoFailed &&
      (this.screensaverVideoReady || this.screensaverVideo.readyState >= 2)
    ) {
      if (this.screensaverVideo.paused) {
        void this.screensaverVideo.play().catch(() => {});
      }
      this.setScreenTexture(this.screensaverTex);
      return;
    }

    // Fallback frame from tv-screensaver-bg.png while .webm buffers or if video fails
    const W = this.dvdCanvas.width;
    const H = this.dvdCanvas.height;
    const ctx = this.dvdCtx;
    if (this.screensaverPosterReady && this.screensaverPosterImg) {
      ctx.drawImage(this.screensaverPosterImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#083a5c';
      ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = '900 54px "Trebuchet MS", system-ui, sans-serif';
      ctx.fillStyle = '#ffea85';
      ctx.fillText('@pseudoBhavya', W * 0.5, H * 0.25);
      ctx.textAlign = 'left';
    }
    this.dvdTex.needsUpdate = true;
    this.setScreenTexture(this.dvdTex);
  }

  private getPageRepos(): TvGitHubRepoEntry[] {
    const start = this.teletextPage * REPOS_PER_PAGE;
    return this.repos.slice(start, start + REPOS_PER_PAGE);
  }

  private renderCurrentCanvas(): void {
    if (this.guideOpen) {
      this.drawGuideCanvas();
    } else if (this.channelNumber === GITHUB_CHANNEL_NUMBER) {
      this.drawTeletextCanvas();
    }
    this.setScreenTexture(this.teletextTex);
  }

  private drawTeletextCanvas(): void {
    const W = this.teletextCanvas.width;
    const H = this.teletextCanvas.height;
    const ctx = this.teletextCtx;
    const totalPages = Math.max(1, Math.ceil(this.repos.length / REPOS_PER_PAGE));
    const slice = this.getPageRepos();

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = '700 22px "JetBrains Mono", ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`P500  ${TV_CONFIG.githubUser.toUpperCase()} GITHUB TELETEXT`, 36, 26);
    ctx.fillStyle = '#facc15';
    ctx.fillText(`CH 0${GITHUB_CHANNEL_NUMBER}  PG ${this.teletextPage + 1}/${totalPages}`, W - 260, 26);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 17px "JetBrains Mono", ui-monospace, Menlo, monospace';
    ctx.fillText('NAME                    LANGUAGE     UPDATED     DESCRIPTION', 36, 68);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(36, 94, W - 72, 2);

    slice.forEach((repo, i) => {
      const y = 112 + i * 62;
      const isSelected = this.teletextSelectedIdx === i;

      if (isSelected) {
        ctx.fillStyle = '#172554';
        ctx.fillRect(28, y - 4, W - 56, 54);
      }

      ctx.font = '700 20px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = isSelected ? '#facc15' : '#4ade80';
      const chTag = repo.channel ? ` -> CH ${repo.channel}` : '';
      const prefix = isSelected ? '> ' : '  ';
      ctx.fillText((prefix + repo.name).slice(0, 22), 36, y);

      ctx.font = '500 18px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText((repo.language || 'Code').slice(0, 11), 310, y);

      ctx.fillStyle = '#cbd5e1';
      ctx.fillText((repo.pushedAt || '').slice(0, 10), 460, y);

      if (chTag) {
        ctx.fillStyle = '#facc15';
        ctx.fillText(chTag, 610, y);
      }

      ctx.font = '400 16px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = isSelected ? '#ffffff' : '#94a3b8';
      const desc = (repo.description || 'No description').slice(0, 86);
      ctx.fillText(desc, 60, y + 26);
    });

    if (totalPages > 1) {
      const py = 112 + slice.length * 62;
      const isPageSelected = this.teletextSelectedIdx >= slice.length;
      ctx.font = '700 20px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = isPageSelected ? '#facc15' : '#38bdf8';
      ctx.fillText(
        `${isPageSelected ? '> ' : '  '}NEXT PAGE (${this.teletextPage + 1}/${totalPages}) ->`,
        36,
        py
      );
    }

    ctx.font = '500 16px "JetBrains Mono", ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('UP/DOWN: SELECT   ENTER: OPEN / JUMP   LEFT/RIGHT: CHANNEL   G: GUIDE', 36, H - 38);

    this.teletextTex.needsUpdate = true;
  }

  private drawGuideCanvas(): void {
    const W = this.teletextCanvas.width;
    const H = this.teletextCanvas.height;
    const ctx = this.teletextCtx;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    ctx.font = '700 23px "JetBrains Mono", ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#facc15';
    ctx.fillText('BHAVYA TV · CHANNEL & REPO GUIDE', 36, 26);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('PRESS G / ESC TO CLOSE', W - 320, 26);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(36, 66, W - 72, 2);

    let row = 0;
    for (const ch of TV_PROJECT_CHANNELS) {
      const y = 84 + row * 36;
      const sel = this.guideSelectedIdx === row;
      ctx.font = '700 19px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = sel ? '#facc15' : '#4ade80';
      ctx.fillText(
        `${sel ? '> ' : '  '}CH 0${ch.channelNumber}  ${ch.title.padEnd(18, ' ')}  ${ch.tagline.slice(0, 44)}`,
        36,
        y
      );
      row++;
    }

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(36, 84 + row * 36 + 4, W - 72, 2);

    const maxRepoRows = 7;
    this.repos.slice(0, maxRepoRows).forEach((repo, i) => {
      const itemIdx = TV_PROJECT_CHANNELS.length + i;
      const y = 84 + (row + i) * 36 + 18;
      const sel = this.guideSelectedIdx === itemIdx;
      ctx.font = '500 18px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillStyle = sel ? '#facc15' : '#7dd3fc';
      const targetTag = repo.channel ? `-> CH ${repo.channel}` : repo.language || 'GitHub';
      ctx.fillText(`${sel ? '> ' : '  '}${repo.name.padEnd(22, ' ')}  ${targetTag}`, 36, y);
    });

    ctx.font = '500 16px "JetBrains Mono", ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('UP/DOWN: MOVE   ENTER: JUMP OR OPEN IN NEW TAB   G: CLOSE GUIDE', 36, H - 38);

    this.teletextTex.needsUpdate = true;
  }
}
