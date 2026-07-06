// Procedural Sound Generator using Web Audio API (Offline friendly, zero external assets)

class AudioEngine {
  private ctx: AudioContext | null = null;
  private musicInterval: any = null;
  private masterVolume: number = 0.5;
  private sfxVolume: number = 0.5;
  private musicVolume: number = 0.3;
  private isMuted: boolean = false;
  private ambientSource: AudioWorkletNode | ScriptProcessorNode | null = null;

  init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  }

  private getContext(): AudioContext | null {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  setVolumes(master: number, sfx: number, music: number) {
    this.masterVolume = master;
    this.sfxVolume = sfx;
    this.musicVolume = music;
  }

  // Play a simple procedural click / select sound
  playClick() {
    const ctx = this.getContext();
    if (!ctx || this.isMuted || this.sfxVolume <= 0) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.15 * this.sfxVolume * this.masterVolume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  }

  // Play bat striking ball ("Thwack")
  playBatHit(force: number = 1.0) {
    const ctx = this.getContext();
    if (!ctx || this.isMuted || this.sfxVolume <= 0) return;

    const time = ctx.currentTime;
    const duration = 0.12 * force;

    // Pitch click
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, time);
    osc.frequency.exponentialRampToValueAtTime(80, time + duration);

    gain.gain.setValueAtTime(0.6 * force * this.sfxVolume * this.masterVolume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    // Crack noise
    const noise = this.createNoiseBuffer(ctx);
    const noiseNode = ctx.createBufferSource();
    const noiseFilter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();

    if (noise) {
      noiseNode.buffer = noise;
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(450, time);
      noiseFilter.Q.setValueAtTime(8, time);

      noiseGain.gain.setValueAtTime(0.4 * force * this.sfxVolume * this.masterVolume, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

      noiseNode.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(time);
    osc.stop(time + duration);
    if (noise) {
      noiseNode.start(time);
      noiseNode.stop(time + 0.05);
    }
  }

  // Play ball hitting wickets clatter
  playStumpsHit() {
    const ctx = this.getContext();
    if (!ctx || this.isMuted || this.sfxVolume <= 0) return;

    const time = ctx.currentTime;

    // Generate multiple high-frequency wood impacts
    for (let i = 0; i < 4; i++) {
      const delay = i * 0.025;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(500 - i * 80, time + delay);
      osc.frequency.exponentialRampToValueAtTime(100, time + delay + 0.1);

      gain.gain.setValueAtTime(0.35 * this.sfxVolume * this.masterVolume, time + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, time + delay + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time + delay);
      osc.stop(time + delay + 0.13);
    }

    // High pitched wood snap noise
    const noise = this.createNoiseBuffer(ctx);
    if (noise) {
      const noiseSource = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      noiseSource.buffer = noise;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, time);
      filter.Q.setValueAtTime(10, time);

      gain.gain.setValueAtTime(0.5 * this.sfxVolume * this.masterVolume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

      noiseSource.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noiseSource.start(time);
      noiseSource.stop(time + 0.16);
    }
  }

  // Play umpire whistle
  playWhistle() {
    const ctx = this.getContext();
    if (!ctx || this.isMuted || this.sfxVolume <= 0) return;

    const time = ctx.currentTime;
    const dur = 0.4;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(2000, time);
    // Vibrato
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 35; // Fast vibrato
    lfoGain.gain.value = 150;

    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(2050, time);
    lfoGain.connect(osc2.frequency);

    gain.gain.setValueAtTime(0.12 * this.sfxVolume * this.masterVolume, time);
    gain.gain.linearRampToValueAtTime(0.12, time + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    lfo.start(time);
    osc1.start(time);
    osc2.start(time);

    lfo.stop(time + dur);
    osc1.stop(time + dur);
    osc2.stop(time + dur);
  }

  // Procedural Crowd Cheer (builds up and dies down)
  playCrowdCheer(intensity: 'low' | 'medium' | 'high' | 'boundary' | 'wicket') {
    const ctx = this.getContext();
    if (!ctx || this.isMuted || this.sfxVolume <= 0) return;

    const time = ctx.currentTime;
    const noise = this.createNoiseBuffer(ctx);
    if (!noise) return;

    const duration = intensity === 'boundary' ? 4.0 : intensity === 'wicket' ? 3.0 : 2.0;
    const maxGain = intensity === 'boundary' ? 0.4 : intensity === 'wicket' ? 0.5 : 0.2;

    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, time);
    filter.Q.setValueAtTime(1.5, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);

    if (intensity === 'boundary') {
      // Fast rise
      gain.gain.linearRampToValueAtTime(maxGain * this.sfxVolume * this.masterVolume, time + 0.3);
      filter.frequency.exponentialRampToValueAtTime(750, time + 0.6);
      gain.gain.setValueAtTime(maxGain * this.sfxVolume * this.masterVolume, time + 2.0);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    } else if (intensity === 'wicket') {
      // Fast drop/gasp followed by huge burst
      gain.gain.linearRampToValueAtTime(maxGain * 0.7 * this.sfxVolume * this.masterVolume, time + 0.1);
      gain.gain.linearRampToValueAtTime(maxGain * 0.1 * this.sfxVolume * this.masterVolume, time + 0.4); // gasp
      gain.gain.exponentialRampToValueAtTime(maxGain * 1.1 * this.sfxVolume * this.masterVolume, time + 0.8); // cheer
      filter.frequency.setValueAtTime(500, time);
      filter.frequency.exponentialRampToValueAtTime(850, time + 1.2);
      gain.gain.setValueAtTime(maxGain * this.sfxVolume * this.masterVolume, time + 1.8);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    } else {
      // Steady cheer
      gain.gain.linearRampToValueAtTime(maxGain * this.sfxVolume * this.masterVolume, time + 0.8);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    }

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    source.start(time);
    source.stop(time + duration);
  }

  // Create ambient background crowd noise loop (low-level stadium hum)
  startStadiumAmbience() {
    const ctx = this.getContext();
    if (!ctx || this.isMuted) return;

    try {
      const time = ctx.currentTime;
      const buffer = this.createNoiseBuffer(ctx);
      if (!buffer) return;

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(250, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.04 * this.sfxVolume * this.masterVolume, time);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      source.start();
      this.ambientSource = source as any;
    } catch (e) {
      console.error("Ambience failed to start", e);
    }
  }

  stopStadiumAmbience() {
    if (this.ambientSource) {
      try {
        (this.ambientSource as any).stop();
      } catch (e) {}
      this.ambientSource = null;
    }
  }

  // Procedural Lobby/Dashboard Sound Track (Continuous chord progression)
  startLobbyMusic() {
    const ctx = this.getContext();
    if (!ctx || this.isMuted || this.musicVolume <= 0) return;
    this.stopLobbyMusic();

    let step = 0;
    const chords = [
      [110, 137.5, 165, 220], // A minor add9 feel
      [110, 132, 165, 220],   // F Major 7
      [98, 122.5, 147, 196],  // G Major
      [110, 137.5, 165, 220], // A minor
    ];

    const playChordStep = () => {
      const now = ctx.currentTime;
      const notes = chords[step % chords.length];
      step++;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq * 2, now); // scale up a bit

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400, now);
        filter.frequency.exponentialRampToValueAtTime(1200, now + 1.5);

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.04 * this.musicVolume * this.masterVolume, now + 0.5 + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 4.0);
      });
    };

    playChordStep();
    this.musicInterval = setInterval(playChordStep, 4000);
  }

  stopLobbyMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  // Helpers
  private createNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    try {
      const bufferSize = ctx.sampleRate * 2; // 2 seconds
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    } catch (e) {
      return null;
    }
  }
}

export const sound = new AudioEngine();
