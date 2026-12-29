export type AmbientTrackId = 'rain' | 'brown' | 'lofi' | 'breeze' | 'cafe';

interface ActiveTrack {
  gain: GainNode;
  stop: () => void;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private tracks: Partial<Record<AmbientTrackId, ActiveTrack>> = {};

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown'): AudioBuffer {
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } else if (type === 'brown') {
      let lastOut = 0.0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.0;
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  public setTrackVolume(id: AmbientTrackId, volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    if (clamped <= 0.001) {
      this.stopTrack(id);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const existing = this.tracks[id];
    if (existing) {
      existing.gain.gain.setTargetAtTime(clamped * 0.45, ctx.currentTime, 0.08);
      return;
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.setTargetAtTime(clamped * 0.45, ctx.currentTime, 0.12);
    gain.connect(ctx.destination);

    if (id === 'lofi') {
      // Warm gentle major-7th ambient study pad
      const oscs: OscillatorNode[] = [];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.connect(gain);

      [174.61, 220.0, 261.63, 329.63].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        const subGain = ctx.createGain();
        subGain.gain.value = 0.08;
        osc.connect(subGain);
        subGain.connect(filter);
        osc.start();
        oscs.push(osc);
      });

      this.tracks[id] = {
        gain,
        stop: () => {
          oscs.forEach((o) => {
            try { o.stop(); o.disconnect(); } catch {}
          });
          filter.disconnect();
          gain.disconnect();
        },
      };
      return;
    }

    const noiseType = id === 'brown' ? 'brown' : id === 'rain' ? 'pink' : id === 'breeze' ? 'pink' : 'brown';
    const source = ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer(ctx, noiseType);
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    if (id === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 0.5;
    } else if (id === 'breeze') {
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.8;
    } else if (id === 'cafe') {
      filter.type = 'lowpass';
      filter.frequency.value = 620;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 260;
    }

    source.connect(filter);
    filter.connect(gain);
    source.start();

    this.tracks[id] = {
      gain,
      stop: () => {
        try { source.stop(); source.disconnect(); } catch {}
        filter.disconnect();
        gain.disconnect();
      },
    };
  }

  public stopTrack(id: AmbientTrackId): void {
    const active = this.tracks[id];
    if (active) {
      active.stop();
      delete this.tracks[id];
    }
  }

  public stopAll(): void {
    (Object.keys(this.tracks) as AmbientTrackId[]).forEach((id) => this.stopTrack(id));
  }

  public playCompletionChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.14;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }
}

export const ambientAudio = new AmbientAudioEngine();
