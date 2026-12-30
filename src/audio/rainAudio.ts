/**
 * Procedural Web Audio ambience generator for gentle rain patter and soft mist air.
 * Zero external audio files. Activates strictly on user gesture.
 */
export class RainAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private mistGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private dropTimer: number | null = null;
  private enabled = false;
  private rainLevel = 0;
  private mistLevel = 0;

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // 4-second looping pink-ish noise buffer
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }

    // Rain noise branch (warm glass-muffled bandpass)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = buffer;
    rainSrc.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1450;
    rainFilter.Q.value = 0.55;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(master);
    rainSrc.start();

    // Mist/air hush branch (low soft breeze)
    const mistSrc = ctx.createBufferSource();
    mistSrc.buffer = buffer;
    mistSrc.loop = true;
    mistSrc.playbackRate.value = 0.68;

    const mistFilter = ctx.createBiquadFilter();
    mistFilter.type = 'lowpass';
    mistFilter.frequency.value = 420;
    mistFilter.Q.value = 0.7;

    const mistGain = ctx.createGain();
    mistGain.gain.value = 0;
    mistSrc.connect(mistFilter);
    mistFilter.connect(mistGain);
    mistGain.connect(master);
    mistSrc.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.rainGain = rainGain;
    this.mistGain = mistGain;
    this.rainFilter = rainFilter;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.startDropletLoop();
    } else {
      this.stopDropletLoop();
    }
    this.applyLevels();
  }

  public update(rain: number, mist: number): void {
    this.rainLevel = rain;
    this.mistLevel = mist;
    this.applyLevels();
  }

  private applyLevels(): void {
    if (!this.ctx || !this.masterGain || !this.rainGain || !this.mistGain || !this.rainFilter) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.55 : 0, now, 0.25);
    this.rainGain.gain.setTargetAtTime(Math.pow(this.rainLevel, 1.15) * 0.9, now, 0.2);
    this.mistGain.gain.setTargetAtTime(this.mistLevel * 0.26, now, 0.3);
    this.rainFilter.frequency.setTargetAtTime(950 + this.rainLevel * 1200, now, 0.25);
  }

  private startDropletLoop(): void {
    if (this.dropTimer !== null) return;
    const schedule = () => {
      if (!this.enabled) return;
      const intensity = this.rainLevel;
      if (intensity > 0.05 && this.ctx && this.masterGain && this.ctx.state === 'running') {
        this.playGlassDroplet(intensity);
      }
      const nextMs = intensity > 0.05 ? 160 + Math.random() * (680 / (0.4 + intensity * 1.6)) : 450;
      this.dropTimer = window.setTimeout(schedule, nextMs);
    };
    schedule();
  }

  private playGlassDroplet(intensity: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = 1100 + Math.random() * 1400;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.042);

    const vol = (0.012 + Math.random() * 0.024) * intensity;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055 + Math.random() * 0.03);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  private stopDropletLoop(): void {
    if (this.dropTimer !== null) {
      window.clearTimeout(this.dropTimer);
      this.dropTimer = null;
    }
  }

  public dispose(): void {
    this.stopDropletLoop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
