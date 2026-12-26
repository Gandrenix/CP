// CP Burger Breaker - Sonido hecho con WebAudio, sin archivos. Los golpes
// suben por una escala mientras dure la racha, así la racha se oye.
window.CPGame = window.CPGame || {};

(function () {
  const SCALE = [0, 3, 5, 7, 10];
  const BASS = [0, 0, 7, 0, 3, 3, 10, 5];

  class Sound {
    constructor() {
      try { this.muted = localStorage.getItem('cp_arcade_mute') === '1'; } catch (e) { this.muted = false; }
      this.ctx = null;
      this.beat = 0;
      this.timer = 0;
    }

    // Solo se puede crear después de un toque
    wake() {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!this.ctx) {
        this.ctx = new Ctx();
        this.out = this.ctx.createGain();
        this.out.gain.value = this.muted ? 0 : 1;
        this.out.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 0.4;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    toggle() {
      this.muted = !this.muted;
      if (this.out) this.out.gain.value = this.muted ? 0 : 1;
      try { localStorage.setItem('cp_arcade_mute', this.muted ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
      return this.muted;
    }

    tone(freq, dur, type, vol, slide, at) {
      if (!this.ctx || this.muted) return;
      const t = at || this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.out);
      o.start(t);
      o.stop(t + dur);
    }

    noise(dur, vol, freq, type, at) {
      if (!this.ctx || this.muted) return;
      const t = at || this.ctx.currentTime;
      const s = this.ctx.createBufferSource();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      s.buffer = this.noiseBuf;
      f.type = type || 'bandpass';
      f.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(this.out);
      s.start(t);
      s.stop(t + dur);
    }

    note(step) { return 262 * Math.pow(2, (SCALE[step % 5] + 12 * Math.floor(step / 5)) / 12); }
    crack(combo) { const n = Math.min(combo, 17); this.tone(this.note(n), 0.13, 'square', 0.045); this.noise(0.09, 0.16, 1500); }
    dent() { this.tone(150, 0.08, 'square', 0.05); this.noise(0.05, 0.12, 700); }
    wall() { this.tone(120, 0.07, 'sine', 0.09, 80); }
    tray(h) { this.tone(200 + h * 90, 0.09, 'triangle', 0.11, 120); }
    pick(n) { this.tone(this.note(n + 3), 0.1, 'triangle', 0.1); this.tone(this.note(n + 5), 0.14, 'triangle', 0.08, 0, this.ctx && this.ctx.currentTime + 0.06); }
    power() { [0, 2, 4, 7].forEach((n, i) => this.tone(this.note(n), 0.11, 'sawtooth', 0.035, 0, this.ctx && this.ctx.currentTime + i * 0.05)); }
    ready() { [0, 2, 4, 5].forEach((n, i) => this.tone(this.note(n + 5), 0.16, 'square', 0.05, 0, this.ctx && this.ctx.currentTime + i * 0.07)); }
    launch() { this.tone(90, 0.5, 'sawtooth', 0.12, 700); this.noise(0.4, 0.25, 900); }
    smash() { this.tone(90, 0.3, 'sine', 0.35, 35); this.noise(0.3, 0.35, 500, 'lowpass'); }
    burn() { this.noise(0.4, 0.3, 3500, 'highpass'); this.tone(300, 0.45, 'sawtooth', 0.05, 60); }
    fry() { this.tone(900, 0.05, 'square', 0.018, 500); }
    over() { [7, 5, 3, 0].forEach((n, i) => this.tone(this.note(n) / 2, 0.24, 'square', 0.06, 0, this.ctx && this.ctx.currentTime + i * 0.15)); }
    win() { [0, 2, 4, 5, 7, 9, 10].forEach((n, i) => this.tone(this.note(n), 0.2, 'square', 0.05, 0, this.ctx && this.ctx.currentTime + i * 0.09)); }

    // Base de cocina: bombo, plato y bajo. Se acelera con la racha.
    music(on) {
      clearInterval(this.timer);
      this.timer = 0;
      if (!on || !this.ctx) return;
      this.next = this.ctx.currentTime + 0.05;
      this.tempo = 0.145;
      this.timer = setInterval(() => {
        while (this.next < this.ctx.currentTime + 0.12) {
          const b = this.beat % 16;
          if (b % 4 === 0) this.tone(110, 0.12, 'sine', 0.16, 42, this.next);
          if (b % 4 === 2) this.noise(0.03, 0.045, 7000, 'highpass', this.next);
          if (b % 2 === 0) this.tone(65.4 * Math.pow(2, BASS[(this.beat >> 1) % 8] / 12), 0.15, 'triangle', 0.09, 0, this.next);
          this.next += this.tempo;
          this.beat += 1;
        }
      }, 40);
    }

    destroy() { this.music(false); if (this.ctx) this.ctx.close().catch(() => {}); }
  }

  window.CPGame.Sound = Sound;
})();
