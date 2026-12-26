// CP Burger Breaker - Reglas. Estás dentro de la caja de cuatro paredes:
// Smiley tumba ladrillos, los ladrillos sueltan ingredientes, con la bandeja
// armas la burger de la comanda y cuando está lista la lanzas contra el muro.
window.CPGame = window.CPGame || {};

(function () {
  const { RECIPES, POWERS, LEVELS, Art, Sound, Input } = window.CPGame;
  const { C, WALL, GRILL, LAYERS } = Art;
  const W = 400;
  const STEP = 1 / 120;
  const BALL = 11;
  const STACK_W = 76;
  const BEST_KEY = 'cp_arcade_best';
  const CHEERS = { 6: '¡ESO!', 12: '¡QUÉ HAMBRE!', 20: '¡BRUTAL!', 30: '¡NEGOCIO REDONDO!' };

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (n) => n.toLocaleString('es-CO');

  class BurgerBreaker {
    constructor(shell) {
      this.shell = shell;
      this.stage = shell.querySelector('.game-stage');
      this.canvas = shell.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.hud = {};
      shell.querySelectorAll('[data-hud]').forEach(el => { this.hud[el.dataset.hud] = el; });
      this.calm = !window.cpMotion;
      this.touch = matchMedia('(pointer: coarse)').matches;
      this.sound = new Sound();
      this.best = { score: 0, level: 0 };
      try { this.best = JSON.parse(localStorage.getItem(BEST_KEY)) || this.best; } catch (e) { /* sin almacenamiento */ }

      this.off = new AbortController();
      const opt = { signal: this.off.signal };
      this.hud.main.addEventListener('click', () => this.mainButton(), opt);
      this.hud.menu.addEventListener('click', () => {
        closeModal('arcadeModal');
        document.getElementById('menu').scrollIntoView();
      }, opt);
      this.hud.mute.addEventListener('click', () => { this.sound.toggle(); this.paintMute(); }, opt);
      this.hud.pause.addEventListener('click', () => this.pause(), opt);
      this.input = new Input(this.stage, { onTap: () => this.tap(), onPause: (force) => this.pause(force) });
      this.sizer = new ResizeObserver(() => this.resize());
      this.sizer.observe(this.stage);
      this.resize();

      this.reset();
      this.state = 'menu';
      this.paintMute();
      this.message('ARMA LA BURGER.<br>TUMBA EL MURO.', 'Smiley rompe ladrillos. Atrapa los ingredientes de la comanda y lanza la burger completa.', 'JUGAR', false);

      this.last = performance.now();
      this.acc = 0;
      const loop = (t) => { this.raf = requestAnimationFrame(loop); this.frame(t); };
      this.raf = requestAnimationFrame(loop);
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      this.off.abort();
      this.sizer.disconnect();
      this.input.destroy();
      this.sound.destroy();
      this.shell.classList.remove('is-playing');
    }

    resize() {
      const w = this.stage.clientWidth, h = this.stage.clientHeight;
      if (!w || !h) return;
      let k = w / W;
      if (h / k < 520) k = h / 520;
      const dpr = Math.min(devicePixelRatio || 1, 2.5);
      const oldH = this.H;
      this.H = h / k;
      this.canvas.style.width = W * k + 'px';
      this.canvas.style.height = h + 'px';
      this.canvas.width = Math.round(W * k * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.k = k * dpr;
      this.input.scale = k;
      // El origen del mouse es el lienzo, no la zona: en pantallas anchas queda centrado
      this.input.area = this.canvas;
      if (oldH && this.balls) this.balls.forEach(b => { b.y = Math.min(b.y, this.H - 90); });
    }

    // ------------------------------------------------------------- partida
    reset() {
      Object.assign(this, {
        score: 0, lives: 3, level: 0, lap: 0, served: 0, orderNo: 0,
        combo: 0, comboT: 0, sinceDrop: 0, t: 0, freeze: 0, slow: 0, shake: 0, heat: 0, flash: 0, stun: 0,
        bricks: [], balls: [], drops: [], bits: [], pops: [], fries: [], chilis: [], rockets: [],
        boss: null, shout: null, power: {}, timers: [], seen: {},
        tray: { x: W / 2, v: 0, w: 92, tilt: 0, squash: 0, lean: 0, flash: 0 },
        bulge: { l: { at: 300, amp: 0, v: 0 }, r: { at: 300, amp: 0, v: 0 }, t: { at: 200, amp: 0, v: 0 } }
      });
      this.input.x = W / 2;
      this.nextOrder();
      this.paint();
    }

    mainButton() {
      this.sound.wake();
      if (this.state === 'pause') { this.resume(); return; }
      this.reset();
      this.hideMessage();
      this.startLevel(0);
    }

    startLevel(i) {
      const def = LEVELS[i];
      this.level = i;
      this.def = def;
      this.state = 'play';
      this.pace = 1;
      this.combo = 0;
      this.broken = 0;
      this.bricks = [];
      this.drops = this.drops.filter(d => d.layer);
      this.chilis = [];
      this.fries = [];
      this.timers = [];
      this.power = {};
      this.build();
      this.boss = def.boss ? {
        x: W / 2, y: -90, hp: def.boss.hp, max: def.boss.hp, hurt: 0, hits: 0, chief: !!def.boss.chief, shoot: 3, t: 0, refill: 0
      } : null;
      this.balls = [this.newBall()];
      this.say(this.lap ? `${def.name} · TURNO ${this.lap + 1}` : def.name, 1.7, def.sub || '');
      this.sound.enter(this.boss);
      this.sound.music(def.song);
      this.paint();
    }

    build() {
      const def = this.def;
      const slide = def.slide || 0;
      const left = WALL + 7 + slide;
      const inner = W - left * 2;
      const kinds = [...this.need];
      let n = 0;
      def.rows.forEach((row, r) => [...row].forEach((type, c) => {
        if (type === '.') return;
        const cols = row.length;
        const h = cols <= 8 ? 25 : 20;
        const w = (inner - 4 * (cols - 1)) / cols;
        const kind = type === 'i' ? (kinds[n++ % kinds.length] || 'queso') : null;
        this.bricks.push({
          x: left + c * (w + 4), x0: left + c * (w + 4), y: 58 + Math.max(0, this.H - 640) * 0.3 * (def.boss ? 0 : 1) + r * (h + 4), w, h, type, kind,
          hp: type === 'k' ? 2 : 1, hit: 0, pop: -0.25 - (r + c) * 0.055
        });
      }));
    }

    newBall() { return { x: this.tray.x, y: 0, vx: 0, vy: 0, held: true, rot: 0, sq: 0, sqa: 0, trail: [] }; }

    nextOrder() {
      const recipe = RECIPES[this.orderNo % RECIPES.length];
      this.orderNo += 1;
      this.recipe = recipe;
      this.need = [...recipe.layers];
      this.stack = ['pan'];
      this.ready = 0;
      this.paintOrder();
    }

    tap() {
      this.sound.wake();
      if (this.state !== 'play') return;
      const held = this.balls.filter(b => b.held);
      if (held.length) {
        held.forEach(b => {
          b.held = false;
          const a = rand(-0.35, 0.35) + clamp(this.tray.v / 1500, -0.3, 0.3);
          b.vx = Math.sin(a) * this.speed();
          b.vy = -Math.cos(a) * this.speed();
        });
        this.sound.tray(0.8);
        return;
      }
      if (this.ready) this.launch();
    }

    pause(force) {
      if (this.state === 'play') {
        this.state = 'pause';
        this.sound.hush();
        this.message('PAUSA', 'La plancha sigue caliente.', 'SEGUIR', false);
      } else if (this.state === 'pause' && !force) this.resume();
    }

    resume() {
      this.state = 'play';
      this.hideMessage();
      this.sound.music(this.def.song);
    }

    speed() { return this.def.speed * this.pace * (1 + this.lap * 0.12) * (this.power.CALMA ? 0.62 : 1) * clamp(this.H / 660, 1, 1.22); }
    trayY() { return this.H - (this.touch ? 84 : 62); }
    stackTop() { return this.trayY() - Art.towerHeight(this.stack, STACK_W); }

    // ------------------------------------------------------------- bucle
    frame(now) {
      const real = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      if (this.state === 'play' || this.state === 'over') {
        this.acc += real;
        while (this.acc >= STEP) {
          this.acc -= STEP;
          if (this.freeze > 0) { this.freeze -= STEP; continue; }
          let dt = STEP;
          if (this.slow > 0) { this.slow -= STEP; dt *= 0.3; }
          this.step(dt);
          if (this.state !== 'play' && this.state !== 'over') break;
        }
      }
      this.draw();
    }

    step(dt) {
      this.t += dt;
      this.effects(dt);
      if (this.state !== 'play') return;
      for (const timer of [...this.timers]) {
        timer.t -= dt;
        if (timer.t <= 0) { this.timers.splice(this.timers.indexOf(timer), 1); timer.fn(); if (this.state !== 'play') return; }
      }
      this.moveTray(dt);
      for (const k in this.power) if ((this.power[k] -= dt) <= 0) { delete this.power[k]; if (k === 'CALMA') this.rescale(); }
      if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
      this.sound.tempo(this.power.CALMA ? 0.85 : 1 + Math.min(this.combo, 30) * 0.004);   // la racha acelera la banda
      if (this.def.slide) { const o = Math.sin(this.t * 0.9) * this.def.slide; this.bricks.forEach(b => { b.x = b.x0 + o; }); }
      this.moveBalls(dt);
      this.moveDrops(dt);
      this.moveFries(dt);
      if (this.boss) this.moveBoss(dt);
      this.moveChilis(dt);
      this.moveRockets(dt);
      if (this.ready > 0 && (this.ready -= dt) <= 0) { this.ready = 0.01; this.launch(); }
      if (!this.cleared && !this.boss && !this.bricks.length && !this.rockets.length) this.clear();
    }

    moveTray(dt) {
      const tr = this.tray;
      const goal = this.power.COMBO ? 134 : 92;
      tr.w += (goal - tr.w) * Math.min(1, dt * 10);
      const half = tr.w / 2;
      this.input.step(dt, WALL + half, W - WALL - half);
      const old = tr.x;
      tr.x += (this.input.x - tr.x) * Math.min(1, dt * (this.stun > 0 ? 5 : 26));
      const v = (tr.x - old) / dt;
      tr.v += (v - tr.v) * Math.min(1, dt * 18);
      tr.tilt += (clamp(tr.v / 5200, -0.12, 0.12) - tr.tilt) * Math.min(1, dt * 14);
      // La torre se inclina con resorte: más alta, más bamboleo
      tr.leanV = (tr.leanV || 0) + ((clamp(-tr.v / 160, -5, 5) - tr.lean) * 190 - (tr.leanV || 0) * 11) * dt;
      tr.lean += tr.leanV * dt;
      if (this.stun > 0) this.stun -= dt;
      if (this.power.PAPAS) {
        this.fryT = (this.fryT || 0) - dt;
        if (this.fryT <= 0) {
          this.fryT = 0.2;
          [-1, 1].forEach(s => this.fries.push({ x: tr.x + s * (tr.w / 2 - 4), y: this.trayY() - 6, r: rand(-0.2, 0.2) }));
          this.sound.fry();
        }
      }
    }

    rescale() {
      this.balls.forEach(b => {
        if (b.held) return;
        const k = this.speed() / (Math.hypot(b.vx, b.vy) || 1);
        b.vx *= k; b.vy *= k;
      });
    }

    moveBalls(dt) {
      const top = this.stackTop();
      const tr = this.tray;
      for (const b of [...this.balls]) {
        if (b.sq > 0) b.sq = Math.max(0, b.sq - dt * 5);
        if (b.held) { b.x = tr.x + tr.lean * 2; b.y = top - BALL + 1; b.rot = tr.tilt; continue; }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += (b.vx / BALL) * dt * 0.5;
        b.mark = (b.mark || 0) + dt;
        if (b.mark > 0.018) { b.mark = 0; b.trail.push([b.x, b.y]); if (b.trail.length > 9) b.trail.shift(); }

        if (b.x < WALL + BALL) { b.x = WALL + BALL; b.vx = Math.abs(b.vx); this.bump('l', b.y, b); }
        if (b.x > W - WALL - BALL) { b.x = W - WALL - BALL; b.vx = -Math.abs(b.vx); this.bump('r', b.y, b); }
        if (b.y < WALL + BALL) { b.y = WALL + BALL; b.vy = Math.abs(b.vy); this.bump('t', b.x, b); }

        // La burger es parte de la bandeja: Smiley rebota encima
        if (b.vy > 0 && b.y + BALL >= top && b.y < this.trayY() + 10 && Math.abs(b.x - tr.x) < tr.w / 2 + BALL * 0.7) {
          if (b.y + BALL - top < 18) b.y = top - BALL;
          this.pace = Math.min(1.38, this.pace + 0.012);
          const off = clamp((b.x - tr.x) / (tr.w / 2), -1, 1);
          let a = clamp(off * 0.98 + clamp(tr.v / 2600, -0.28, 0.28), -1.12, 1.12);
          // Con pocos ladrillos Smiley afina la puntería, para que el final no se alargue
          if (this.bricks.length && this.bricks.length < 6 && !this.boss) {
            const k = this.bricks.reduce((p, q) => Math.abs(q.x - b.x) < Math.abs(p.x - b.x) ? q : p);
            a += (clamp(Math.atan2(k.x + k.w / 2 - b.x, b.y - k.y), -1.12, 1.12) - a) * 0.55;
          }
          if (this.boss) a += (clamp(Math.atan2(this.boss.x - b.x, b.y - this.boss.y), -1.12, 1.12) - a) * 0.5;
          b.vx = Math.sin(a) * this.speed();
          b.vy = -Math.cos(a) * this.speed();
          b.sq = 1; b.sqa = 0;
          tr.squash = 1;
          this.sound.tray(1 - Math.abs(off));
        }

        this.ballBricks(b);
        if (this.boss) this.ballBoss(b);

        // Nunca queda rebotando en horizontal
        const s = Math.hypot(b.vx, b.vy);
        if (Math.abs(b.vy) < s * 0.16) { b.vy = (b.vy < 0 ? -1 : 1) * s * 0.2; }

        if (b.y > this.H - GRILL + 4) {
          this.balls.splice(this.balls.indexOf(b), 1);
          this.burn(b.x);
        }
      }
      if (!this.balls.length && this.state === 'play' && !this.cleared) this.loseLife();
    }

    bump(side, at, b) {
      const w = this.bulge[side];
      w.at = side === 't' ? at : clamp(at, 60, this.H - 60);
      w.v += 240;
      b.sq = 0.8; b.sqa = side === 't' ? 0 : Math.PI / 2;
      this.sound.wall();
    }

    ballBricks(b) {
      for (const k of this.bricks) {
        if (k.pop < 0.4) continue;
        const nx = clamp(b.x, k.x, k.x + k.w), ny = clamp(b.y, k.y, k.y + k.h);
        const dx = b.x - nx, dy = b.y - ny;
        if (dx * dx + dy * dy > BALL * BALL) continue;
        const hot = !!this.power.HOT;
        this.hitBrick(k, hot ? 2 : 1, b.vx, b.vy);
        if (hot) continue;
        let side = Math.abs(dx) > Math.abs(dy);
        if (!dx && !dy) side = Math.min(b.x - k.x, k.x + k.w - b.x) < Math.min(b.y - k.y, k.y + k.h - b.y);
        const dirX = dx || b.x - (k.x + k.w / 2), dirY = dy || b.y - (k.y + k.h / 2);
        if (side) { b.vx = Math.abs(b.vx) * Math.sign(dirX || 1); b.sqa = Math.PI / 2; } else { b.vy = Math.abs(b.vy) * Math.sign(dirY || 1); b.sqa = 0; }
        b.sq = 0.9;
        return;
      }
    }

    hitBrick(k, power, vx, vy) {
      k.hp -= power;
      this.addCombo();
      if (k.hp > 0) {
        k.hit = 0.22;
        this.sound.dent();
        this.gain(5, k.x + k.w / 2, k.y);
        return;
      }
      this.bricks.splice(this.bricks.indexOf(k), 1);
      const cx = k.x + k.w / 2, cy = k.y + k.h / 2;
      this.gain(k.type === 'k' ? 30 : 10, cx, cy);
      this.sound.crack(this.combo);
      this.shard(k, vx || 0, vy || 0);
      this.shake = Math.max(this.shake, k.type === 'k' ? 4 : 1.6);
      if (k.type === 'k') this.freeze = 0.035;

      // La primera pared arranca con fiesta
      this.broken += 1;
      if (this.level === 0 && !this.lap && this.broken === 4) this.dropPower(cx, cy, 'DOBLE');
      if (this.level === 0 && !this.lap && this.broken === 14) this.dropPower(cx, cy, 'HOT');

      this.sinceDrop += 1;
      if (k.type === 'i' || (this.sinceDrop >= 6 && this.need.length)) this.dropLayer(cx, cy, k.kind);
      else if (Math.random() < 0.13 && this.drops.filter(d => d.power).length < 2) this.dropPower(cx, cy);
      if (!this.boss && !this.bricks.length) { this.slow = 0.5; this.shake = 7; }
    }

    // Siempre cae algo que la comanda todavía necesita
    dropLayer(x, y, kind) {
      const missing = [...this.need];
      this.drops.forEach(d => { const i = missing.indexOf(d.layer); if (i >= 0) missing.splice(i, 1); });
      if (!missing.length && !this.need.length) return this.dropPower(x, y);
      this.sinceDrop = 0;
      const layer = missing.includes(kind) ? kind : pick(missing.length ? missing : this.need);
      this.drops.push({ layer, x: clamp(x, 62, W - 62), y, vy: 60, t: 0 });
    }

    dropPower(x, y, fixed) {
      const list = Object.entries(POWERS);
      let roll = Math.random() * list.reduce((s, [, p]) => s + p.weight, 0);
      const [key] = list.find(([, p]) => (roll -= p.weight) <= 0) || list[0];
      this.drops.push({ power: fixed || key, x: clamp(x, 50, W - 50), y, vy: 60, t: 0 });
    }

    moveDrops(dt) {
      const top = this.stackTop();
      const tr = this.tray;
      for (const d of [...this.drops]) {
        d.t += dt;
        d.vy = Math.min(d.layer ? 128 : 145, d.vy + 160 * dt);
        d.y += d.vy * dt;
        if (d.y >= top - 2 && d.y < this.trayY() + 14 && Math.abs(d.x - tr.x) < tr.w / 2 + 22) {
          this.drops.splice(this.drops.indexOf(d), 1);
          if (d.layer) this.catchLayer(d); else this.catchPower(d);
        } else if (d.y > this.H - GRILL) {
          this.drops.splice(this.drops.indexOf(d), 1);
          this.smoke(d.x, 5);
          this.heat = Math.max(this.heat, 0.5);
        }
      }
    }

    catchLayer(d) {
      const i = this.need.indexOf(d.layer);
      this.tray.squash = 1;
      if (i < 0 || this.ready) { this.gain(40, d.x, d.y, 'EXTRA'); this.sound.pick(d.layer); return; }
      this.need.splice(i, 1);
      this.stack.push(d.layer);
      this.gain(50, d.x, d.y - 10);
      this.sound.pick(d.layer);
      this.buzz(12);
      if (!this.need.length) {
        this.stack.push('tapa');
        this.ready = 8;
        this.slow = 0.35;
        this.sound.ready();
        this.say(`¡SALE UNA ${this.recipe.name}!`, 1.6);
      }
      this.paintOrder();
    }

    catchPower(d) {
      const p = POWERS[d.power];
      this.sound.power(d.power);
      this.cheer(p.shout);
      if (d.power === 'VIDA') { this.lives = Math.min(5, this.lives + 1); this.paint(); } else if (d.power === 'DOBLE') {
        [...this.balls].slice(0, 2).forEach(b => {
          const c = this.newBall();
          Object.assign(c, { x: b.x, y: b.y, held: b.held, vx: b.vx * 0.8 - b.vy * 0.5, vy: b.vy * 0.8 + b.vx * 0.5 });
          if (!c.held && c.vy > 0) c.vy *= -1;
          this.balls.push(c);
        });
        this.rescale();
      } else {
        this.power[d.power] = p.seconds;
        if (d.power === 'CALMA') this.rescale();
      }
    }

    // La burger terminada es el golpe grande
    launch() {
      if (!this.ready) return;
      this.rockets.push({ x: this.tray.x, y: this.trayY(), layers: this.stack, v: -120, hits: 0 });
      this.served += 1;
      this.gain(300 + this.recipe.layers.length * 50, this.tray.x, this.stackTop());
      this.sound.launch();
      this.shake = 5;
      this.buzz([20, 30, 40]);
      this.seen.launch = true;
      this.nextOrder();
      this.paint();
    }

    moveRockets(dt) {
      for (const r of [...this.rockets]) {
        r.v = Math.max(-900, r.v - 2300 * dt);
        r.y += r.v * dt;
        const h = Art.towerHeight(r.layers, STACK_W);
        const top = r.y - h;
        this.bits.push({ kind: 'dust', x: r.x + rand(-26, 26), y: r.y, vx: rand(-30, 30), vy: 60, life: 0.4, max: 0.4, size: rand(4, 9), color: pick([C.red, C.blue]) });
        [...this.bricks].forEach(k => {
          if (k.x + k.w > r.x - 54 && k.x < r.x + 54 && k.y + k.h > top && k.y < r.y) this.hitBrick(k, 9, (k.x + k.w / 2 - r.x) * 9, -260);
        });
        const d = this.boss;
        const boom = d && d.y > 40 && Math.abs(d.x - r.x) < 86 && top < d.y + 40;
        if (boom) this.hurtBoss(9);
        if (boom || top < WALL) {
          this.rockets.splice(this.rockets.indexOf(r), 1);
          this.bulge.t.at = r.x; this.bulge.t.v += 900;
          this.shake = 12; this.flash = 0.12; this.freeze = 0.07;
          this.sound.smash();
          this.buzz(60);
          r.layers.forEach((l, i) => this.bits.push({ kind: 'layer', layer: l, x: r.x, y: Math.max(top + 30, 50) + i * 5, vx: rand(-260, 260), vy: rand(-60, 200), life: 1.3, max: 1.3, rot: 0, vr: rand(-9, 9) }));
          // El golpe también tumba lo que quede cerca
          [...this.bricks].forEach(k => { if (Math.hypot(k.x + k.w / 2 - r.x, (k.y - top) * 0.8) < 74) this.hitBrick(k, 1, (k.x - r.x) * 6, 100); });
        }
      }
    }

    moveFries(dt) {
      for (const f of [...this.fries]) {
        f.y -= 560 * dt;
        const k = this.bricks.find(b => b.pop > 0.4 && f.x > b.x - 2 && f.x < b.x + b.w + 2 && f.y > b.y && f.y - 8 < b.y + b.h);
        const d = this.boss;
        if (k) this.hitBrick(k, 1, 0, -120);
        else if (d && Math.abs(f.x - d.x) < 46 && f.y < d.y + 30) this.hurtBoss(0.4);
        else if (f.y > WALL + 6) continue;
        this.fries.splice(this.fries.indexOf(f), 1);
      }
    }

    // ------------------------------------------------------------- dealer
    moveBoss(dt) {
      const d = this.boss, def = this.def.boss;
      d.t += dt;
      const angry = d.hp < d.max / 2;
      const goalY = 108;
      d.y += (goalY - d.y) * Math.min(1, dt * 2.6);
      d.x = W / 2 + Math.sin(d.t * def.move / 95 * (angry ? 1.35 : 1)) * (W / 2 - WALL - 66);
      if (d.hurt > 0) d.hurt -= dt;
      d.shoot -= dt;
      if (d.shoot <= 0 && !this.balls.every(b => b.held)) {
        d.shoot = def.every * (angry ? 0.72 : 1);
        for (let i = 0; i < def.shots; i++) this.chilis.push({ x: d.x, y: d.y + 40, vx: (i - (def.shots - 1) / 2) * 62 + rand(-14, 14), vy: 40, rot: 0 });
      }
      // Repone mercancía cuando se queda sin mostrador
      if (this.bricks.length < 3 && (d.refill += dt) > 5) { d.refill = 0; const keep = this.bricks; this.bricks = []; this.build(); this.bricks = this.bricks.filter(n => !keep.some(o => o.y === n.y && Math.abs(o.x0 - n.x0) < 2)).concat(keep); }
    }

    ballBoss(b) {
      const d = this.boss;
      const dx = (b.x - d.x) / 56, dy = (b.y - d.y - 4) / 46;
      const q = dx * dx + dy * dy;
      if (q > 1.25) return;
      const len = Math.sqrt(q) || 1, nx = dx / len, ny = dy / len;
      const dot = b.vx * nx + b.vy * ny;
      if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; this.rescale(); b.sq = 1; b.sqa = 0; if (d.hurt <= 0.08) this.hurtBoss(this.power.HOT ? 2 : 1); }
      b.x = d.x + nx * 56 * 1.13; b.y = d.y + 4 + ny * 46 * 1.13;
    }

    hurtBoss(n) {
      const d = this.boss;
      if (!d || d.hp <= 0) return;
      d.hp -= n;
      d.hurt = 0.22;
      d.hits += n;
      this.addCombo();
      this.gain(15 * Math.ceil(n), d.x, d.y + 30);
      this.sound.crack(this.combo);
      this.shake = Math.max(this.shake, 2.5);
      if (d.hits >= 5) { d.hits = 0; if (this.need.length) this.dropLayer(d.x, d.y + 40); else this.dropPower(d.x, d.y + 40); }
      if (d.hp > 0) return;
      ['tapa', 'lechuga', 'tomate', 'cebolla', 'queso', 'carne', 'pan'].forEach((l, i) => this.bits.push({ kind: 'layer', layer: l, x: d.x, y: d.y - 20 + i * 8, vx: rand(-280, 280), vy: rand(-240, 40), life: 1.6, max: 1.6, rot: 0, vr: rand(-8, 8) }));
      this.boss = null;
      this.chilis = [];
      this.score += 1000;
      this.slow = 0.9; this.shake = 14; this.flash = 0.16;
      this.sound.smash();
      [...this.bricks].forEach(k => this.hitBrick(k, 9, rand(-90, 90), 120));
      if (!this.cleared) this.clear('¡QUEBRADO!');
    }

    moveChilis(dt) {
      const top = this.stackTop(), tr = this.tray;
      for (const c of [...this.chilis]) {
        c.vy = Math.min(230, c.vy + 210 * dt);
        c.x = clamp(c.x + c.vx * dt, WALL + 8, W - WALL - 8);
        c.y += c.vy * dt;
        c.rot += dt * 4;
        if (c.y > top && c.y < this.trayY() + 12 && Math.abs(c.x - tr.x) < tr.w / 2 + 5) {
          this.chilis.splice(this.chilis.indexOf(c), 1);
          this.sting(c);
        } else if (c.y > this.H - GRILL) { this.chilis.splice(this.chilis.indexOf(c), 1); this.smoke(c.x, 4); }
      }
    }

    // Un ají tumba la última capa. No quita vida: quita trabajo hecho.
    sting(c) {
      this.sound.sting();
      this.buzz(40);
      this.shake = 6;
      this.tray.flash = 0.3;
      this.stun = 0.5;
      this.combo = 0;
      if (this.ready) { this.stack.pop(); this.ready = 0; }
      if (this.stack.length > 1) {
        const l = this.stack.pop();
        this.need.push(l);
        this.bits.push({ kind: 'layer', layer: l, x: c.x, y: this.stackTop(), vx: rand(-160, 160), vy: -260, life: 1, max: 1, rot: 0, vr: rand(-8, 8) });
        this.paintOrder();
      }
      this.pops.push({ x: c.x, y: this.stackTop() - 20, text: '¡PICA!', life: 0.9, size: 15 });
    }

    // ------------------------------------------------------------- cierre
    clear(word) {
      this.cleared = true;
      this.sound.win();
      this.say(word || '¡PARED AL PISO!', 1.7);
      ['l', 'r', 't'].forEach(s => { this.bulge[s].v += 520; });
      this.timers.push({ t: 1.5, fn: () => {
        this.cleared = false;
        const next = this.level + 1;
        if (next < LEVELS.length) return this.startLevel(next);
        this.lap += 1;
        this.startLevel(0);
      } });
    }

    loseLife() {
      this.lives -= 1;
      this.combo = 0;
      this.paint();
      if (this.lives > 0) { this.balls = [this.newBall()]; this.power = {}; return; }
      this.state = 'over';
      this.sound.hush();
      this.sound.over();
      const record = this.score > this.best.score;
      if (record) this.best.score = this.score;
      this.best.level = Math.max(this.best.level || 0, this.level + 1);
      try { localStorage.setItem(BEST_KEY, JSON.stringify(this.best)); } catch (e) { /* sin almacenamiento */ }
      const plates = this.served === 1 ? '1 burger despachada' : `${this.served} burgers despachadas`;
      setTimeout(() => {
        if (this.state === 'over') this.message(record ? '¡RÉCORD<br>DEL TURNO!' : 'SE QUEMÓ<br>SMILEY.', `<b>${num(this.score)}</b> puntos y ${plates}.${record ? '' : ` Tu mejor turno: ${num(this.best.score)}.`}`, 'OTRA VEZ', true);
      }, 700);
      this.paint();
    }

    burn(x) {
      this.heat = 1;
      this.shake = 8;
      this.sound.fall();
      this.buzz([30, 40, 60]);
      this.smoke(x, 16);
    }

    addCombo() {
      this.combo += 1;
      this.comboT = 2.1;
      if (CHEERS[this.combo]) { this.cheer(CHEERS[this.combo]); this.sound.cheer(this.combo); if (this.combo > 6) this.dropPower(rand(80, W - 80), 60); }
    }

    gain(points, x, y, word) {
      const mult = 1 + Math.floor(this.combo / 6);
      const total = points * mult;
      this.score += total;
      this.hud.score.textContent = num(this.score);
      if (this.pops.length < 14) this.pops.push({ x, y, text: word || '+' + total, life: 0.7, size: Math.min(20, 9 + mult * 2 + points / 60) });
    }

    cheer(text) { this.pops = this.pops.filter(p => !p.big); this.pops.push({ big: true, x: W / 2, y: this.H * 0.68, text, life: 1.1, size: Math.min(30, 480 / text.length) }); }
    say(text, secs, sub) { this.shout = { text, sub, life: secs, max: secs }; }
    buzz(p) { if (this.touch && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* no disponible */ } } }

    // ------------------------------------------------------------- efectos
    shard(k, vx, vy) {
      const color = { r: C.red, b: C.blue, c: C.cream, i: C.cream, k: C.black }[k.type];
      const cols = 3, rows = 2;
      for (let i = 0; i < cols * rows; i++) {
        this.bits.push({
          kind: 'shard', w: k.w / cols * rand(0.6, 1), h: k.h / rows * rand(0.6, 1), color,
          x: k.x + (i % cols + 0.5) * k.w / cols, y: k.y + (Math.floor(i / cols) + 0.5) * k.h / rows,
          vx: vx * 0.22 + rand(-85, 85), vy: vy * 0.18 + rand(-120, 40), rot: 0, vr: rand(-10, 10), life: 0.8, max: 0.8
        });
      }
      if (this.bits.length > 170) this.bits.splice(0, this.bits.length - 170);
    }

    smoke(x, n) {
      for (let i = 0; i < n; i++) this.bits.push({ kind: 'dust', x: x + rand(-14, 14), y: this.H - GRILL, vx: rand(-34, 34), vy: rand(-130, -40), life: rand(0.5, 1), max: 1, size: rand(5, 13), color: pick([C.black, C.blue, C.red]) });
    }

    effects(dt) {
      this.shake = Math.max(0, this.shake - dt * 34);
      this.heat = Math.max(0, this.heat - dt * 1.4);
      this.flash = Math.max(0, this.flash - dt);
      this.tray.squash = Math.max(0, this.tray.squash - dt * 5.5);
      this.tray.flash = Math.max(0, this.tray.flash - dt);
      for (const s in this.bulge) { const b = this.bulge[s]; b.v += (-b.amp * 620 - b.v * 13) * dt; b.amp = clamp(b.amp + b.v * dt, -9, 13); }
      this.bricks.forEach(k => { if (k.pop < 1) k.pop = Math.min(1, k.pop + dt * 4.2); if (k.hit > 0) k.hit -= dt; });
      this.bits = this.bits.filter(p => {
        p.life -= dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind !== 'dust') { p.vy += 720 * dt; p.rot += p.vr * dt; }
        return p.life > 0;
      });
      this.pops = this.pops.filter(p => { p.life -= dt; p.y -= 34 * dt; return p.life > 0; });
      if (this.shout && (this.shout.life -= dt) <= 0) this.shout = null;
    }

    // ------------------------------------------------------------- dibujo
    draw() {
      const { ctx, H, tray: tr } = this;
      if (!H) return;
      const sh = this.calm ? 0 : this.shake;
      ctx.setTransform(this.k, 0, 0, this.k, rand(-sh, sh) * this.k * 0.6, rand(-sh, sh) * this.k * 0.6);
      Art.room(ctx, W, H, this.bulge, this.heat);

      if (this.combo > 2) {
        const pulse = 1 + Math.max(0, this.comboT - 1.9) * 1.4;
        ctx.globalAlpha = clamp(this.comboT, 0, 1) * 0.55;
        Art.text(ctx, 'x' + this.combo, W / 2, H * 0.6, 86 * pulse, C.blue, { tall: 1.6 });
        ctx.globalAlpha = 1;
      }

      this.bricks.forEach(b => { if (b.pop > 0) Art.brick(ctx, b, this.t); });
      if (this.shout) this.drawShout();   // debajo de Smiley: nunca tapa la jugada

      if (this.boss) {
        const d = this.boss;
        Art.dealer(ctx, d, this.t);
        ctx.fillStyle = C.black; ctx.fillRect(60, WALL + 7, W - 120, 9);
        ctx.fillStyle = C.red; ctx.fillRect(62, WALL + 9, (W - 124) * Math.max(0, d.hp / d.max), 5);
      }

      this.fries.forEach(f => {
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r);
        ctx.fillStyle = C.red; ctx.fillRect(-4, -11, 8, 22); ctx.fillStyle = C.cream; ctx.fillRect(-2.4, -9.4, 4.8, 18.8);
        ctx.restore();
      });

      const low = this.drops.filter(d => d.layer).sort((a, b) => b.y - a.y)[0];
      this.drops.forEach(d => {
        if (d.power) { Art.badge(ctx, d.x, d.y, POWERS[d.power].text, d.t); return; }
        Art.drop(ctx, d.layer, d.x, d.y, d.t);
        if (d === low && !this.seen.launch && this.stack.length < 3 && d.y > 120) Art.text(ctx, 'ATRÁPALO', d.x, d.y - 36, 11, C.red, { line: C.cream });
      });
      this.chilis.forEach(c => Art.chili(ctx, c.x, c.y, c.rot));

      this.drawTray();

      const hot = !!this.power.HOT;
      this.balls.forEach(b => {
        b.trail.forEach(([x, y], i) => {
          ctx.globalAlpha = (i + 1) / b.trail.length * 0.5;
          ctx.fillStyle = hot ? C.red : C.blue;
          ctx.beginPath(); ctx.arc(x, y, BALL * (0.3 + i / b.trail.length * 0.6), 0, 7); ctx.fill();
        });
        ctx.globalAlpha = 1;
        const q = b.sq * 0.34, side = b.sqa !== 0;
        const scared = !b.held && b.vy > 0 && b.y > H * 0.66 && Math.abs(b.x - tr.x) > tr.w * 0.6;
        Art.smiley(ctx, b.x, b.y, BALL, Math.sin(b.rot) * 0.5, 1 + (side ? -q : q), 1 + (side ? q : -q), hot ? 'fuego' : scared ? 'susto' : 'feliz');
      });

      this.rockets.forEach(r => {
        ctx.fillStyle = C.red;
        ctx.beginPath(); ctx.moveTo(r.x - 26, r.y - 4); ctx.lineTo(r.x + rand(-5, 5), r.y + rand(40, 66)); ctx.lineTo(r.x + 26, r.y - 4); ctx.fill();
        Art.tower(ctx, r.layers, r.x, r.y, STACK_W + 10, 0);
      });

      this.bits.forEach(p => {
        const a = p.life / p.max;
        if (p.kind === 'layer') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.min(1, a * 3); Art.layer(ctx, p.layer, 0, 8, 70); ctx.restore(); ctx.globalAlpha = 1; return; }
        ctx.fillStyle = p.color;
        if (p.kind === 'dust') { ctx.globalAlpha = Math.min(1, a * 1.4) * 0.8; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.4 - a * 0.6), 0, 7); ctx.fill(); ctx.globalAlpha = 1; return; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.min(1, a * 2), Math.min(1, a * 2));
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        if (p.color === C.cream) { ctx.strokeStyle = C.red; ctx.lineWidth = 1.2; ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        ctx.restore();
      });
      this.pops.forEach(p => { ctx.globalAlpha = Math.min(1, p.life * 3); Art.text(ctx, p.text, p.x, p.y, p.size, C.red, { line: C.cream }); ctx.globalAlpha = 1; });

      if (this.state === 'play' || this.state === 'pause') this.hints();
      if (this.flash > 0 && !this.calm) { ctx.globalAlpha = Math.min(0.75, this.flash * 5); ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    }

    drawTray() {
      const { ctx, tray: tr } = this;
      const y = this.trayY();
      const squash = Math.sin(tr.squash * Math.PI) * 0.16;
      const shiver = this.ready ? Math.sin(this.t * 46) * 1.1 : 0;
      ctx.save();
      ctx.translate(tr.x + shiver, y);
      ctx.rotate(tr.tilt);
      ctx.scale(1 + squash * 0.7, 1 - squash);
      Art.tower(ctx, this.stack, 0, 1, STACK_W, tr.lean);
      ctx.restore();
      Art.tray(ctx, tr.x, y + squash * 14, tr.w, tr.tilt, tr.flash);
      // Lo que queda de cada ayuda, bajo la bandeja
      Object.keys(this.power).forEach((k, i) => {
        ctx.fillStyle = C.blue; ctx.fillRect(tr.x - 34, y + 15 + i * 6, 68, 3.5);
        ctx.fillStyle = C.red; ctx.fillRect(tr.x - 34, y + 15 + i * 6, 68 * this.power[k] / POWERS[k].seconds, 3.5);
      });
    }

    hints() {
      const { ctx, tray: tr } = this;
      if (this.balls.some(b => b.held) && !this.cleared) {
        if (Math.floor(this.t * 2.4) % 3) Art.text(ctx, this.touch ? 'TOCA PARA LANZAR' : 'CLIC O ESPACIO', W / 2, this.stackTop() - 58, 13, C.red, { line: C.cream });
      } else if (this.ready && Math.floor(this.t * 5) % 3) {
        Art.text(ctx, this.touch ? '¡TOCA Y LÁNZALA!' : '¡CLIC Y LÁNZALA!', clamp(tr.x, 104, W - 104), this.stackTop() - 24, 13, C.red, { line: C.cream });
      }
    }

    drawShout() {
      const { ctx, H } = this;
      const s = this.shout, age = s.max - s.life;
      const inn = Math.min(1, age / 0.16), out = Math.min(1, s.life / 0.14);
      const size = Math.min(46, 560 / s.text.length);
      const y = H * 0.47;
      const band = (size * 1.55 + (s.sub ? 34 : 18)) * Math.min(inn, out);
      ctx.fillStyle = C.red;
      ctx.fillRect(0, y - band / 2, W, band);
      if (inn < 1) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, y - band / 2, W, band); ctx.clip();
      const pop = 1 + Math.max(0, 0.26 - age) * 1.2;
      Art.text(ctx, s.text, W / 2, y - (s.sub ? 9 : -2), size * pop, C.cream, { tall: 1.4 });
      if (s.sub) Art.text(ctx, s.sub, W / 2, y + size * 0.78 + 3, Math.min(13, 580 / s.sub.length), C.cream, { tall: 1 });
      ctx.restore();
    }

    // ------------------------------------------------------------- tablero
    paint() {
      this.hud.score.textContent = num(this.score);
      this.hud.best.textContent = num(this.best.score);
      this.hud.lives.innerHTML = '<i></i>'.repeat(Math.max(0, this.lives));
      this.hud.lives.setAttribute('aria-label', `Vidas: ${this.lives}`);
    }

    paintOrder() {
      this.hud.order.textContent = this.recipe.name;
      const missing = [...this.need];
      this.hud.layers.innerHTML = [...this.recipe.layers].reverse().map(k => {
        const i = missing.indexOf(k);
        if (i >= 0) missing.splice(i, 1);
        const [y, h] = LAYERS[k];
        return `<li class="${i >= 0 ? '' : 'is-on'}"><i style="--o:${y};--h:${h}"></i><span>${k.toUpperCase()}</span></li>`;
      }).join('');
    }

    paintMute() {
      this.hud.mute.firstElementChild.textContent = this.sound.muted ? 'SONIDO: NO' : 'SONIDO: SÍ';
      this.hud.mute.classList.toggle('is-off', this.sound.muted);
    }

    message(title, sub, button, menu) {
      this.hud.title.innerHTML = title;
      this.hud.sub.innerHTML = sub;
      this.hud.main.textContent = button;
      this.hud.menu.hidden = !menu;
      this.hud.message.hidden = false;
      this.shell.classList.remove('is-playing');
    }

    hideMessage() {
      this.hud.message.hidden = true;
      this.shell.classList.add('is-playing');
      this.hud.main.blur();
    }
  }

  window.CPGame.BurgerBreaker = BurgerBreaker;
})();
