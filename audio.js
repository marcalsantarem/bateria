/**
 * Sintetizador de Bateria Eletrônica via Web Audio API (sem arquivos de áudio)
 * 8 sons sintetizados: Bumbo, Caixa, Chimbal Fechado, Chimbal Aberto, Prato, Tom Agudo, Tom Grave, Palmas
 */

class DrumSynth {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.noiseBuffer = null;
    this.masterVolume = 0.85;
    this.activeOpenHatGain = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this._createNoiseBuffer(2.0);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    return this.ctx;
  }

  setVolume(normalized) {
    this.masterVolume = Math.max(0, Math.min(1, normalized));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.015);
    }
  }

  _createNoiseBuffer(durationSec) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _createSaturationCurve(amount = 18) {
    const samples = 256;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  trigger(soundId, time) {
    this.init();
    const t = time ?? this.ctx.currentTime;

    switch (soundId) {
      case "kick":
        this._playKick(t);
        break;
      case "snare":
        this._playSnare(t);
        break;
      case "hihatClosed":
        this._playHiHatClosed(t);
        break;
      case "hihatOpen":
        this._playHiHatOpen(t);
        break;
      case "crash":
        this._playCrash(t);
        break;
      case "tomHigh":
        this._playTom(t, 265, 138, 0.25);
        break;
      case "tomLow":
        this._playTom(t, 162, 76, 0.34);
        break;
      case "clap":
        this._playClap(t);
        break;
      default:
        break;
    }
  }

  // 1. Bumbo (Kick) — sub grave com ataque definido e leve saturação
  _playKick(t) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this._createSaturationCurve(10);

    osc.type = "sine";
    osc.frequency.setValueAtTime(155, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.42);

    gain.gain.setValueAtTime(1.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.44);

    osc.connect(shaper);
    shaper.connect(gain);
    gain.connect(this.compressor);

    osc.start(t);
    osc.stop(t + 0.46);

    // Transiente curto de clique para destacar em alto-falantes de celular
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    clickOsc.type = "triangle";
    clickOsc.frequency.setValueAtTime(320, t);
    clickOsc.frequency.exponentialRampToValueAtTime(65, t + 0.02);

    clickGain.gain.setValueAtTime(0.45, t);
    clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);

    clickOsc.connect(clickGain);
    clickGain.connect(this.compressor);

    clickOsc.start(t);
    clickOsc.stop(t + 0.03);
  }

  // 2. Caixa (Snare) — ruído de esteira + corpo tonal
  _playSnare(t) {
    // Esteira (ruído filtrado)
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(1100, t);

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(2400, t);
    bp.Q.setValueAtTime(0.7, t);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.78, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);

    noise.connect(hp);
    hp.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(this.compressor);

    noise.start(t);
    noise.stop(t + 0.21);

    // Corpo da caixa
    const body = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(225, t);
    body.frequency.exponentialRampToValueAtTime(118, t + 0.08);

    bodyGain.gain.setValueAtTime(0.62, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    body.connect(bodyGain);
    bodyGain.connect(this.compressor);

    body.start(t);
    body.stop(t + 0.13);
  }

  // Base metálica estilo TR-808 para chimbais e prato
  _playMetallicHat(t, duration, hpFreq, volume, trackAsOpenHat = false) {
    const ratios = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0];
    const mixGain = this.ctx.createGain();
    mixGain.gain.setValueAtTime(0.16, t);

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(9500, t);
    bp.Q.setValueAtTime(0.9, t);

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(hpFreq, t);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(volume, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + duration);

    ratios.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, t);
      osc.connect(mixGain);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    });

    // Camada de ruído brilhante para realismo
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.45, t);
    noise.connect(noiseGain);
    noiseGain.connect(hp);
    noise.start(t);
    noise.stop(t + duration + 0.02);

    mixGain.connect(bp);
    bp.connect(hp);
    hp.connect(env);
    env.connect(this.compressor);

    if (trackAsOpenHat) {
      this.activeOpenHatGain = env;
    }
  }

  // 3. Chimbal Fechado (Closed Hi-Hat) — corta o chimbal aberto (choke)
  _playHiHatClosed(t) {
    if (this.activeOpenHatGain) {
      try {
        this.activeOpenHatGain.gain.cancelScheduledValues(t);
        this.activeOpenHatGain.gain.setValueAtTime(
          Math.max(0.001, this.activeOpenHatGain.gain.value),
          t
        );
        this.activeOpenHatGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
      } catch (_) {
        // Ignora caso o nó já tenha finalizado
      }
      this.activeOpenHatGain = null;
    }
    this._playMetallicHat(t, 0.055, 7200, 0.52, false);
  }

  // 4. Chimbal Aberto (Open Hi-Hat)
  _playHiHatOpen(t) {
    this._playMetallicHat(t, 0.36, 6400, 0.52, true);
  }

  // 5. Prato (Crash Cymbal) — ataque brilhante com decaimento longo
  _playCrash(t) {
    const duration = 1.25;
    const ratios = [263, 381, 452, 621, 795, 1080];
    const oscBus = this.ctx.createGain();
    oscBus.gain.setValueAtTime(0.14, t);

    ratios.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, t);
      osc.connect(oscBus);
      osc.start(t);
      osc.stop(t + duration + 0.05);
    });

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.75, t);
    noise.connect(noiseGain);
    noise.start(t);
    noise.stop(t + duration + 0.05);

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(3800, t);

    const shimmer = this.ctx.createBiquadFilter();
    shimmer.type = "peaking";
    shimmer.frequency.setValueAtTime(8200, t);
    shimmer.gain.setValueAtTime(5, t);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.55, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.001, t + duration);

    oscBus.connect(hp);
    noiseGain.connect(hp);
    hp.connect(shimmer);
    shimmer.connect(env);
    env.connect(this.compressor);
  }

  // 6 & 7. Tons (Tom Agudo e Tom Grave)
  _playTom(t, startFreq, endFreq, duration) {
    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const harmGain = this.ctx.createGain();
    const env = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration * 0.65);

    harmonic.type = "triangle";
    harmonic.frequency.setValueAtTime(startFreq * 1.5, t);
    harmonic.frequency.exponentialRampToValueAtTime(endFreq * 1.5, t + duration * 0.5);
    harmGain.gain.setValueAtTime(0.18, t);

    env.gain.setValueAtTime(0.82, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(env);
    harmonic.connect(harmGain);
    harmGain.connect(env);
    env.connect(this.compressor);

    osc.start(t);
    harmonic.start(t);
    osc.stop(t + duration + 0.02);
    harmonic.stop(t + duration + 0.02);
  }

  // 8. Palmas (Clap) — múltiplos micro-disparos de ruído + cauda reverberante
  _playClap(t) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1250, t);
    filter.Q.setValueAtTime(1.6, t);

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(500, t);

    const masterClap = this.ctx.createGain();
    masterClap.gain.setValueAtTime(0.85, t);

    filter.connect(hp);
    hp.connect(masterClap);
    masterClap.connect(this.compressor);

    // 3 estalos rápidos (0ms, 11ms, 22ms) + cauda principal (30ms)
    const bursts = [
      { offset: 0.0, dur: 0.018, peak: 0.85 },
      { offset: 0.011, dur: 0.018, peak: 0.78 },
      { offset: 0.022, dur: 0.02, peak: 0.85 },
      { offset: 0.031, dur: 0.22, peak: 0.95 },
    ];

    bursts.forEach(({ offset, dur, peak }) => {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const env = this.ctx.createGain();
      const start = t + offset;
      env.gain.setValueAtTime(0.001, start);
      env.gain.linearRampToValueAtTime(peak, start + 0.002);
      env.gain.exponentialRampToValueAtTime(0.001, start + dur);

      noise.connect(env);
      env.connect(filter);

      noise.start(start);
      noise.stop(start + dur + 0.015);
    });
  }
}

window.DrumSynth = DrumSynth;
