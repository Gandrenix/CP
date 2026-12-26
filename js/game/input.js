// CP Burger Breaker - Control. Con mouse la bandeja sigue al cursor. Con el
// dedo se arrastra desde cualquier parte: así la mano no tapa la jugada.
window.CPGame = window.CPGame || {};

(function () {
  class Input {
    constructor(area, { onTap, onPause }) {
      this.area = area;
      this.x = 200;             // posición pedida, en unidades del juego
      this.scale = 1;           // píxeles por unidad; lo actualiza el juego
      this.keys = new Set();
      this.finger = null;
      const off = new AbortController();
      this.off = off;
      const opt = { signal: off.signal };

      area.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        if (e.pointerType === 'mouse') this.follow(e);
        else {
          this.finger = { id: e.pointerId, x: e.clientX };
          area.setPointerCapture(e.pointerId);
        }
        onTap();
      }, opt);
      area.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse') return this.follow(e);
        if (!this.finger || this.finger.id !== e.pointerId) return;
        this.x += (e.clientX - this.finger.x) / this.scale * 1.35;
        this.finger.x = e.clientX;
      }, opt);
      const drop = (e) => { if (this.finger && this.finger.id === e.pointerId) this.finger = null; };
      area.addEventListener('pointerup', drop, opt);
      area.addEventListener('pointercancel', drop, opt);
      area.addEventListener('contextmenu', (e) => e.preventDefault(), opt);

      addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();
        if (['arrowleft', 'arrowright', ' ', 'arrowup'].includes(k)) {
          if (e.target.closest && e.target.closest('button') && k === ' ') return;
          e.preventDefault();
        }
        this.keys.add(k);
        if (e.repeat) return;
        if (k === ' ' || k === 'arrowup' || k === 'enter') { if (!(e.target.closest && e.target.closest('button') && k === 'enter')) onTap(); }
        if (k === 'p') onPause();
      }, opt);
      addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()), opt);
      addEventListener('blur', () => { this.keys.clear(); onPause(true); }, opt);
      document.addEventListener('visibilitychange', () => { if (document.hidden) onPause(true); }, opt);
    }

    follow(e) { this.x = (e.clientX - this.area.getBoundingClientRect().left) / this.scale; }

    step(dt, min, max) {
      const dir = (this.keys.has('arrowright') || this.keys.has('d') ? 1 : 0) - (this.keys.has('arrowleft') || this.keys.has('a') ? 1 : 0);
      this.x = Math.max(min, Math.min(max, this.x + dir * 560 * dt));
    }

    destroy() { this.off.abort(); }
  }

  window.CPGame.Input = Input;
})();
