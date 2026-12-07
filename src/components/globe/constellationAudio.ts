interface GlobeSoundsManifest {
  chime: string | null;
  ambient: string | null;
}

/**
 * Optional audio controller for Constellation Mode.
 * Checks /api/globe/sounds first so missing optional audio files never cause 404s,
 * and starts audio strictly after user interaction.
 */
export class ConstellationAudioController {
  private manifest: GlobeSoundsManifest | null = null;
  private manifestPromise: Promise<GlobeSoundsManifest> | null = null;
  private ambientAudio: HTMLAudioElement | null = null;
  private muted = false;
  private active = false;
  private interacted = false;

  async prepare(): Promise<void> {
    this.active = true;
    const m = await this.loadManifest();
    if (!this.active) return;
    if (m.ambient && this.interacted && !this.muted) {
      this.startAmbientLoop(m.ambient);
    }
  }

  markUserInteraction(): void {
    this.interacted = true;
    if (this.active && this.manifest?.ambient && !this.muted) {
      this.startAmbientLoop(this.manifest.ambient);
    }
  }

  setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (this.ambientAudio) {
      this.ambientAudio.muted = nextMuted;
      if (!nextMuted && this.active && this.interacted) {
        this.ambientAudio.play().catch(() => {
          // Browser autoplay policy blocked playback; ignore silently.
        });
      }
    }
  }

  playChime(): void {
    if (!this.active || !this.interacted || this.muted || !this.manifest?.chime) return;
    try {
      const audio = new Audio(this.manifest.chime);
      audio.volume = 0.34;
      audio.play().catch(() => {
        // Ignore playback rejection silently.
      });
    } catch {
      // Ignore audio constructor failure silently.
    }
  }

  stopAndCleanup(): void {
    this.active = false;
    if (this.ambientAudio) {
      this.ambientAudio.pause();
      this.ambientAudio.removeAttribute('src');
      this.ambientAudio.load();
      this.ambientAudio = null;
    }
  }

  private async loadManifest(): Promise<GlobeSoundsManifest> {
    if (this.manifest) return this.manifest;
    if (!this.manifestPromise) {
      this.manifestPromise = fetch('/api/globe/sounds')
        .then((res) => (res.ok ? (res.json() as Promise<GlobeSoundsManifest>) : { chime: null, ambient: null }))
        .catch(() => ({ chime: null, ambient: null }))
        .then((data) => {
          this.manifest = data;
          return data;
        });
    }
    return this.manifestPromise;
  }

  private startAmbientLoop(src: string): void {
    if (typeof Audio === 'undefined') return;
    if (!this.ambientAudio) {
      const audio = new Audio(src);
      audio.loop = true;
      audio.volume = 0.2;
      audio.muted = this.muted;
      this.ambientAudio = audio;
    }
    this.ambientAudio.play().catch(() => {
      // Ignore autoplay error until next interaction.
    });
  }
}
