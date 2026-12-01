export type SwitchProfile = 'thocky' | 'tactile' | 'clicky';

export type KeyWeight = 'alpha' | 'space' | 'enter' | 'backspace' | 'mod';

class MechanicalSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 0.12);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public playKey(
    profile: SwitchProfile,
    weight: KeyWeight = 'alpha',
    isMistake = false
  ): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;

      const now = ctx.currentTime;
      // Slight natural micro-variation per actuation so rapid typing never sounds robotic
      const pitchJitter = 0.94 + Math.random() * 0.12;
      const isHeavyBar = weight === 'space' || weight === 'enter' || weight === 'backspace';

      // Deeper cavity "thock" base oscillator for bottom-out resonance
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      const bodyFilter = ctx.createBiquadFilter();

      bodyFilter.type = 'lowpass';

      if (isHeavyBar) {
        // Deep stabilized large-key thock (Space / Enter / Backspace)
        const baseFreq = weight === 'space' ? 112 : 128;
        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(baseFreq * pitchJitter * 1.35, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.48, now + 0.065);
        bodyFilter.frequency.setValueAtTime(profile === 'thocky' ? 320 : 520, now);

        bodyGain.gain.setValueAtTime(0.001, now);
        bodyGain.gain.linearRampToValueAtTime(isMistake ? 0.22 : 0.34, now + 0.004);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      } else if (profile === 'thocky') {
        // Creamy lubricated POM / PBT bottom-out thock
        bodyOsc.type = 'sine';
        bodyOsc.frequency.setValueAtTime(195 * pitchJitter, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(68, now + 0.048);
        bodyFilter.frequency.setValueAtTime(420, now);

        bodyGain.gain.setValueAtTime(0.001, now);
        bodyGain.gain.linearRampToValueAtTime(0.26, now + 0.003);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      } else if (profile === 'tactile') {
        // Crisp Panda-style mid tactile bump + clean bottom-out
        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(340 * pitchJitter, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(95, now + 0.036);
        bodyFilter.frequency.setValueAtTime(950, now);

        bodyGain.gain.setValueAtTime(0.001, now);
        bodyGain.gain.linearRampToValueAtTime(0.22, now + 0.002);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
      } else {
        // Clicky jacket switch: snappy body + bright transient click
        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(420 * pitchJitter, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(140, now + 0.028);
        bodyFilter.frequency.setValueAtTime(1600, now);

        bodyGain.gain.setValueAtTime(0.001, now);
        bodyGain.gain.linearRampToValueAtTime(0.18, now + 0.002);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      }

      bodyOsc.connect(bodyFilter);
      bodyFilter.connect(bodyGain);
      bodyGain.connect(ctx.destination);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.085);

      // Transient stem / click-jacket noise burst
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';

      const noiseGain = ctx.createGain();

      if (isHeavyBar) {
        noiseFilter.frequency.setValueAtTime(profile === 'clicky' ? 1400 : 520 * pitchJitter, now);
        noiseFilter.Q.value = 1.4;
        noiseGain.gain.setValueAtTime(profile === 'thocky' ? 0.09 : 0.14, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      } else if (profile === 'thocky') {
        noiseFilter.frequency.setValueAtTime(680 * pitchJitter, now);
        noiseFilter.Q.value = 1.6;
        noiseGain.gain.setValueAtTime(0.08, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
      } else if (profile === 'tactile') {
        noiseFilter.frequency.setValueAtTime(1550 * pitchJitter, now);
        noiseFilter.Q.value = 2.4;
        noiseGain.gain.setValueAtTime(0.13, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      } else {
        // Classic bright click jacket double snap
        noiseFilter.frequency.setValueAtTime(3200 * pitchJitter, now);
        noiseFilter.Q.value = 3.2;
        noiseGain.gain.setValueAtTime(0.24, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

        // Secondary clicky snap offset by 12ms
        const clickOsc = ctx.createOscillator();
        const clickGain = ctx.createGain();
        clickOsc.type = 'square';
        clickOsc.frequency.setValueAtTime(2400 * pitchJitter, now + 0.008);
        clickOsc.frequency.exponentialRampToValueAtTime(980, now + 0.022);
        clickGain.gain.setValueAtTime(0.055, now + 0.008);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
        clickOsc.connect(clickGain);
        clickGain.connect(ctx.destination);
        clickOsc.start(now + 0.008);
        clickOsc.stop(now + 0.026);
      }

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.06);

      // Subtle low damped warning thud on typo
      if (isMistake) {
        const errOsc = ctx.createOscillator();
        const errGain = ctx.createGain();
        errOsc.type = 'sine';
        errOsc.frequency.setValueAtTime(92, now);
        errOsc.frequency.exponentialRampToValueAtTime(58, now + 0.06);
        errGain.gain.setValueAtTime(0.12, now);
        errGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
        errOsc.connect(errGain);
        errGain.connect(ctx.destination);
        errOsc.start(now);
        errOsc.stop(now + 0.07);
      }
    } catch {
      // Ignore Web Audio errors when autoplay is blocked
    }
  }
}

export const soundEngine = new MechanicalSoundEngine();
