import { WeaponId } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private lastStepTime = 0;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.stopEngine();
  }

  unlock(): void {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.4;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ensureReady(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  updateEngine(active: boolean, speedRatio: number, boosting: boolean): void {
    if (!active || !this.enabled) {
      this.stopEngine();
      return;
    }
    const ctx = this.ensureReady();
    if (!ctx) return;
    if (!this.engineOsc || !this.engineGain || !this.engineSubOsc) {
      this.engineOsc = ctx.createOscillator();
      this.engineSubOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      this.engineGain = ctx.createGain();
      this.engineGain.gain.value = 0.001;
      this.engineOsc.type = 'sawtooth';
      this.engineSubOsc.type = 'triangle';
      this.engineOsc.connect(filter);
      this.engineSubOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(ctx.destination);
      this.engineOsc.start();
      this.engineSubOsc.start();
    }
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.4, speedRatio));
    const baseFreq = 46 + clamped * 92 + (boosting ? 24 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.055 + Math.min(0.065, clamped * 0.05), now, 0.08);
  }

  stopEngine(): void {
    if (this.engineOsc) {
      try { this.engineOsc.stop(); } catch { /* ignore */ }
      this.engineOsc.disconnect();
      this.engineOsc = null;
    }
    if (this.engineSubOsc) {
      try { this.engineSubOsc.stop(); } catch { /* ignore */ }
      this.engineSubOsc.disconnect();
      this.engineSubOsc = null;
    }
    if (this.engineGain) {
      this.engineGain.disconnect();
      this.engineGain = null;
    }
  }

  playHorn(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    [320, 405].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 600;
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  playExplosion(volume = 0.42): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(95, now + 0.85);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.95);

    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(110, now);
    boom.frequency.exponentialRampToValueAtTime(24, now + 0.55);
    boomGain.gain.setValueAtTime(volume * 0.95, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    boom.connect(boomGain);
    boomGain.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.65);
  }

  playShot(weapon: WeaponId, volume = 0.28): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();

    if (weapon === 'awm') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1950, now);
      filter.frequency.exponentialRampToValueAtTime(210, now + 0.36);
      gain.gain.setValueAtTime(volume * 1.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.3);
      oscGain.gain.setValueAtTime(volume * 0.92, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.connect(oscGain); oscGain.connect(ctx.destination);
      src.start(now); src.stop(now + 0.45);
      osc.start(now); osc.stop(now + 0.35);
    } else if (weapon === 'm1887') {
      // Heavy booming shotgun blast
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.26);
      gain.gain.setValueAtTime(volume * 1.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
      oscGain.gain.setValueAtTime(volume * 0.72, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.connect(oscGain); oscGain.connect(ctx.destination);
      src.start(now); src.stop(now + 0.32);
      osc.start(now); osc.stop(now + 0.22);
    } else if (weapon === 'ak47') {
      // Punchy deep AK bark
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(880, now);
      filter.Q.value = 0.65;
      gain.gain.setValueAtTime(volume * 1.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.11);
      oscGain.gain.setValueAtTime(volume * 0.56, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.connect(oscGain); oscGain.connect(ctx.destination);
      src.start(now); src.stop(now + 0.19);
      osc.start(now); osc.stop(now + 0.13);
    } else if (weapon === 'scar') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1250, now);
      filter.Q.value = 0.85;
      gain.gain.setValueAtTime(volume * 0.96, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
      oscGain.gain.setValueAtTime(volume * 0.4, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.connect(oscGain); oscGain.connect(ctx.destination);
      src.start(now); src.stop(now + 0.14);
      osc.start(now); osc.stop(now + 0.1);
    } else if (weapon === 'mp40' || weapon === 'ump') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(weapon === 'mp40' ? 1420 : 1120, now);
      filter.Q.value = 1.05;
      gain.gain.setValueAtTime(volume * 0.86, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.088);
      osc.type = 'square';
      osc.frequency.setValueAtTime(weapon === 'mp40' ? 270 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.05);
      oscGain.gain.setValueAtTime(volume * 0.22, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.connect(oscGain); oscGain.connect(ctx.destination);
      src.start(now); src.stop(now + 0.095);
      osc.start(now); osc.stop(now + 0.065);
    } else {
      // M4A1
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.Q.value = 0.7;
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.09);
      oscGain.gain.setValueAtTime(volume * 0.45, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      osc.connect(oscGain); oscGain.connect(ctx.destination);
      src.start(now); src.stop(now + 0.15);
      osc.start(now); osc.stop(now + 0.11);
    }
  }

  playHit(headshot: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (headshot) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(1780, now + 0.08);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.17);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.045);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.06);
    }
  }

  playElimination(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.14, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.055); osc.stop(now + i * 0.055 + 0.24);
    });
  }

  playReload(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.14].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(idx === 0 ? 340 : 540, now + offset);
      gain.gain.setValueAtTime(0.06, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + offset); osc.stop(now + offset + 0.06);
    });
  }

  playGlooDeploy(): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.18);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(now); src.stop(now + 0.26);

    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(160, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    thumpGain.gain.setValueAtTime(0.24, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    thump.connect(thumpGain); thumpGain.connect(ctx.destination);
    thump.start(now); thump.stop(now + 0.21);
  }

  playPickup(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.13);
  }

  playHealComplete(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.09, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.26);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.06); osc.stop(now + i * 0.06 + 0.28);
    });
  }

  playFootstep(sprinting: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const minInterval = sprinting ? 0.24 : 0.36;
    if (now - this.lastStepTime < minInterval) return;
    this.lastStepTime = now;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340 + Math.random() * 140;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(sprinting ? 0.055 : 0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(now); src.stop(now + 0.07);
  }

  playHurt(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.15);
  }

  playVictory(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.1);
      gain.gain.setValueAtTime(0.14, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.7);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + i * 0.1); osc.stop(now + i * 0.1 + 0.72);
    });
  }

  dispose(): void {
    this.stopEngine();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
