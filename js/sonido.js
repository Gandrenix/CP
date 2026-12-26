// Cuatro Paredes - Sonido: grabaciones reales y música, compartido por el
// juego y el CP Club. Fuentes y licencias en assets/audio/creditos.txt.
(function () {
  const DIR = '/assets/audio/';
  const FULL = 0.72;   // margen para que los golpes grandes no saturen

  // Todos los golpes van en un solo archivo: nombre -> [segundo donde empieza, cuánto dura]
  const GOLPES = {
    ladrillo1: [0.05, 0.62], ladrillo2: [0.75, 0.5], ladrillo3: [1.33, 0.7], ladrillo4: [2.11, 0.28], ladrillo5: [2.47, 0.32],
    ladrillo6: [2.87, 0.2], olla: [3.15, 0.6], hierro: [3.83, 0.5], pared: [4.41, 0.28], bandeja: [4.77, 0.42],
    crocante: [5.27, 0.32], crocante2: [5.67, 0.45], plancha: [6.2, 1.15], splat: [7.43, 0.6], plato: [8.11, 0.55],
    timbre: [8.74, 2.2], timbre2: [11.02, 1.1], caja: [12.2, 2.5], recibo: [14.78, 1.55], cohete: [16.41, 2.6],
    derrumbe: [19.09, 3.2], escombros: [22.37, 2.6], explosion: [25.05, 3.4], quemado: [28.53, 1.0], silbido: [29.61, 1.5],
    fuego: [31.19, 2.0], escopeta: [33.27, 0.35], ollas: [33.7, 0.75], cinta: [34.53, 1.3], papa: [35.91, 0.3],
    trombon: [36.29, 2.6], fanfarria: [38.97, 3.0], publico: [42.05, 3.6], gritos: [45.73, 2.6], campanada: [48.41, 4.2],
    risa: [52.69, 2.6], boing: [55.37, 0.8], monedas: [56.25, 0.95], brillo: [57.28, 1.1], meteoro: [58.46, 2.8],
    mordisco: [61.34, 2.6], machos: [64.02, 0.85], cencerro: [64.95, 0.34], cencerro2: [65.37, 0.3], guiro: [65.75, 0.6],
    timbal1: [66.43, 0.36], timbal2: [66.87, 0.37], timbal3: [67.32, 0.16], timbal4: [67.56, 0.15], timbal5: [67.79, 0.36],
    timbal6: [68.23, 0.2], timbal7: [68.51, 0.2], timbal8: [68.79, 0.3], timbal9: [69.17, 0.35], timbal10: [69.6, 0.28],
    timbal11: [69.96, 0.29], redoble: [70.33, 0.75]
  };

  // Un instante de silencio: tocarlo dentro del toque deja la música desbloqueada en iPhone
  const MUDO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

  class CPSonido {
    constructor() {
      this.ctx = null;
      this.buf = null;
      this.muted = false;
      this.song = '';
      // Se descarga desde ya; se decodifica al primer toque
      this.file = fetch(DIR + 'golpes.mp3').then(r => { if (!r.ok) throw new Error('sin sonido'); return r.arrayBuffer(); }).catch(() => null);
    }

    // Los navegadores solo dejan sonar después de un toque
    wake() {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!this.ctx) {
        const ctx = this.ctx = new Ctx();
        this.out = ctx.createGain();
        this.out.gain.value = this.muted ? 0 : FULL;
        const lim = ctx.createDynamicsCompressor();   // muchos golpes juntos no saturan
        lim.threshold.value = -10; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.12;
        this.out.connect(lim).connect(ctx.destination);
        this.bus = ctx.createGain();
        this.bus.gain.value = 0;
        this.bus.connect(this.out);
        this.el = new Audio();
        this.el.loop = true;
        this.el.preload = 'auto';
        this.el.src = MUDO;
        this.el.play().catch(() => {});
        ctx.createMediaElementSource(this.el).connect(this.bus);
        this.file.then(b => { if (b && this.ctx === ctx) ctx.decodeAudioData(b, d => { this.buf = d; }, () => {}); });
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    }

    mute(on) {
      this.muted = on;
      if (this.out) this.out.gain.setTargetAtTime(on ? 0 : FULL, this.ctx.currentTime, 0.02);
      if (this.el && this.song && this.on) { if (on) this.el.pause(); else this.el.play().catch(() => {}); }
    }

    // o: vol, rate (tono), wait (segundos), dur (cortarlo antes)
    play(name, o) {
      const cue = GOLPES[name];
      if (!this.buf || this.muted || !cue) return;
      const { vol = 1, rate = 1, wait = 0, dur = cue[1] } = o || {};
      const t = this.ctx.currentTime + wait;
      const s = this.ctx.createBufferSource();
      const g = this.ctx.createGain();
      s.buffer = this.buf;
      s.playbackRate.value = rate;
      g.gain.setValueAtTime(vol, t);
      if (dur < cue[1]) { g.gain.setValueAtTime(vol, t + dur * 0.7 / rate); g.gain.linearRampToValueAtTime(0, t + dur / rate); }
      s.connect(g).connect(this.out);
      s.start(t, cue[0], dur);
    }

    music(name, vol) {
      if (!this.ctx) return;
      this.level = vol || 0.5;
      const t = this.ctx.currentTime;
      this.on = true;
      if (this.song !== name) {
        this.song = name;
        this.el.pause();
        // Se baja completa: iPhone no reproduce audio de un servidor que no lo entrega por partes
        fetch(DIR + name + '.mp3').then(r => { if (!r.ok) throw new Error('sin música'); return r.blob(); }).then(b => {
          if (this.song !== name || !this.ctx) return;
          if (this.url) URL.revokeObjectURL(this.url);
          this.url = URL.createObjectURL(b);
          this.el.src = this.url;
          this.el.loop = true;
          if (this.on && !this.muted) this.el.play().catch(() => {});
        }).catch(() => { if (this.song === name) this.song = ''; });
      } else if (!this.muted) this.el.play().catch(() => {});
      this.bus.gain.cancelScheduledValues(t);
      this.bus.gain.setTargetAtTime(this.level, t, 0.12);
    }

    hush() {
      this.on = false;
      if (!this.ctx) return;
      this.bus.gain.cancelScheduledValues(this.ctx.currentTime);
      this.bus.gain.value = 0;
      this.el.pause();
    }

    // La música baja un momento para que se oiga el golpe grande
    duck(secs) {
      if (!this.ctx || !this.on) return;
      const t = this.ctx.currentTime, g = this.bus.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(this.level * 0.25, t, 0.03);
      g.setTargetAtTime(this.level, t + secs, 0.35);
    }

    tempo(r) { if (this.el && Math.abs(this.el.playbackRate - r) > 0.004) this.el.playbackRate = r; }

    close() {
      if (!this.ctx) return;
      this.el.pause();
      this.el.removeAttribute('src');
      this.el.load();
      if (this.url) URL.revokeObjectURL(this.url);
      this.ctx.close().catch(() => {});
      this.ctx = this.buf = null;
    }
  }

  window.CPSonido = CPSonido;
})();
