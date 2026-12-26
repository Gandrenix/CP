// Gestos del cuarto. La cruceta y el teclado comparten las mismas secuencias.
(function (CP) {
  'use strict';

  const secrets = {
    AAAAAA: ['charge', '¡Más de 9000!', 'charge'],
    UUU: ['star', '¡Estrella del parche!', 'sparkle'],
    DDD: ['gravity', '¡Patas arriba!', 'jump'],
    RRR: ['comet', '¡Tocineta fugaz!', 'wave'],
    LLL: ['rain', '¡Lluvia de píxeles!', 'whistle'],
    LRL: ['feast', '¡Combo secreto!', 'eat']
  };

  CP.roomControls = function (state, mood) {
    const room = state.stageEl;
    const actor = state.sprEl;
    const sound = document.querySelector('#sound');
    const cabinet = room.closest('.cabinet');
    let sequence = '', last = 0, until = 0, idleTimer, endTimer, audio;
    let movement;
    const at = { x: 0, y: 0 };   // dónde está parado Smiley, en píxeles del cuarto

    function melody(notes) {
      if (!audio || sound.getAttribute('aria-pressed') !== 'true') return;
      notes.forEach((frequency, i) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const start = audio.currentTime + i * .115;
        osc.type = i % 2 ? 'triangle' : 'square';
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.exponentialRampToValueAtTime(.035, start + .012);
        gain.gain.exponentialRampToValueAtTime(.0001, start + .11);
        osc.connect(gain).connect(audio.destination);
        osc.start(start);
        osc.stop(start + .12);
        osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      });
    }
    sound.onclick = async () => {
      const enable = sound.getAttribute('aria-pressed') === 'false';
      try {
        if (enable) { audio ||= new AudioContext(); await audio.resume(); }
        else await audio.suspend();
        sound.setAttribute('aria-pressed', String(enable));
        sound.textContent = enable ? 'Sonido activo' : 'Sonido apagado';
        if (enable) melody([330, 495]);
      } catch { sound.textContent = 'Sonido no disponible'; }
    };

    const banner = document.createElement('div');
    banner.className = 'room-banner';
    banner.hidden = true;
    banner.setAttribute('aria-hidden', 'true');
    room.appendChild(banner);
    const dust = document.createElement('i');
    dust.className = 'dust';
    room.appendChild(dust);
    function reset() {
      clearTimeout(endTimer);
      movement?.cancel();
      sequence = ''; until = 0;
      delete room.dataset.secret;
      banner.hidden = true;
      dust.style.transform = '';
    }
    function place() {
      actor.style.setProperty('--px', at.x * state.k + 'px');
      actor.style.setProperty('--py', at.y * state.k + 'px');
    }
    window.addEventListener('resize', place);
    function input(key) {
      if (state.busy || performance.now() < until) return;
      const now = performance.now();
      sequence = ((now - last < 1100 ? sequence : '') + key).slice(-6);
      last = now;
      const combo = Object.keys(secrets).find(s => sequence.endsWith(s));
      movement?.cancel();
      if (!combo) {
        state.sprite.play(key === 'A' ? 'jump' : 'stretch', { loop: false, onend: mood });
        if (key !== 'A' && !CP.reduced()) {
          const dx = (key === 'R' ? 1 : key === 'L' ? -1 : 0) * 12 * state.k;
          const dy = (key === 'U' ? -8 : key === 'D' ? 3 : 0) * state.k;
          movement = actor.animate([{transform:'none'}, {transform:'translateY('+(dx ? -6 * state.k : dy)+'px)', offset:.42}, {transform:'none'}],
            {duration:340, easing:'steps(6)'});
        }
        // Camina de verdad: se queda donde lo dejan
        at.x = Math.max(-54, Math.min(54, at.x + (key === 'R' ? 14 : key === 'L' ? -14 : 0)));
        at.y = Math.max(-8, Math.min(5, at.y + (key === 'U' ? -4 : key === 'D' ? 4 : 0)));
        place();
        return;
      }
      const [effect, label, pose] = secrets[combo];
      sequence = '';
      at.x = at.y = 0; place();   // los trucos se hacen en el centro del cuarto
      until = now + 2800;
      room.dataset.secret = effect;
      banner.textContent = label;
      banner.hidden = false;
      document.querySelector('#game-status').textContent = label;
      state.sprite.play(pose, { loop: true });
      melody(effect === 'star' ? [392, 587, 494, 784, 659, 523, 880] : [294, 392, 523]);
      endTimer = setTimeout(() => { reset(); mood(); }, 2800);
    }
    actor.onclick = () => input('A');
    cabinet.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => input(b.dataset.dir));
    const arrows = { ArrowUp:'U', ArrowDown:'D', ArrowLeft:'L', ArrowRight:'R' };
    cabinet.addEventListener('keydown', e => {
      if (!arrows[e.key]) return;
      e.preventDefault();
      if (!e.repeat) input(arrows[e.key]);
    });
    room.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || CP.reduced()) return;
      const rect = room.getBoundingClientRect();
      dust.style.transform = 'translateX(' + Math.round((e.clientX - rect.left - rect.width / 2) / 30) + 'px)';
    });
    function idle() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        if (!document.hidden && !state.busy && !state.active && !room.dataset.secret &&
            !document.querySelector('.cl-sheet:not([hidden])') && !CP.reduced()) {
          const acts = ['yawn', 'whistle', 'stretch'];
          state.sprite.play(acts[Math.floor(Math.random() * acts.length)], { loop:false, onend:mood });
        }
        idle();
      }, 7500 + Math.random() * 7000);
    }
    idle();
    return reset;
  };

  // ------------------------------------------------------------------
  // Remodelación al subir de nivel: el cuarto viejo se cae pared por pared
  // (izquierda, techo, derecha, piso) y debajo ya está el nuevo.
  // ------------------------------------------------------------------
  CP.remodel = async function (stage, from, to) {
    if (CP.reduced()) return;
    const load = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
    const [old] = await Promise.all([load(from), load(to)]);
    const W = 320, H = 180, T = 20;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    canvas.setAttribute('aria-hidden', 'true');
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(old, 0, 0, W, H);
    stage.prepend(canvas);
    const tiles = [];
    for (let y = 0; y < H; y += T) for (let x = 0; x < W; x += T) {
      const u = (x + T / 2) / W - .5, v = (y + T / 2) / H - .5;
      const wall = Math.abs(u) > Math.abs(v) ? (u < 0 ? 0 : 2) : (v < 0 ? 1 : 3);
      tiles.push({ x, y, t: wall * 320 + Math.random() * 240, s: 0 });
    }
    const start = performance.now();
    // La promesa se cumple enseguida: el que llama cambia el fondo con el lienzo ya puesto
    (function step() {
      const now = performance.now() - start;
      tiles.forEach(b => {
        if (b.s === 0 && now > b.t) { g.fillStyle = '#FF1011'; g.fillRect(b.x, b.y, T, T); g.fillStyle = '#A50A0B'; g.fillRect(b.x, b.y + T - 4, T, 4); g.fillRect(b.x + T - 2, b.y, 2, T); b.s = 1; }
        if (b.s === 1 && now > b.t + 130) { g.clearRect(b.x, b.y, T, T); b.s = 2; }
      });
      if (tiles.some(b => b.s < 2)) setTimeout(step, 50); else canvas.remove();
    })();
  };

  // Recibo por debajo de la puerta con los puntos que acaban de llegar
  CP.receipt = function (stage, points) {
    const old = stage.querySelector('.recibo');
    if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'recibo';
    el.setAttribute('aria-hidden', 'true');
    el.append('LLEGARON');
    const n = document.createElement('b');
    n.textContent = '+' + points;
    el.append(n, 'PUNTOS');
    stage.appendChild(el);
    if (CP.reduced()) { setTimeout(() => el.remove(), 2600); return; }
    el.animate([
      { transform: 'translateY(100%)', easing: 'steps(8)' }, { transform: 'none', offset: .24 },
      { transform: 'none', offset: .8, easing: 'steps(6)' }, { transform: 'translateY(-160%)' }
    ], { duration: 2700, fill: 'forwards' }).finished.catch(() => {}).then(() => el.remove());
  };

  CP.stamp = function (host) {
    const el = document.createElement('div');
    el.className = 'sello-cp';
    el.setAttribute('aria-hidden', 'true');
    ['NEGOCIO', 'REDONDO.'].forEach(w => { const s = document.createElement('span'); s.textContent = w; el.appendChild(s); });
    host.appendChild(el);
    if (CP.reduced()) return;
    const flat = 'translate(-50%,-50%) rotate(-8deg)';
    el.animate([{ transform: 'translate(-50%,-50%) rotate(-24deg) scale(3)', opacity: 0 }, { transform: flat + ' scale(.92)', opacity: 1, offset: .7 }, { transform: flat, opacity: 1 }],
      { duration: 260, delay: 350, easing: 'steps(6)', fill: 'backwards' });
  };
})(window.CPClub);
