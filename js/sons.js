// Efeitos e ambiente em Web Audio. O refrão usa a gravação local.
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.muted = false;
    this.dimmed = false;

    this.masterGain = null;
    this.compressor = null;
    this.ambientGain = null;
    this.songGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    // Optional MP3 buffers (transparent fallback to procedural Web Audio if unavailable)
    this.mp3Buffers = {
      musica: null,
      porta: null,
      boaNoite: null,
    };
    this.mp3PreloadStarted = false;
    this.ambientMp3Source = null;
    this.endingPlayedOnce = false;

    // Procedural ambient state
    this.ambientRunning = false;
    this.ambientTimer = null;
    this.ambientStep = 0;
    this.ambientDelay = null;
    this.ambientDelayFeedback = null;

    this.songAudioEl = new Audio('audio/mega-hair.mp3');
    this.songAudioEl.preload = 'none';
    this.songPlaying = false;
    this.songAudioEl.onended = () => this.stopSpeakerSong();
    this.songAudioEl.onerror = () => {
      if (this.songPlaying) this._speakerError();
    };
  }

  // Safely ensure AudioContext exists and is resumed on first user gesture
  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return Promise.resolve(false);
      this.ctx = new AudioCtx();
      this._setupBuses();
    }

    const finalizeUnlock = () => {
      if (!this.unlocked && this.ctx) {
        try {
          const buffer = this.ctx.createBuffer(1, 1, 22050);
          const source = this.ctx.createBufferSource();
          source.buffer = buffer;
          source.connect(this.ctx.destination);
          source.start(0);
        } catch (_) {
          // Ignore if already unlocked
        }
        this.unlocked = true;
      }
      this._preloadOptionalMp3s();
      return true;
    };

    if (this.ctx.state === 'suspended') {
      return this.ctx
        .resume()
        .then(finalizeUnlock)
        .catch(() => false);
    }
    return Promise.resolve(finalizeUnlock());
  }

  _preloadOptionalMp3s() {
    if (this.mp3PreloadStarted || !this.ctx) return;
    this.mp3PreloadStarted = true;
    this.songAudioEl.preload = 'auto';
    this.songAudioEl.load();

    // Skip fetch on file:// to avoid CORS console noise; procedural Web Audio handles it seamlessly
    if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
      return;
    }

    const entries = [
      ['musica', 'audio/musica.mp3'],
      ['porta', 'audio/porta.mp3'],
      ['boaNoite', 'audio/boa-noite-italo.mp3'],
    ];

    entries.forEach(([key, url]) => {
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => (arr && this.ctx ? this.ctx.decodeAudioData(arr) : null))
        .then((decoded) => {
          if (decoded) {
            this.mp3Buffers[key] = decoded;
          }
        })
        .catch(() => {
          // Silent fallback to procedural Web Audio synthesis
        });
    });
  }

  _setupBuses() {
    const ctx = this.ctx;

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-12, ctx.currentTime);
    this.compressor.knee.setValueAtTime(18, ctx.currentTime);
    this.compressor.ratio.setValueAtTime(4, ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.005, ctx.currentTime);
    this.compressor.release.setValueAtTime(0.15, ctx.currentTime);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.9, ctx.currentTime);

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(this._getTargetAmbientGain(), ctx.currentTime);

    this.songGain = ctx.createGain();
    this.songGain.gain.setValueAtTime(0, ctx.currentTime);

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.setValueAtTime(0.75, ctx.currentTime);

    // Gentle filtered delay for ambient celesta notes
    this.ambientDelay = ctx.createDelay(1.0);
    this.ambientDelay.delayTime.setValueAtTime(0.42, ctx.currentTime);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(1400, ctx.currentTime);
    this.ambientDelayFeedback = ctx.createGain();
    this.ambientDelayFeedback.gain.setValueAtTime(0.28, ctx.currentTime);

    this.ambientDelay.connect(delayFilter);
    delayFilter.connect(this.ambientDelayFeedback);
    this.ambientDelayFeedback.connect(this.ambientDelay);
    delayFilter.connect(this.ambientGain);

    this.ambientGain.connect(this.compressor);
    this.songGain.connect(this.compressor);
    this.sfxGain.connect(this.compressor);

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Pre-generate short noise buffer for soft percussive/fabric SFX
    const length = Math.floor(ctx.sampleRate * 1.0);
    this.noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  _ready() {
    if (!this.ctx || !this.unlocked) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _getTargetAmbientGain() {
    if (this.songPlaying) return this.dimmed ? 0.08 : 0.14;
    return this.dimmed ? 0.32 : 0.82;
  }

  _rampAmbientGain(duration = 0.6) {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
    this.ambientGain.gain.linearRampToValueAtTime(this._getTargetAmbientGain(), now + duration);
  }

  setMuted(bool) {
    this.muted = Boolean(bool);
    if (this.songAudioEl) {
      this.songAudioEl.muted = this.muted;
    }
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(this.muted ? 0 : 0.9, now + 0.08);
  }

  dimForEnding(bool) {
    this.dimmed = Boolean(bool);
    this._rampAmbientGain(1.0);
    if (this.songAudioEl && !this.songSourceNode) {
      this.songAudioEl.volume = this.dimmed ? 0.35 : 0.85;
    }
    if (this.ctx && this.songGain && this.songPlaying) {
      const now = this.ctx.currentTime;
      this.songGain.gain.cancelScheduledValues(now);
      this.songGain.gain.setValueAtTime(this.songGain.gain.value, now);
      this.songGain.gain.linearRampToValueAtTime(this.dimmed ? 0.32 : 0.78, now + 1.0);
    }

    if (this.dimmed && !this.endingPlayedOnce && this._ready()) {
      this.endingPlayedOnce = true;
      if (this.mp3Buffers.boaNoite) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.mp3Buffers.boaNoite;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.45, this.ctx.currentTime);
        src.connect(g);
        g.connect(this.sfxGain);
        src.start(this.ctx.currentTime + 0.15);
      }
    } else if (!this.dimmed) {
      this.endingPlayedOnce = false;
    }
  }

  // Soft romantic ambient loop: uses audio/musica.mp3 if decoded, otherwise procedural pads + celesta
  startAmbient() {
    if (!this._ready() || this.ambientRunning) return;
    this.ambientRunning = true;
    this._rampAmbientGain(1.2);

    if (this.mp3Buffers.musica) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.mp3Buffers.musica;
      src.loop = true;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.55, this.ctx.currentTime);
      src.connect(g);
      g.connect(this.ambientGain);
      src.start(this.ctx.currentTime);
      this.ambientMp3Source = src;
      return;
    }

    const chordPool = [
      [146.83, 220.0, 277.18, 329.63], // Dmaj7 (D3, A3, C#4, E4)
      [123.47, 185.0, 220.0, 293.66], // Bm7   (B2, F#3, A3, D4)
      [98.0, 196.0, 246.94, 329.63], // Gmaj9 (G2, G3, B3, E4)
      [110.0, 164.81, 220.0, 277.18], // Aadd9 (A2, E3, A3, C#4)
      [164.81, 246.94, 293.66, 369.99], // Em9   (E3, B3, D4, F#4)
      [185.0, 220.0, 277.18, 329.63], // F#m7  (F#3, A3, C#4, E4)
    ];

    const celestaScale = [
      587.33, // D5
      659.25, // E5
      739.99, // F#5
      880.0, // A5
      987.77, // B5
      1174.66, // D6
      1318.51, // E6
      1479.98, // F#6
    ];

    const scheduleTick = () => {
      if (!this.ambientRunning || !this._ready()) return;
      const now = this.ctx.currentTime;

      const chordIdx = (this.ambientStep + (Math.random() < 0.25 ? 1 : 0)) % chordPool.length;
      const chord = chordPool[chordIdx];
      this.ambientStep = (this.ambientStep + 1) % chordPool.length;
      this._playAmbientPad(chord, now + 0.05, 5.4);

      const noteCount = Math.random() < 0.65 ? 2 : 1;
      for (let i = 0; i < noteCount; i++) {
        const offset = 0.6 + i * (1.5 + Math.random() * 1.3) + Math.random() * 0.5;
        const freq = celestaScale[Math.floor(Math.random() * celestaScale.length)];
        const vel = 0.032 + Math.random() * 0.025;
        this._playCelestaNote(freq, now + offset, vel);
      }
    };

    scheduleTick();
    this.ambientTimer = setInterval(scheduleTick, 4600);
  }

  stopAmbient() {
    this.ambientRunning = false;
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.ambientMp3Source) {
      try {
        this.ambientMp3Source.stop();
      } catch (_) {}
      this.ambientMp3Source = null;
    }
  }

  _playAmbientPad(freqs, startTime, duration) {
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, startTime);
    filter.frequency.linearRampToValueAtTime(680, startTime + duration * 0.5);
    filter.frequency.linearRampToValueAtTime(460, startTime + duration);
    filter.Q.setValueAtTime(0.6, startTime);

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, startTime);
    padGain.gain.linearRampToValueAtTime(0.055, startTime + 1.6);
    padGain.gain.setValueAtTime(0.055, startTime + duration - 2.0);
    padGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    filter.connect(padGain);
    padGain.connect(this.ambientGain);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, startTime);
      osc.detune.setValueAtTime((idx - 1.5) * 3.5, startTime);
      osc.connect(filter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    });
  }

  _playCelestaNote(freq, startTime, gainVal) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const noteGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, startTime);

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(gainVal, startTime + 0.025);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.4);

    osc.connect(noteGain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(noteGain);

    noteGain.connect(this.ambientGain);
    if (this.ambientDelay) {
      noteGain.connect(this.ambientDelay);
    }

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + 2.5);
    overtone.stop(startTime + 2.5);
  }

  playSpeakerSong(onError) {
    if (this.songPlaying) return this.stopSpeakerSong();
    if (!this._ready()) return onError();
    this.onSongError = onError;
    const el = this.songAudioEl;
    if (!this.songSourceNode && location.protocol !== 'file:') {
      this.songAnalyser = this.ctx.createAnalyser();
      this.songAnalyser.fftSize = 512;
      this.songAnalyser.smoothingTimeConstant = 0.55;
      this.spectrum = new Uint8Array(this.songAnalyser.frequencyBinCount);
      this.songSourceNode = this.ctx.createMediaElementSource(el);
      this.songSourceNode.connect(this.songAnalyser).connect(this.songGain);
    }
    const level = this.dimmed ? 0.32 : 0.78;
    if (this.songSourceNode) {
      this.songGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.songGain.gain.value = level;
    } else el.volume = level;
    if (el.error) el.load();
    this.songPlaying = true;
    this._rampAmbientGain(0.35);
    el.play().catch((err) => {
      if (this.songPlaying && err.name !== 'AbortError') this._speakerError();
    });
  }

  _speakerError() {
    this.stopSpeakerSong();
    this.onSongError();
  }

  stopSpeakerSong() {
    this.songPlaying = false;
    this.songAudioEl.pause();
    this.songAudioEl.currentTime = 0;
    this._rampAmbientGain(0.8);
  }

  getBeatPulse() {
    if (!this.songPlaying || !this.songAnalyser || this.muted) return 0;
    this.songAnalyser.getByteFrequencyData(this.spectrum);
    return Math.pow((this.spectrum[1] + this.spectrum[2]) / 510, 4);
  }

  playHandle() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.05);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.045);
    osc2.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    gain2.gain.setValueAtTime(0.0001, now + 0.045);
    gain2.gain.linearRampToValueAtTime(0.1, now + 0.05);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc2.connect(gain2);
    gain2.connect(this.sfxGain);
    osc2.start(now + 0.045);
    osc2.stop(now + 0.12);
  }

  playDoorOpen() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (this.mp3Buffers.porta) {
      const src = ctx.createBufferSource();
      src.buffer = this.mp3Buffers.porta;
      src.connect(this.sfxGain);
      src.start(now);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.35);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.42);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(360, now);
      lp.frequency.linearRampToValueAtTime(720, now + 0.18);
      lp.frequency.linearRampToValueAtTime(240, now + 0.48);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.12, now + 0.12);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      noise.connect(lp);
      lp.connect(nGain);
      nGain.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.52);
    }
  }

  playDiscover() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66];

    notes.forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  playPC() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25];

    notes.forEach((f, idx) => {
      const t = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  playControllers() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    [0, 0.09].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 780 : 940, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.035);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.06);
    });
  }

  playNailPolish() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    [1318.51, 1760.0, 2093.0].forEach((f, idx) => {
      const t = now + idx * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  playMotorcycle() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.linearRampToValueAtTime(125, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.45);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.linearRampToValueAtTime(480, now + 0.16);
    filter.frequency.linearRampToValueAtTime(220, now + 0.45);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playBed() {
    if (!this._ready() || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(450, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    noise.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.32);
  }

  playClothes() {
    if (!this._ready() || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.Q.setValueAtTime(1.2, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.24);
  }

  playWindow() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(520, now);
      bp.frequency.linearRampToValueAtTime(840, now + 0.25);
      bp.frequency.linearRampToValueAtTime(420, now + 0.55);
      bp.Q.setValueAtTime(1.4, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.09, now + 0.16);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.6);
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now + 0.06);
    gain.gain.setValueAtTime(0.0001, now + 0.06);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now + 0.06);
    osc.stop(now + 0.68);
  }

  playLampSwitch(isOn) {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isOn ? 1120 : 760, now);
    osc.frequency.exponentialRampToValueAtTime(isOn ? 680 : 380, now + 0.035);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }
}

if (typeof window !== 'undefined') {
  window.AudioEngine = AudioEngine;
}
