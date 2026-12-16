import { AmbientLayerId } from '../types/music';

interface LayerNodes {
  gain: GainNode;
  source?: AudioBufferSourceNode;
  extraTimer?: number;
}

/**
 * Pure Web Audio API lo-fi ambient soundscape synthesizer.
 * Generates Rain, Vinyl Crackle, Soft Wind, and Warm Pad layers with zero external files.
 */
class AmbientMixerEngine {
  private ctx: AudioContext | null = null;
  private layers = new Map<AmbientLayerId, LayerNodes>();
  private levels: Record<AmbientLayerId, number> = {
    rain: 0,
    vinyl: 0,
    wind: 0,
    warmth: 0,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number, type: 'pink' | 'brown' | 'crackle'): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    } else if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.2;
      }
    } else {
      // Vinyl crackle & warm tape hiss
      let last = 0;
      for (let i = 0; i < length; i++) {
        const hiss = (Math.random() * 2 - 1) * 0.025;
        last = last * 0.94 + hiss;
        const pop = Math.random() < 0.00055 ? (Math.random() * 2 - 1) * 0.55 : 0;
        data[i] = last + pop;
      }
    }
    return buffer;
  }

  private ensureLayer(id: AmbientLayerId): LayerNodes | null {
    const existing = this.layers.get(id);
    if (existing) return existing;

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    const src = ctx.createBufferSource();
    src.loop = true;

    if (id === 'rain') {
      src.buffer = this.createNoiseBuffer(ctx, 4, 'pink');
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.55;
      src.connect(filter);
      filter.connect(masterGain);
    } else if (id === 'vinyl') {
      src.buffer = this.createNoiseBuffer(ctx, 6, 'crackle');
      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 600;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 5200;
      src.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(masterGain);
    } else if (id === 'wind') {
      src.buffer = this.createNoiseBuffer(ctx, 5, 'pink');
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      src.connect(filter);
      filter.connect(masterGain);
    } else {
      // Warm relaxing brown noise low-end bed
      src.buffer = this.createNoiseBuffer(ctx, 5, 'brown');
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 320;
      src.connect(lowpass);
      lowpass.connect(masterGain);
    }

    src.start();
    const entry: LayerNodes = { gain: masterGain, source: src };
    this.layers.set(id, entry);
    return entry;
  }

  public setLevel(id: AmbientLayerId, value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    this.levels[id] = clamped;

    if (clamped === 0 && !this.layers.has(id)) {
      return;
    }

    const layer = this.ensureLayer(id);
    if (!layer || !this.ctx) return;

    const scaledGain = clamped * (id === 'vinyl' ? 0.55 : id === 'warmth' ? 0.48 : 0.42);
    layer.gain.gain.setTargetAtTime(scaledGain, this.ctx.currentTime, 0.06);
  }

  public muteAll() {
    (['rain', 'vinyl', 'wind', 'warmth'] as AmbientLayerId[]).forEach((id) => {
      this.setLevel(id, 0);
    });
  }
}

export const ambientMixer = new AmbientMixerEngine();
