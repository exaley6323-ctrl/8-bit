const FREQ = {
  C3:130.8, D3:146.8, E3:164.8, F3:174.6, G3:196.0, A3:220.0, B3:246.9,
  C4:261.6, D4:293.7, Eb4:311.1, E4:329.6, F4:349.2, Fs4:370.0, G4:392.0, Ab4:415.3, A4:440.0, Bb4:466.2, B4:493.9,
  C5:523.3, D5:587.3, Eb5:622.3, E5:659.3, F5:698.5, G5:784.0, A5:880.0
};

const TRACKS = {
  overworld: {
    tempo: 155,
    lead: ['E5','E5',0,'E5',0,'C5','E5',0,'G5',0,0,0,'G4',0,0,0,'C5',0,0,'G4',0,0,'E4',0,0,'A4',0,'B4',0,'Bb4','A4',0],
    bass: ['D3',0,'D3',0,'G3',0,'C3',0,'G3',0,'B3',0,'G3',0,'D3',0,'G3',0,'E3',0,'C3',0,'G3',0,'F3',0,'G3',0,'A3',0,'F3',0]
  },
  underground: {
    tempo: 165,
    lead: ['C4','C5','A3','A4','Bb3','Bb4',0,0,0,0,0,0,'C4','C5','A3','A4','Bb3','Bb4',0,0,'F3','F4','D3','D4','Eb3','Eb4',0,0,0,0,0,0],
    bass: ['C3',0,'A3',0,'Bb3',0,0,0,'C3',0,0,0,'C3',0,'A3',0,'Bb3',0,0,0,'F3',0,'D3',0,'Eb3',0,0,0,0,0,0,0]
  },
  castle: {
    tempo: 130,
    lead: ['D4','Fs4','A4','D4','Fs4','A4','Eb4','G4','Bb4','Eb4','G4','Bb4','D4','Fs4','A4','D5'],
    bass: ['D3',0,'D3',0,'Eb3',0,'Eb3',0,'D3',0,'D3',0,'C3',0,'A3',0]
  },
  star: {
    tempo: 105,
    lead: ['C5','C5','C5','D5','C5',0,'C5','D5','B4','B4','B4','C5','B4',0,'B4','C5'],
    bass: ['F3','C4','F3','C4','F3','C4','F3','C4','E3','B3','E3','B3','E3','B3','E3','B3']
  }
};

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.timer = null;
    this.step = 0;
    this.theme = null;
  }

  unlock() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch {}
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.45;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    // Тихий буфер для пробуждения iOS WebKit
    const buf = this.ctx.createBuffer(1, 1, 22050);
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.connect(this.ctx.destination); src.start(0);
  }

  tone(freq, dur, type = 'square', vol = 0.25, slideTo = null) {
    if (!this.ctx || this.muted || !freq) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
  }

  sfx(name) {
    if (name === 'jump') this.tone(240, 0.16, 'square', 0.22, 620);
    else if (name === 'coin') { this.tone(988, 0.07, 'square', 0.22); setTimeout(() => this.tone(1319, 0.2, 'square', 0.22), 65); }
    else if (name === 'stomp') this.tone(320, 0.1, 'triangle', 0.35, 90);
    else if (name === 'brick') this.tone(140, 0.12, 'sawtooth', 0.3, 55);
    else if (name === 'power') [440, 554, 659, 880].forEach((f, i) => setTimeout(() => this.tone(f, 0.08, 'square', 0.22), i * 55));
    else if (name === 'fire') this.tone(720, 0.08, 'sawtooth', 0.2, 220);
    else if (name === 'hurt') this.tone(260, 0.28, 'sawtooth', 0.3, 80);
    else if (name === 'win') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'square', 0.25), i * 110));
  }

  setMusic(theme) {
    if (this.theme === theme && this.timer) return;
    this.stopMusic();
    this.theme = theme;
    const tr = TRACKS[theme];
    if (!tr) return;
    this.step = 0;
    this.timer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const l = tr.lead[this.step % tr.lead.length];
      const b = tr.bass[this.step % tr.bass.length];
      if (l) this.tone(FREQ[l], tr.tempo / 1000 * 0.85, 'square', 0.14);
      if (b) this.tone(FREQ[b], tr.tempo / 1000 * 0.9, 'triangle', 0.22);
      this.step++;
    }, tr.tempo);
  }

  stopMusic() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.45;
    return this.muted;
  }
}

export const audio = new AudioEngine();
