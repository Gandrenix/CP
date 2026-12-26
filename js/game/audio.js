// CP Burger Breaker - Qué suena en cada momento: cocina, mafia y orquesta
// latina. Los ladrillos son ladrillos y la racha la lleva un timbalero.
window.CPGame = window.CPGame || {};

(function () {
  const LAYERS = { carne: 'plancha', lechuga: 'crocante', cebolla: 'crocante2', tomate: 'splat', salsa: 'splat', queso: 'splat' };
  const rnd = (a, b) => a + Math.random() * (b - a);

  class Sound extends window.CPSonido {
    constructor() {
      super();
      try { this.muted = localStorage.getItem('cp_arcade_mute') === '1'; } catch (e) { /* sin almacenamiento */ }
      this.last = {};
    }

    toggle() {
      this.mute(!this.muted);
      try { localStorage.setItem('cp_arcade_mute', this.muted ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
      return this.muted;
    }

    // Varios golpes en el mismo instante se oyen como uno
    free(key, gap) {
      const now = this.ctx ? this.ctx.currentTime : 0;
      if (now - (this.last[key] || -1) < gap) return false;
      this.last[key] = now;
      return true;
    }

    brick() {
      let n;
      do n = 1 + Math.floor(Math.random() * 6); while (n === this.prev);
      this.prev = n;
      this.play('ladrillo' + n, { rate: rnd(0.92, 1.1) });
    }
    crack(combo) {
      if (!this.free('crack', 0.035)) return;
      this.brick();
      if (combo < 2) return;
      // Sube de grave a agudo; en rachas largas se queda repicando arriba
      this.play('timbal' + (combo <= 12 ? combo - 1 : [11, 8, 10, 9][combo % 4]), { vol: 0.75 });
      if (combo % 4 === 0) this.play(combo % 8 ? 'cencerro' : 'cencerro2', { vol: 0.8, wait: 0.07 });
    }
    cheer(combo) {
      this.play('redoble', { vol: 0.9 });
      if (combo >= 12) this.play('gritos', { vol: combo >= 20 ? 0.9 : 0.55, wait: 0.15 });
      if (combo >= 30) this.play('caja', { wait: 0.3 });
    }
    dent() { if (this.free('dent', 0.04)) this.play('olla', { rate: rnd(0.9, 1.1), vol: 0.8 }); }
    wall() { if (this.free('wall', 0.05)) this.play('pared', { rate: rnd(0.9, 1.05), vol: 0.6 }); }
    tray(h) { if (this.free('tray', 0.05)) this.play('bandeja', { rate: 0.95 + h * 0.15, vol: 0.8 }); }
    pick(layer) { this.play(LAYERS[layer] || 'plato'); this.play('plato', { vol: 0.35, rate: 1.1 }); }
    power(name) {
      const cue = { DOBLE: 'boing', PAPAS: 'escopeta', HOT: 'fuego', COMBO: 'ollas', CALMA: 'cinta', VIDA: 'machos' }[name];
      this.play(cue);
      if (name === 'DOBLE') this.play('boing', { rate: 1.3, wait: 0.12 });
    }
    ready() { this.duck(0.8); this.play('timbre', { dur: 0.35 }); this.play('timbre', { wait: 0.2 }); }
    launch() { this.play('cohete'); this.play('caja', { vol: 0.85, wait: 0.1 }); }
    smash() { this.duck(0.9); this.play('explosion', { vol: 0.9 }); this.play('escombros', { vol: 0.7, wait: 0.12 }); }
    sting() { if (this.free('sting', 0.3)) { this.play('splat', { rate: 0.8, vol: 0.8 }); this.play('quemado', { dur: 0.32, vol: 0.35, rate: 0.8 }); } }
    fall() { this.duck(1); this.play('silbido', { rate: 1.15, dur: 0.95 }); this.play('quemado', { wait: 0.75, dur: 0.6, vol: 0.55, rate: 0.85 }); }
    fry() { this.play('papa', { rate: rnd(0.9, 1.3), vol: 0.7 }); }
    enter(boss) {
      if (!boss) { this.play('guiro'); this.play('redoble', { wait: 0.3 }); return; }
      this.play('campanada');
      this.play('risa', { wait: 1.1, rate: boss.chief ? 0.8 : 1 });
    }
    over() { this.play('trombon', { wait: 0.35 }); }
    win() { this.duck(1.6); this.play('derrumbe', { vol: 0.9 }); this.play('fanfarria', { vol: 0.8, wait: 0.35 }); this.play('publico', { vol: 0.7, wait: 0.5 }); }

    destroy() { this.close(); }
  }

  window.CPGame.Sound = Sound;
})();
