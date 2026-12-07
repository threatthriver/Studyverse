export type SoundPreset = 'rain' | 'brown' | 'pad';

class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeSource: AudioNode | null = null;
  private activeOscs: OscillatorNode[] = [];
  private currentPreset: SoundPreset | null = null;

  // Independent overlay layers for multi-layer ambient mixing
  private rainOverlaySource: AudioBufferSourceNode | null = null;
  private rainOverlayGain: GainNode | null = null;
  private brownOverlaySource: AudioBufferSourceNode | null = null;
  private brownOverlayGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return null;
    const ctx = this.ctx ?? new AudioCtx();
    this.ctx = ctx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, kind: 'rain' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
      }
    }
    return buffer;
  }

  public setLayerVolume(layer: 'rain' | 'brown', volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    if (clamped === 0) {
      if (layer === 'rain' && this.rainOverlaySource) {
        try {
          this.rainOverlaySource.stop();
        } catch {
          // ignore
        }
        this.rainOverlaySource = null;
        this.rainOverlayGain = null;
      }
      if (layer === 'brown' && this.brownOverlaySource) {
        try {
          this.brownOverlaySource.stop();
        } catch {
          // ignore
        }
        this.brownOverlaySource = null;
        this.brownOverlayGain = null;
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (layer === 'rain') {
      if (this.rainOverlayGain) {
        this.rainOverlayGain.gain.value = clamped * 0.35;
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'rain');
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      const gain = ctx.createGain();
      gain.gain.value = clamped * 0.35;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      this.rainOverlaySource = src;
      this.rainOverlayGain = gain;
    } else {
      if (this.brownOverlayGain) {
        this.brownOverlayGain.gain.value = clamped * 0.35;
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown');
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const gain = ctx.createGain();
      gain.gain.value = clamped * 0.35;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      this.brownOverlaySource = src;
      this.brownOverlayGain = gain;
    }
  }

  public start(preset: SoundPreset, volume = 0.25) {
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const master = ctx.createGain();
    master.gain.value = Math.max(0, Math.min(1, volume)) * 0.35;
    master.connect(ctx.destination);
    this.masterGain = master;
    this.currentPreset = preset;

    if (preset === 'pad') {
      const freqs = [174, 220, 261.63];
      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        gain.gain.value = 0.18;
        osc.connect(gain);
        gain.connect(master);
        osc.start();
        this.activeOscs.push(osc);
      });
      return;
    }

    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, preset);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = preset === 'brown' ? 320 : 1400;

    src.connect(filter);
    filter.connect(master);
    src.start();
    this.activeSource = src;
  }

  public setVolume(volume: number) {
    if (this.masterGain) {
      this.masterGain.gain.value = Math.max(0, Math.min(1, volume)) * 0.35;
    }
  }

  public getPreset(): SoundPreset | null {
    return this.currentPreset;
  }

  public stop() {
    this.activeOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    this.activeOscs = [];
    if (this.activeSource && 'stop' in this.activeSource) {
      try {
        (this.activeSource as AudioBufferSourceNode).stop();
      } catch {
        // ignore
      }
    }
    this.activeSource = null;
    this.currentPreset = null;
  }

  public stopAll() {
    this.stop();
    this.setLayerVolume('rain', 0);
    this.setLayerVolume('brown', 0);
  }
}

export const soundscape = new SoundscapeEngine();
