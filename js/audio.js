(function (global) {
  'use strict';

  // Pentatonic-minor / synthwave arcade loop notes (Hz)
  const MENU_BASS = [110, 0, 110, 0, 130.81, 0, 146.83, 0, 98, 0, 98, 0, 130.81, 0, 110, 0];
  const RACE_BASS = [110, 110, 0, 110, 130.81, 130.81, 0, 130.81, 146.83, 146.83, 0, 146.83, 98, 98, 130.81, 123.47];
  const RACE_ARP = [440, 523.25, 659.25, 523.25, 392, 493.88, 587.33, 493.88, 440, 523.25, 659.25, 783.99, 659.25, 523.25, 493.88, 392];

  function TypeRushAudio() {
    this.enabled = true;
    this.musicVolume = 0.45;
    this.sfxVolume = 0.8;
    this.musicMode = 'menu';

    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.musicTimerId = null;
    this.musicStep = 0;
    this.nextStepTime = 0;

    this.engineActive = false;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.noiseBuffer = null;

    this.nitroLoopActive = false;
    this.nitroNodes = null;
  }

  TypeRushAudio.prototype._clampVol = function (val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.min(1, num));
  };

  TypeRushAudio.prototype._ensureCtx = function () {
    if (!this.ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this._applyGains();
      } catch (_err) {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(function () {});
    }
    return this.ctx;
  };

  TypeRushAudio.prototype._applyGains = function () {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const masterLevel = this.enabled ? 1 : 0;
    this.masterGain.gain.setTargetAtTime(masterLevel, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.28, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.02);
  };

  TypeRushAudio.prototype.setEnabled = function (enabled) {
    this.enabled = Boolean(enabled);
    this._applyGains();
    if (!this.enabled) {
      this.stopEngine();
      this.stopNitroLoop();
    }
    if (!this.enabled || this.musicVolume <= 0) {
      this._stopMusicScheduler();
    } else if (this.ctx && this.ctx.state === 'running') {
      this._startMusicScheduler();
    }
  };

  TypeRushAudio.prototype.setMusicVolume = function (vol) {
    this.musicVolume = this._clampVol(vol);
    this._applyGains();
    if (this.musicVolume <= 0) {
      this._stopMusicScheduler();
    } else if (this.enabled && this.ctx) {
      this._startMusicScheduler();
    }
  };

  TypeRushAudio.prototype.setSfxVolume = function (vol) {
    this.sfxVolume = this._clampVol(vol);
    this._applyGains();
    if (this.sfxVolume <= 0) {
      this.stopEngine();
      this.stopNitroLoop();
    }
  };

  TypeRushAudio.prototype.setMusicMode = function (mode) {
    this.musicMode = mode === 'race' ? 'race' : 'menu';
  };

  TypeRushAudio.prototype.unlockAndStartMusic = function () {
    if (!this.enabled || this.musicVolume <= 0) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    this._applyGains();
    this._startMusicScheduler();
  };

  TypeRushAudio.prototype._startMusicScheduler = function () {
    if (this.musicTimerId !== null) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;

    this.nextStepTime = ctx.currentTime + 0.05;
    const self = this;
    this.musicTimerId = setInterval(function () {
      self._scheduleMusicNotes();
    }, 50);
  };

  TypeRushAudio.prototype._stopMusicScheduler = function () {
    if (this.musicTimerId !== null) {
      clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  };

  TypeRushAudio.prototype._scheduleMusicNotes = function () {
    if (!this.ctx || !this.enabled || this.musicVolume <= 0) return;
    if (this.ctx.state !== 'running') return;

    const stepDur = this.musicMode === 'race' ? 0.135 : 0.19;
    while (this.nextStepTime < this.ctx.currentTime + 0.18) {
      const stepIdx = this.musicStep % 16;
      const bassFreq = this.musicMode === 'race' ? RACE_BASS[stepIdx] : MENU_BASS[stepIdx];
      if (bassFreq > 0) {
        this._musicNote(bassFreq, this.nextStepTime, stepDur * 0.85, 'triangle', 0.36);
      }

      if (this.musicMode === 'race' && stepIdx % 2 === 0) {
        const arpFreq = RACE_ARP[stepIdx];
        this._musicNote(arpFreq, this.nextStepTime, stepDur * 0.72, 'sine', 0.18);
      } else if (this.musicMode === 'menu' && stepIdx % 4 === 0) {
        const padFreq = RACE_ARP[stepIdx] * 0.5;
        this._musicNote(padFreq, this.nextStepTime, stepDur * 1.6, 'sine', 0.12);
      }

      this.nextStepTime += stepDur;
      this.musicStep = (this.musicStep + 1) % 16;
    }
  };

  TypeRushAudio.prototype._musicNote = function (freq, startTime, duration, type, level) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.musicMode === 'race' ? 1450 : 900, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(level, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  };

  TypeRushAudio.prototype._tone = function (freq, duration, type, gainVal, endFreq) {
    if (!this.enabled || this.sfxVolume <= 0) return;
    const ctx = this._ensureCtx();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(gainVal || 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + duration);
  };

  TypeRushAudio.prototype.playCountdownTick = function (isGo) {
    if (isGo) {
      this._tone(660, 0.22, 'triangle', 0.09, 880);
    } else {
      this._tone(420, 0.1, 'sine', 0.06);
    }
  };

  TypeRushAudio.prototype.playWordCorrect = function (streak) {
    const baseFreq = 520 + Math.min(streak || 0, 12) * 18;
    this._tone(baseFreq, 0.06, 'triangle', 0.045, baseFreq + 90);
  };

  TypeRushAudio.prototype.playWordError = function () {
    this._tone(180, 0.12, 'sawtooth', 0.04, 120);
  };

  TypeRushAudio.prototype.playNitroReady = function () {
    const self = this;
    self._tone(587.33, 0.08, 'triangle', 0.055, 740);
    setTimeout(function () { self._tone(880, 0.14, 'triangle', 0.06, 1046.5); }, 70);
  };

  TypeRushAudio.prototype.playNitroBoost = function () {
    this._tone(190, 0.34, 'sawtooth', 0.065, 620);
    this._tone(380, 0.28, 'triangle', 0.06, 980);
  };

  TypeRushAudio.prototype.playTurboPad = function () {
    const self = this;
    self._tone(480, 0.08, 'triangle', 0.06, 760);
    setTimeout(function () { self._tone(780, 0.14, 'triangle', 0.065, 1180); }, 55);
  };

  TypeRushAudio.prototype.playSlipstreamEnter = function () {
    this._tone(320, 0.14, 'sine', 0.032, 540);
  };

  TypeRushAudio.prototype._getNoiseBuffer = function (ctx) {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  };

  TypeRushAudio.prototype.startEngine = function () {
    if (!this.enabled || this.sfxVolume <= 0 || this.engineActive) return;
    const ctx = this._ensureCtx();
    if (!ctx || !this.sfxGain) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(56, now);

      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(28, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(250, now);
      filter.Q.setValueAtTime(2.0, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.setTargetAtTime(0.014, now, 0.08);

      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      subOsc.start(now);

      this.engineOsc = osc;
      this.engineSubOsc = subOsc;
      this.engineFilter = filter;
      this.engineGain = gain;
      this.engineActive = true;
    } catch (_err) {
      this.engineActive = false;
    }
  };

  TypeRushAudio.prototype.updateEngine = function (speedKmh, nitroActive, revBoost) {
    if (!this.enabled || this.sfxVolume <= 0) {
      if (this.engineActive) this.stopEngine();
      if (this.nitroLoopActive) this.stopNitroLoop();
      return;
    }

    if (nitroActive) {
      if (!this.nitroLoopActive) {
        this.startNitroLoop();
      }
      this._updateNitroLoop(speedKmh);
    } else if (this.nitroLoopActive) {
      this.stopNitroLoop();
    }

    if (!this.engineActive || !this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineFilter || !this.engineGain) {
      return;
    }

    const now = this.ctx.currentTime;
    const norm = Math.max(0, Math.min(1.25, (speedKmh || 0) / 280));
    const freq = 56 + norm * 108 + (nitroActive ? 28 : 0) + (revBoost ? 14 : 0);
    const cutoff = 240 + norm * 620 + (nitroActive ? 280 : 0) + (revBoost ? 120 : 0);
    const level = 0.012 + Math.min(1, norm) * 0.022 + (nitroActive ? 0.01 : 0) + (revBoost ? 0.006 : 0);

    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.06);
    this.engineGain.gain.setTargetAtTime(level, now, 0.06);
  };

  TypeRushAudio.prototype.startNitroLoop = function () {
    if (!this.enabled || this.sfxVolume <= 0 || this.nitroLoopActive) return;
    const ctx = this._ensureCtx();
    if (!ctx || !this.sfxGain) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const lfo = ctx.createOscillator();
      const lfoFilterGain = ctx.createGain();
      const lfoAmpGain = ctx.createGain();
      const noiseSrc = ctx.createBufferSource();
      const noiseFilter = ctx.createBiquadFilter();
      const noiseGain = ctx.createGain();
      const gain = ctx.createGain();

      // Low-frequency jet turbine core
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(58, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.14);

      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(29, now);
      subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.14);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(230, now);
      filter.Q.setValueAtTime(2.6, now);

      // Rhythmic low-end turbine thrumming modulation
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(14.5, now);

      lfoFilterGain.gain.setValueAtTime(75, now);
      lfoAmpGain.gain.setValueAtTime(0.012, now);

      // Filtered jet afterburner air rush
      noiseSrc.buffer = this._getNoiseBuffer(ctx);
      noiseSrc.loop = true;

      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(310, now);
      noiseFilter.Q.setValueAtTime(1.2, now);

      noiseGain.gain.setValueAtTime(0.022, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.056, now + 0.05);

      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);

      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(gain);

      lfo.connect(lfoFilterGain);
      lfoFilterGain.connect(filter.frequency);
      lfo.connect(lfoAmpGain);
      lfoAmpGain.connect(gain.gain);

      gain.connect(this.sfxGain);

      osc.start(now);
      subOsc.start(now);
      lfo.start(now);
      noiseSrc.start(now);

      this.nitroNodes = {
        osc: osc,
        subOsc: subOsc,
        lfo: lfo,
        lfoFilterGain: lfoFilterGain,
        lfoAmpGain: lfoAmpGain,
        noiseSrc: noiseSrc,
        noiseFilter: noiseFilter,
        noiseGain: noiseGain,
        filter: filter,
        gain: gain
      };
      this.nitroLoopActive = true;
    } catch (_err) {
      this.nitroLoopActive = false;
      this.nitroNodes = null;
    }
  };

  TypeRushAudio.prototype._updateNitroLoop = function (speedKmh) {
    if (!this.nitroLoopActive || !this.ctx || !this.nitroNodes) return;
    const now = this.ctx.currentTime;
    const norm = Math.max(0, Math.min(1.15, (speedKmh || 0) / 345));
    const n = this.nitroNodes;

    n.osc.frequency.setTargetAtTime(64 + norm * 14, now, 0.07);
    n.subOsc.frequency.setTargetAtTime(32 + norm * 7, now, 0.07);
    n.lfo.frequency.setTargetAtTime(13 + norm * 3.5, now, 0.08);
    n.filter.frequency.setTargetAtTime(210 + norm * 75, now, 0.07);
    n.noiseFilter.frequency.setTargetAtTime(280 + norm * 110, now, 0.07);
  };

  TypeRushAudio.prototype.stopNitroLoop = function () {
    if (!this.nitroLoopActive && !this.nitroNodes) return;
    this.nitroLoopActive = false;
    const nodes = this.nitroNodes;
    this.nitroNodes = null;
    if (!nodes) return;

    try {
      const stopAt = this.ctx ? this.ctx.currentTime + 0.018 : 0;
      if (this.ctx && nodes.gain) {
        const now = this.ctx.currentTime;
        nodes.gain.gain.cancelScheduledValues(now);
        nodes.gain.gain.setValueAtTime(Math.max(0.0001, nodes.gain.gain.value), now);
        nodes.gain.gain.linearRampToValueAtTime(0.0001, stopAt);
      }
      if (this.ctx) {
        try { nodes.osc.stop(stopAt + 0.004); } catch (_e) {}
        try { nodes.subOsc.stop(stopAt + 0.004); } catch (_e) {}
        try { nodes.lfo.stop(stopAt + 0.004); } catch (_e) {}
        try { nodes.noiseSrc.stop(stopAt + 0.004); } catch (_e) {}
      }
      setTimeout(function () {
        try { if (!nodes.osc) return; nodes.osc.disconnect(); } catch (_e) {}
        try { nodes.subOsc.disconnect(); } catch (_e) {}
        try { nodes.lfo.disconnect(); } catch (_e) {}
        try { nodes.lfoFilterGain.disconnect(); } catch (_e) {}
        try { nodes.lfoAmpGain.disconnect(); } catch (_e) {}
        try { nodes.noiseSrc.disconnect(); } catch (_e) {}
        try { nodes.noiseFilter.disconnect(); } catch (_e) {}
        try { nodes.noiseGain.disconnect(); } catch (_e) {}
        try { nodes.filter.disconnect(); } catch (_e) {}
        try { nodes.gain.disconnect(); } catch (_e) {}
      }, 45);
    } catch (_err) {
      // Ignore nitro teardown errors
    }
  };

  TypeRushAudio.prototype.stopEngine = function () {
    if (!this.engineActive) return;
    this.engineActive = false;
    const osc = this.engineOsc;
    const subOsc = this.engineSubOsc;
    const filter = this.engineFilter;
    const gain = this.engineGain;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineFilter = null;
    this.engineGain = null;

    try {
      if (this.ctx && gain) {
        const now = this.ctx.currentTime;
        gain.gain.setTargetAtTime(0.0001, now, 0.03);
      }
      setTimeout(function () {
        try { if (osc) osc.stop(); } catch (_e) {}
        try { if (subOsc) subOsc.stop(); } catch (_e) {}
        try { if (osc) osc.disconnect(); } catch (_e) {}
        try { if (subOsc) subOsc.disconnect(); } catch (_e) {}
        try { if (filter) filter.disconnect(); } catch (_e) {}
        try { if (gain) gain.disconnect(); } catch (_e) {}
      }, 90);
    } catch (_err) {
      // Ignore audio teardown errors
    }
  };

  TypeRushAudio.prototype.playEngineRev = function (intensity) {
    if (!this.enabled || this.sfxVolume <= 0) return;
    const ctx = this._ensureCtx();
    if (!ctx || !this.sfxGain) return;

    const scale = Math.max(0.3, Math.min(1.2, intensity || 1));
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.exponentialRampToValueAtTime(145 + scale * 30, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.22);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(920, now + 0.09);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.038 * scale, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.24);
  };

  TypeRushAudio.prototype.playTireScreech = function (intensity) {
    if (!this.enabled || this.sfxVolume <= 0) return;
    const ctx = this._ensureCtx();
    if (!ctx || !this.sfxGain) return;

    const scale = Math.max(0.35, Math.min(1, intensity || 0.8));
    const now = ctx.currentTime;
    const dur = 0.22 + scale * 0.08;

    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1920, now);
    bp.frequency.exponentialRampToValueAtTime(1520, now + dur);
    bp.Q.setValueAtTime(7.2, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.042 * scale, now + 0.025);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Subtle tire squeal harmonic
    const squeal = ctx.createOscillator();
    const sGain = ctx.createGain();
    squeal.type = 'triangle';
    squeal.frequency.setValueAtTime(1620, now);
    squeal.frequency.exponentialRampToValueAtTime(1320, now + dur);
    sGain.gain.setValueAtTime(0.001, now);
    sGain.gain.linearRampToValueAtTime(0.011 * scale, now + 0.02);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    squeal.connect(sGain);
    sGain.connect(this.sfxGain);
    squeal.start(now);
    squeal.stop(now + dur + 0.02);
  };

  TypeRushAudio.prototype.playHorn = function () {
    if (!this.enabled || this.sfxVolume <= 0) return;
    const ctx = this._ensureCtx();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const bursts = [
      { start: 0, dur: 0.075 },
      { start: 0.115, dur: 0.12 }
    ];
    const freqs = [392.0, 493.88];

    for (let b = 0; b < bursts.length; b++) {
      const t0 = now + bursts[b].start;
      const dur = bursts[b].dur;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1750, t0);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.036, t0 + 0.012);
      gain.gain.setValueAtTime(0.034, t0 + dur - 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      filter.connect(gain);
      gain.connect(this.sfxGain);

      for (let f = 0; f < freqs.length; f++) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freqs[f], t0);
        osc.connect(filter);
        osc.start(t0);
        osc.stop(t0 + dur + 0.01);
      }
    }
  };

  TypeRushAudio.prototype.playFinish = function (isWin) {
    const self = this;
    if (isWin) {
      self._tone(523.25, 0.14, 'triangle', 0.07);
      setTimeout(function () { self._tone(659.25, 0.14, 'triangle', 0.07); }, 110);
      setTimeout(function () { self._tone(783.99, 0.26, 'triangle', 0.08); }, 220);
    } else {
      self._tone(440, 0.16, 'sine', 0.06);
      setTimeout(function () { self._tone(349.23, 0.24, 'sine', 0.06); }, 130);
    }
  };

  global.TypeRushAudio = TypeRushAudio;
})(window);
