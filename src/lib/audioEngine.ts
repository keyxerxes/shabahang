import type { AmbientChannelKey, AmbientMixState } from '../types/radio';

/**
 * Native Web Audio API synthesizer for Shabahang:
 * - Zero external audio assets (100% procedural Web Audio synthesis)
 * - Completely isolated from the Ganjoor `<audio>` speech element (CORS-safe!)
 * - Generates 5 ambient soundscapes + 2s Persian station chime + analog tuning static sweep
 */
export class AmbientSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sleepGain: GainNode | null = null;
  private channelGains: Partial<Record<AmbientChannelKey, GainNode>> = {};
  private noiseBuffer: AudioBuffer | null = null;
  private brownBuffer: AudioBuffer | null = null;
  private crackleTimer: number | null = null;
  private trainTimer: number | null = null;
  private initialized = false;
  private mix: AmbientMixState = {
    rain: 0,
    fireplace: 0,
    brownNoise: 0,
    nightTrain: 0,
    drone: 0,
  };

  public ensureInitialized(): boolean {
    if (this.initialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return true;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const sleepGain = ctx.createGain();
    sleepGain.gain.value = 1;
    sleepGain.connect(ctx.destination);
    this.sleepGain = sleepGain;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.85;
    masterGain.connect(sleepGain);
    this.masterGain = masterGain;

    // Generate shared 4-second white & brownian noise buffers
    const length = ctx.sampleRate * 4;
    const whiteBuf = ctx.createBuffer(2, length, ctx.sampleRate);
    const brownBuf = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const wData = whiteBuf.getChannelData(ch);
      const bData = brownBuf.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        wData[i] = white;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        bData[i] = lastOut * 3.4;
      }
    }
    this.noiseBuffer = whiteBuf;
    this.brownBuffer = brownBuf;

    this.setupRainChannel(ctx, masterGain, whiteBuf);
    this.setupFireplaceChannel(ctx, masterGain, brownBuf);
    this.setupBrownNoiseChannel(ctx, masterGain, brownBuf);
    this.setupNightTrainChannel(ctx, masterGain, brownBuf);
    this.setupPersianDroneChannel(ctx, masterGain);

    this.initialized = true;
    this.applyMix(this.mix);
    return true;
  }

  private setupRainChannel(ctx: AudioContext, dest: AudioNode, whiteBuf: AudioBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = whiteBuf;
    src.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 650;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 3800;

    // Gentle LFO for nocturnal rain breeze swell
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 420;
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);

    const gain = ctx.createGain();
    gain.gain.value = 0;

    src.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(dest);

    src.start();
    lfo.start();
    this.channelGains.rain = gain;
  }

  private setupFireplaceChannel(ctx: AudioContext, dest: AudioNode, brownBuf: AudioBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = brownBuf;
    src.loop = true;

    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.value = 180;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    src.connect(rumbleFilter);
    rumbleFilter.connect(gain);
    gain.connect(dest);
    src.start();

    this.channelGains.fireplace = gain;

    // Stochastic wood ember crackles when fireplace volume > 0
    this.crackleTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const level = this.mix.fireplace;
      if (level <= 0.01 || Math.random() > 0.42) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const popGain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1400 + Math.random() * 2600, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);

      bp.type = 'bandpass';
      bp.frequency.value = 2100 + Math.random() * 1400;
      bp.Q.value = 3;

      const peak = level * (0.04 + Math.random() * 0.09);
      popGain.gain.setValueAtTime(0.0001, now);
      popGain.gain.linearRampToValueAtTime(peak, now + 0.003);
      popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

      osc.connect(bp);
      bp.connect(popGain);
      popGain.connect(dest);

      osc.start(now);
      osc.stop(now + 0.04);
    }, 180);
  }

  private setupBrownNoiseChannel(ctx: AudioContext, dest: AudioNode, brownBuf: AudioBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = brownBuf;
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    src.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    src.start();

    this.channelGains.brownNoise = gain;
  }

  private setupNightTrainChannel(ctx: AudioContext, dest: AudioNode, brownBuf: AudioBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = brownBuf;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 145;
    bp.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    src.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    src.start();

    this.channelGains.nightTrain = gain;

    // Rhythmic nocturnal rail-joint cadence (ta-dam ... ta-dam)
    let beatStep = 0;
    this.trainTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const level = this.mix.nightTrain;
      beatStep = (beatStep + 1) % 6;
      if (level <= 0.01) return;
      if (beatStep !== 0 && beatStep !== 1) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const thumpGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(beatStep === 0 ? 78 : 66, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);

      thumpGain.gain.setValueAtTime(0.0001, now);
      thumpGain.gain.linearRampToValueAtTime(level * 0.16, now + 0.012);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

      osc.connect(thumpGain);
      thumpGain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.15);
    }, 240);
  }

  private setupPersianDroneChannel(ctx: AudioContext, dest: AudioNode) {
    // Modal tanbur/setar harmonic fifth drone (D2 + A2 + subtle F#3 shimmer)
    const freqs = [73.42, 110.0, 146.83, 220.0];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 540;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const partialGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 3.5;
      partialGain.gain.value = idx < 2 ? 0.16 : 0.07;
      osc.connect(partialGain);
      partialGain.connect(lp);
      osc.start();
    });

    // Slow breathing filter modulation
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();

    lp.connect(gain);
    gain.connect(dest);
    this.channelGains.drone = gain;
  }

  public applyMix(nextMix: AmbientMixState) {
    this.mix = { ...nextMix };
    const anyActive = Object.values(nextMix).some((v) => v > 0.005);
    if (anyActive && !this.initialized) {
      this.ensureInitialized();
    }
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const scaleMap: Record<AmbientChannelKey, number> = {
      rain: 0.28,
      fireplace: 0.42,
      brownNoise: 0.32,
      nightTrain: 0.34,
      drone: 0.24,
    };

    (Object.keys(nextMix) as AmbientChannelKey[]).forEach((key) => {
      const node = this.channelGains[key];
      if (!node) return;
      const target = Math.max(0, Math.min(1, nextMix[key])) * scaleMap[key];
      node.gain.setTargetAtTime(target, now, 0.08);
    });
  }

  public setSleepFadeMultiplier(multiplier: number) {
    if (!this.ctx || !this.sleepGain) return;
    const clamped = Math.max(0, Math.min(1, multiplier));
    this.sleepGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.15);
  }

  /**
   * 2-second synthesized Persian Santur/Setar harmonic station chime played
   * between poems in the synchronized broadcast schedule.
   */
  public playStationChime() {
    if (!this.ensureInitialized() || !this.ctx || !this.sleepGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Persian Shur / Bayat-e Esfahan inspired triad arpeggio (D4 -> G4 -> Bb4 -> D5)
    const notes = [
      { freq: 293.66, start: 0.0, dur: 1.85, amp: 0.12 },
      { freq: 392.0, start: 0.22, dur: 1.65, amp: 0.11 },
      { freq: 466.16, start: 0.46, dur: 1.45, amp: 0.09 },
      { freq: 587.33, start: 0.72, dur: 1.25, amp: 0.1 },
    ];

    notes.forEach(({ freq, start, dur, amp }) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const env = ctx.createGain();
      const lp = ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + start);
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2, now + start);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2400, now + start);
      lp.frequency.exponentialRampToValueAtTime(520, now + start + dur);

      env.gain.setValueAtTime(0.0001, now + start);
      env.gain.linearRampToValueAtTime(amp, now + start + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);

      const hGain = ctx.createGain();
      hGain.gain.value = 0.25;

      osc.connect(lp);
      harmonic.connect(hGain);
      hGain.connect(lp);
      lp.connect(env);
      env.connect(this.sleepGain!);

      osc.start(now + start);
      harmonic.start(now + start);
      osc.stop(now + start + dur + 0.05);
      harmonic.stop(now + start + dur + 0.05);
    });
  }

  /**
   * Short analog shortwave / FM radio static sweep with subtle heterodyne
   * whistle when tuning between channels.
   */
  public playAnalogStaticSweep() {
    if (!this.ensureInitialized() || !this.ctx || !this.noiseBuffer || !this.sleepGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(750, now);
    bp.frequency.exponentialRampToValueAtTime(2900, now + 0.18);
    bp.frequency.exponentialRampToValueAtTime(1100, now + 0.36);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    // Subtle analog heterodyne carrier whistle
    const whistle = ctx.createOscillator();
    const wGain = ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(1480, now);
    whistle.frequency.exponentialRampToValueAtTime(620, now + 0.28);
    wGain.gain.setValueAtTime(0.0001, now);
    wGain.gain.linearRampToValueAtTime(0.025, now + 0.05);
    wGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.sleepGain);

    whistle.connect(wGain);
    wGain.connect(this.sleepGain);

    src.start(now);
    src.stop(now + 0.4);
    whistle.start(now);
    whistle.stop(now + 0.32);
  }

  public suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  public dispose() {
    if (this.crackleTimer !== null) {
      window.clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.trainTimer !== null) {
      window.clearInterval(this.trainTimer);
      this.trainTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}
