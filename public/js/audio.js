// Procedural WebAudio Sound Engine & Synthwave Sequencer for Contra: Vanguard
// Zero external audio assets required.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.musicVolume = 0.45;
    this.sfxVolume = 0.7;
    this.noiseBuffer = null;

    this.musicTimer = null;
    this.isPlayingMusic = false;
    this.stepIndex = 0;
    this.bpm = 132;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.musicGain.gain.value = this.musicVolume;
      this.sfxGain.gain.value = this.sfxVolume;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this._createNoiseBuffer(1.5);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _ensureReady() {
    if (!this.ctx) {
      this.init();
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return Boolean(this.ctx && !this.muted);
  }

  _createNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setMuted(bool) {
    this.muted = Boolean(bool);
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.015);
    }
  }

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.02);
    }
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.02);
    }
  }

  playShoot(weaponId = 'pulse') {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;

    switch (weaponId) {
      case 'spread': {
        // Punchy wide scatter blast
        this._tone('sawtooth', 420, 95, 0.11, 0.22, now, this.sfxGain);
        this._tone('square', 280, 75, 0.1, 0.16, now, this.sfxGain);
        this._noise(0.08, 1200, 'bandpass', 0.2, now, this.sfxGain);
        break;
      }
      case 'laser': {
        // High-tech piercing beam sweep
        this._tone('sawtooth', 1480, 320, 0.15, 0.2, now, this.sfxGain);
        this._tone('sine', 2200, 620, 0.12, 0.12, now, this.sfxGain);
        break;
      }
      case 'homing': {
        // Lock chirp + missile whoosh
        this._tone('triangle', 760, 1240, 0.07, 0.18, now, this.sfxGain);
        this._noise(0.16, 900, 'bandpass', 0.22, now + 0.02, this.sfxGain);
        break;
      }
      case 'flame': {
        // Searing plasma flame burst
        this._noise(0.1, 520, 'bandpass', 0.2, now, this.sfxGain, 220);
        this._tone('sawtooth', 180, 90, 0.08, 0.08, now, this.sfxGain);
        break;
      }
      case 'pulse':
      default: {
        // Crisp modern plasma rifle
        this._tone('square', 740, 190, 0.075, 0.17, now, this.sfxGain);
        this._tone('triangle', 480, 140, 0.065, 0.12, now, this.sfxGain);
        break;
      }
    }
  }

  playHit() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    this._noise(0.045, 2200, 'highpass', 0.16, now, this.sfxGain);
    this._tone('square', 320, 110, 0.04, 0.12, now, this.sfxGain);
  }

  playExplosion(size = 'md') {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const dur = size === 'lg' || size === 'boss' ? 0.72 : size === 'sm' ? 0.18 : 0.36;
    const vol = size === 'lg' || size === 'boss' ? 0.45 : size === 'sm' ? 0.22 : 0.32;
    const cutoff = size === 'lg' || size === 'boss' ? 650 : 950;

    this._noise(dur, cutoff, 'lowpass', vol, now, this.sfxGain, 120);
    this._tone('sine', 130, 28, dur * 0.85, vol * 0.9, now, this.sfxGain);
    if (size === 'lg' || size === 'boss') {
      this._tone('sawtooth', 90, 24, dur * 0.7, 0.22, now + 0.04, this.sfxGain);
    }
  }

  playDash() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    this._noise(0.12, 600, 'bandpass', 0.22, now, this.sfxGain, 2200);
    this._tone('sine', 260, 620, 0.1, 0.14, now, this.sfxGain);
  }

  playJump() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    this._tone('triangle', 220, 560, 0.095, 0.18, now, this.sfxGain);
  }

  playPickup() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this._tone('triangle', freq, freq * 1.02, 0.075, 0.18, now + idx * 0.045, this.sfxGain);
    });
  }

  playRevive() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      this._tone('sine', freq, freq, 0.18, 0.2, now + idx * 0.06, this.sfxGain);
    });
  }

  playOverdrive() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    this._tone('sawtooth', 110, 440, 0.45, 0.25, now, this.sfxGain);
    this._tone('sine', 55, 28, 0.5, 0.35, now, this.sfxGain);
    [440, 659.25, 880, 1318.5].forEach((freq, i) => {
      this._tone('triangle', freq, freq * 1.04, 0.26, 0.15, now + 0.08 + i * 0.04, this.sfxGain);
    });
  }

  playBossWarning() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.28;
      this._tone('sawtooth', 440, 660, 0.12, 0.24, t, this.sfxGain);
      this._tone('sawtooth', 660, 440, 0.12, 0.24, t + 0.12, this.sfxGain);
    }
  }

  playUiClick() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    this._tone('sine', 960, 640, 0.035, 0.14, now, this.sfxGain);
  }

  playLevelClear() {
    if (!this._ensureReady()) return;
    const now = this.ctx.currentTime;
    const fanfare = [
      { f: 523.25, d: 0.11, t: 0 },
      { f: 659.25, d: 0.11, t: 0.11 },
      { f: 783.99, d: 0.11, t: 0.22 },
      { f: 1046.5, d: 0.22, t: 0.34 },
      { f: 880.0, d: 0.14, t: 0.56 },
      { f: 1046.5, d: 0.42, t: 0.72 }
    ];
    fanfare.forEach((n) => {
      this._tone('triangle', n.f, n.f, n.d, 0.24, now + n.t, this.sfxGain);
      this._tone('sawtooth', n.f * 0.5, n.f * 0.5, n.d, 0.1, now + n.t, this.sfxGain);
    });
  }

  startMusic(bpm = 132) {
    this.bpm = bpm;
    this.init();
    this.stopMusic();
    this.isPlayingMusic = true;
    this.stepIndex = 0;

    const stepMs = (60 / this.bpm / 4) * 1000;
    this._tickMusic();
    this.musicTimer = window.setInterval(() => this._tickMusic(), stepMs);
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  _tickMusic() {
    if (!this.isPlayingMusic || !this.ctx || this.muted || this.ctx.state !== 'running') {
      return;
    }

    const now = this.ctx.currentTime;
    const step = this.stepIndex % 64;
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;

    // Synthwave progression: Am -> F -> C -> G (MIDI roots: 45, 41, 48, 43)
    const roots = [45, 41, 48, 43];
    const rootMidi = roots[bar];
    const bassMidi = beatStep % 2 === 0 ? rootMidi - 12 : rootMidi;
    const bassFreq = this._midiToFreq(bassMidi);

    // Driving 16th-note synthwave bassline
    this._bassNote(bassFreq, 0.11, 0.26, now);

    // Arpeggio shimmer on 8th notes / syncopated 16ths
    const arpOffsets = [0, 7, 12, 15, 12, 7, 10, 12];
    if (step % 2 === 0) {
      const arpNote = rootMidi + 12 + arpOffsets[(step / 2) % arpOffsets.length];
      this._tone('triangle', this._midiToFreq(arpNote), this._midiToFreq(arpNote), 0.09, 0.1, now, this.musicGain);
    }

    // Lead accent on bar downbeats
    if (beatStep === 0 || beatStep === 6 || beatStep === 10) {
      const leadOffset = beatStep === 0 ? 12 : beatStep === 6 ? 15 : 19;
      const leadFreq = this._midiToFreq(rootMidi + 12 + leadOffset);
      this._tone('sawtooth', leadFreq, leadFreq, 0.14, 0.075, now, this.musicGain);
    }

    // Kick on 0, 4, 8, 12
    if (beatStep % 4 === 0) {
      this._tone('sine', 125, 38, 0.11, 0.34, now, this.musicGain);
    }

    // Snare on 4, 12
    if (beatStep === 4 || beatStep === 12) {
      this._noise(0.11, 1600, 'highpass', 0.16, now, this.musicGain);
      this._tone('triangle', 190, 95, 0.07, 0.14, now, this.musicGain);
    }

    // Crisp offbeat hi-hat
    if (beatStep % 2 === 1) {
      this._noise(0.03, 5500, 'highpass', 0.055, now, this.musicGain);
    }

    this.stepIndex = (this.stepIndex + 1) % 64;
  }

  _midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  _bassNote(freq, duration, volume, startTime) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(90, freq * 1.3), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _tone(type, startFreq, endFreq, duration, volume, startTime, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), startTime);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _noise(duration, startCutoff, filterType, volume, startTime, dest, endCutoff = null) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startCutoff, startTime);
    if (endCutoff !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endCutoff), startTime + duration);
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }
}

export const audio = new SoundEngine();
