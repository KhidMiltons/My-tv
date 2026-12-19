// Lightweight ambient Web Audio synthesizer so the Ambient Player widget produces real optional audio
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscA: OscillatorNode | null = null;
  private oscB: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;

  start(baseFreqHz: number, volume: number, muted: boolean) {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.stopNodes();

      const now = this.ctx.currentTime;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);

      const gain = this.ctx.createGain();
      const target = muted ? 0 : Math.min(0.08, (volume / 100) * 0.08);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, target), now + 0.8);

      const oscA = this.ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.setValueAtTime(baseFreqHz, now);

      const oscB = this.ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(baseFreqHz * 1.498, now); // gentle fifth chord

      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(0.28, now);

      oscA.connect(filter);
      oscB.connect(subGain);
      subGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      oscA.start();
      oscB.start();

      this.oscA = oscA;
      this.oscB = oscB;
      this.filter = filter;
      this.masterGain = gain;
    } catch {
      // Audio playback blocked or unavailable in headless environments
    }
  }

  updateVolume(volume: number, muted: boolean) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = muted ? 0.0001 : Math.max(0.0001, (volume / 100) * 0.08);
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.08);
  }

  stop() {
    if (!this.ctx || !this.masterGain) {
      this.stopNodes();
      return;
    }
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
      setTimeout(() => this.stopNodes(), 300);
    } catch {
      this.stopNodes();
    }
  }

  private stopNodes() {
    try {
      this.oscA?.stop();
      this.oscB?.stop();
    } catch {
      // Already stopped
    }
    this.oscA?.disconnect();
    this.oscB?.disconnect();
    this.filter?.disconnect();
    this.masterGain?.disconnect();
    this.oscA = null;
    this.oscB = null;
    this.filter = null;
    this.masterGain = null;
  }
}

export const ambientAudio = new AmbientAudioEngine();
