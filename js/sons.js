// Web Audio API synthesizer + optional MP3 loader for Quarto da Selene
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
      boaNoite: null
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

    // Speaker song state ("Mega Hair" chorus @ 133 BPM, 4/4 or optional audio/mega-hair.mp3)
    this.bpm = 133;
    this.beatDur = 60 / this.bpm;
    this.songPlaying = false;
    this.songTimer = null;
    this.songEndTimer = null;
    this.songStartTime = 0;
    this.songStep = 0;
    this.songTotalSteps = 128; // 8 bars * 16 sixteenth-notes
    this.songNodes = [];
    this.onSongEndCallback = null;
    this.songAudioEl = null;
    this.songSourceNode = null;
    this.songAnalyser = null;
    this.songAnalyserData = null;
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
      return this.ctx.resume().then(finalizeUnlock).catch(() => false);
    }
    return Promise.resolve(finalizeUnlock());
  }

  _preloadOptionalMp3s() {
    if (this.mp3PreloadStarted || !this.ctx) return;
    this.mp3PreloadStarted = true;

    // Skip fetch on file:// to avoid CORS console noise; procedural Web Audio handles it seamlessly
    if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
      return;
    }

    const entries = [
      ['musica', 'audio/musica.mp3'],
      ['porta', 'audio/porta.mp3'],
      ['boaNoite', 'audio/boa-noite-italo.mp3']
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
      [146.83, 220.00, 277.18, 329.63], // Dmaj7 (D3, A3, C#4, E4)
      [123.47, 185.00, 220.00, 293.66], // Bm7   (B2, F#3, A3, D4)
      [98.00,  196.00, 246.94, 329.63], // Gmaj9 (G2, G3, B3, E4)
      [110.00, 164.81, 220.00, 277.18], // Aadd9 (A2, E3, A3, C#4)
      [164.81, 246.94, 293.66, 369.99], // Em9   (E3, B3, D4, F#4)
      [185.00, 220.00, 277.18, 329.63]  // F#m7  (F#3, A3, C#4, E4)
    ];

    const celestaScale = [
      587.33,  // D5
      659.25,  // E5
      739.99,  // F#5
      880.00,  // A5
      987.77,  // B5
      1174.66, // D6
      1318.51, // E6
      1479.98  // F#6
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
      try { this.ambientMp3Source.stop(); } catch (_) {}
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

  // Tries audio/mega-hair.mp3 first (with optional AnalyserNode), falls back seamlessly to synthesized 133 BPM chorus
  playSpeakerSong(onEnded) {
    if (!this._ready()) return;
    if (this.songPlaying) {
      this.stopSpeakerSong();
    }

    this.onSongEndCallback = typeof onEnded === 'function' ? onEnded : null;
    this.songPlaying = true;
    this.songStartTime = this.ctx.currentTime;

    // Duck ambient smoothly
    this._rampAmbientGain(0.4);

    let fallbackTriggered = false;
    const triggerFallback = () => {
      if (fallbackTriggered || !this.songPlaying) return;
      fallbackTriggered = true;
      this._cleanupSongAudioEl();
      this._startSynthSpeakerSong();
    };

    try {
      const audioEl = new Audio('audio/mega-hair.mp3');
      audioEl.preload = 'auto';
      audioEl.muted = this.muted;
      audioEl.volume = this.dimmed ? 0.35 : 0.85;
      this.songAudioEl = audioEl;

      audioEl.onended = () => {
        if (this.songPlaying && this.songAudioEl === audioEl) {
          this.stopSpeakerSong(true);
        }
      };

      audioEl.onerror = () => {
        if (this.songPlaying && this.songAudioEl === audioEl) {
          triggerFallback();
        }
      };

      // Connect to AnalyserNode when same-origin/CORS permits; otherwise play directly with 133 BPM pulse
      try {
        const src = this.ctx.createMediaElementSource(audioEl);
        const analyser = this.ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        src.connect(analyser);
        analyser.connect(this.songGain);
        this.songSourceNode = src;
        this.songAnalyser = analyser;
        this.songAnalyserData = new Uint8Array(analyser.frequencyBinCount);
        audioEl.volume = 1.0;

        const now = this.ctx.currentTime;
        this.songGain.gain.cancelScheduledValues(now);
        this.songGain.gain.setValueAtTime(this.songGain.gain.value, now);
        this.songGain.gain.linearRampToValueAtTime(this.dimmed ? 0.32 : 0.78, now + 0.25);
      } catch (_) {
        this.songSourceNode = null;
        this.songAnalyser = null;
        this.songAnalyserData = null;
      }

      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (this.songPlaying && this.songAudioEl === audioEl) {
            triggerFallback();
          }
        });
      }
    } catch (_) {
      triggerFallback();
    }
  }

  _cleanupSongAudioEl() {
    if (this.songAudioEl) {
      this.songAudioEl.onended = null;
      this.songAudioEl.onerror = null;
      try {
        this.songAudioEl.pause();
        this.songAudioEl.currentTime = 0;
      } catch (_) {}
      this.songAudioEl = null;
    }
    if (this.songSourceNode) {
      try { this.songSourceNode.disconnect(); } catch (_) {}
      this.songSourceNode = null;
    }
    if (this.songAnalyser) {
      try { this.songAnalyser.disconnect(); } catch (_) {}
      this.songAnalyser = null;
    }
    this.songAnalyserData = null;
  }

  // Synthesized instrumental chorus of "Mega Hair" (Netto Brito part. Luan Pereira)
  // 133 BPM, 4/4, chord progression: D -> A -> Em -> Gm6
  _startSynthSpeakerSong() {
    if (!this.songPlaying || !this._ready()) return;
    this.songStep = 0;
    this.songNodes = [];

    const now = this.ctx.currentTime;
    this.songStartTime = now + 0.06;

    this.songGain.gain.cancelScheduledValues(now);
    this.songGain.gain.setValueAtTime(this.songGain.gain.value, now);
    this.songGain.gain.linearRampToValueAtTime(this.dimmed ? 0.32 : 0.78, now + 0.25);

    const sixteenth = this.beatDur / 4;

    // 4 chords (1 bar = 16 sixteenth steps each): D -> A -> Em -> Gm6
    const chords = [
      { root: 73.42, notes: [293.66, 369.99, 440.00] },         // D  (bass D2)
      { root: 55.00, notes: [220.00, 277.18, 329.63] },         // A  (bass A1)
      { root: 82.41, notes: [329.63, 392.00, 493.88] },         // Em (bass E2)
      { root: 98.00, notes: [293.66, 349.23, 392.00, 466.16] }  // Gm6 (bass G2)
    ];

    const melodyPhrase = {
      // Bar 1: D
      0:  [739.99, 3],
      3:  [659.25, 2],
      6:  [587.33, 3],
      10: [659.25, 3],
      13: [739.99, 3],
      // Bar 2: A
      16: [659.25, 4],
      22: [554.37, 3],
      26: [587.33, 3],
      30: [659.25, 2],
      // Bar 3: Em
      32: [587.33, 3],
      35: [493.88, 3],
      38: [587.33, 3],
      42: [659.25, 3],
      45: [783.99, 3],
      // Bar 4: Gm6
      48: [698.46, 4],
      54: [587.33, 3],
      58: [466.16, 4],
      62: [587.33, 2]
    };

    const lookaheadSec = 0.25;
    const scheduleAhead = () => {
      if (!this.songPlaying || !this._ready()) return;
      const curTime = this.ctx.currentTime;

      while (this.songStep < this.songTotalSteps) {
        const stepTime = this.songStartTime + this.songStep * sixteenth;
        if (stepTime > curTime + lookaheadSec) break;

        const barIndex = Math.floor(this.songStep / 16) % 4;
        const stepInBar = this.songStep % 16;
        const phraseStep = this.songStep % 64;
        const chord = chords[barIndex];

        if (stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 12) {
          const bassDur = stepInBar === 0 ? sixteenth * 5.2 : sixteenth * 3.2;
          this._playSongBass(chord.root, stepTime, bassDur);
        }

        if (stepInBar === 0 || stepInBar === 6 || stepInBar === 8) {
          this._playArrochaKick(stepTime, stepInBar === 0 ? 0.55 : 0.42);
        }
        if (stepInBar === 4 || stepInBar === 12) {
          this._playArrochaRim(stepTime, 0.28);
        } else if (stepInBar === 14) {
          this._playArrochaRim(stepTime, 0.14);
        }
        if (stepInBar % 2 === 0) {
          this._playSoftHat(stepTime, stepInBar % 4 === 2 ? 0.04 : 0.022);
        }

        if (stepInBar === 2 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
          this._playSongCompChord(chord.notes, stepTime, sixteenth * 2.2);
        }

        const mel = melodyPhrase[phraseStep];
        if (mel) {
          this._playSongLead(mel[0], stepTime, mel[1] * sixteenth * 0.95);
        }

        this.songStep++;
      }

      if (this.songStep >= this.songTotalSteps && !this.songEndTimer) {
        const remainingMs = Math.max(
          100,
          (this.songStartTime + this.songTotalSteps * sixteenth - this.ctx.currentTime) * 1000 + 150
        );
        this.songEndTimer = setTimeout(() => {
          this.stopSpeakerSong(true);
        }, remainingMs);
      }
    };

    scheduleAhead();
    this.songTimer = setInterval(scheduleAhead, 60);
  }

  stopSpeakerSong(naturalEnd = false) {
    if (!this.songPlaying) return;
    this.songPlaying = false;

    this._cleanupSongAudioEl();

    if (this.songTimer) {
      clearInterval(this.songTimer);
      this.songTimer = null;
    }
    if (this.songEndTimer) {
      clearTimeout(this.songEndTimer);
      this.songEndTimer = null;
    }

    if (this.ctx && this.songGain) {
      const now = this.ctx.currentTime;
      this.songGain.gain.cancelScheduledValues(now);
      this.songGain.gain.setValueAtTime(this.songGain.gain.value, now);
      this.songGain.gain.linearRampToValueAtTime(0, now + 0.25);
    }

    const nodesToStop = this.songNodes.splice(0);
    setTimeout(() => {
      nodesToStop.forEach((n) => {
        try { n.stop(); } catch (_) {}
      });
    }, 280);

    this._rampAmbientGain(0.8);

    if (naturalEnd && this.onSongEndCallback) {
      const cb = this.onSongEndCallback;
      this.onSongEndCallback = null;
      cb();
    } else {
      this.onSongEndCallback = null;
    }
  }

  isSpeakerPlaying() {
    return this.songPlaying;
  }

  getBeatPulse() {
    if (!this.songPlaying || !this.ctx || this.muted) return 0;
    if (this.songAudioEl && this.songAnalyser && this.songAnalyserData) {
      this.songAnalyser.getByteFrequencyData(this.songAnalyserData);
      let sum = 0;
      const bins = Math.min(8, this.songAnalyserData.length);
      for (let i = 0; i < bins; i++) {
        sum += this.songAnalyserData[i];
      }
      const avg = bins > 0 ? sum / bins : 0;
      return Math.min(1, Math.pow(avg / 180, 1.3));
    }
    const elapsed = this.ctx.currentTime - this.songStartTime;
    if (elapsed < 0) return 0;
    const beatPhase = (elapsed / this.beatDur) % 1;
    return Math.pow(Math.max(0, 1 - beatPhase * 1.75), 2);
  }

  _trackSongNode(node) {
    this.songNodes.push(node);
    if (this.songNodes.length > 160) {
      this.songNodes.shift();
    }
  }

  _playSongBass(freq, time, dur) {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.32, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc1.connect(gain);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.songGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
    this._trackSongNode(osc1);
    this._trackSongNode(osc2);
  }

  _playArrochaKick(time, level) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.11);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);

    osc.connect(gain);
    gain.connect(this.songGain);
    osc.start(time);
    osc.stop(time + 0.24);
    this._trackSongNode(osc);
  }

  _playArrochaRim(time, level) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(430, time);
    osc.frequency.exponentialRampToValueAtTime(210, time + 0.045);

    oscGain.gain.setValueAtTime(0.0001, time);
    oscGain.gain.linearRampToValueAtTime(level * 0.7, time + 0.003);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);

    osc.connect(oscGain);
    oscGain.connect(this.songGain);
    osc.start(time);
    osc.stop(time + 0.07);
    this._trackSongNode(osc);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900, time);
      bp.Q.setValueAtTime(1.8, time);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, time);
      nGain.gain.linearRampToValueAtTime(level * 0.35, time + 0.002);
      nGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.songGain);
      noise.start(time);
      noise.stop(time + 0.055);
      this._trackSongNode(noise);
    }
  }

  _playSoftHat(time, level) {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6200, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.songGain);
    noise.start(time);
    noise.stop(time + 0.04);
    this._trackSongNode(noise);
  }

  _playSongCompChord(notes, time, dur) {
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, time);
    filter.frequency.exponentialRampToValueAtTime(520, time + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.06, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    filter.connect(gain);
    gain.connect(this.songGain);

    notes.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.02);
      this._trackSongNode(osc);
    });
  }

  _playSongLead(freq, time, dur) {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq, time);
    osc2.detune.setValueAtTime(5, time);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.2, time);
    lfoGain.gain.setValueAtTime(3.8, time);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1550, time);
    filter.frequency.exponentialRampToValueAtTime(880, time + dur);
    filter.Q.setValueAtTime(0.9, time);

    const osc2Mix = ctx.createGain();
    osc2Mix.gain.setValueAtTime(0.32, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.16, time + 0.025);
    gain.gain.setValueAtTime(0.14, time + Math.max(0.04, dur * 0.65));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc1.connect(filter);
    osc2.connect(osc2Mix);
    osc2Mix.connect(filter);
    filter.connect(gain);
    gain.connect(this.songGain);

    osc1.start(time);
    osc2.start(time);
    lfo.start(time);
    osc1.stop(time + dur + 0.03);
    osc2.stop(time + dur + 0.03);
    lfo.stop(time + dur + 0.03);

    this._trackSongNode(osc1);
    this._trackSongNode(osc2);
    this._trackSongNode(lfo);
  }

  // ---- Short soft SFX methods ----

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
    const notes = [587.33, 739.99, 880.00, 1174.66];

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

    [1318.51, 1760.00, 2093.00].forEach((f, idx) => {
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
