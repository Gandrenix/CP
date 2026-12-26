// Cuatro Paredes - Muro de ladrillos pixel. Es la puerta entre la web (impreso)
// y el Club (videojuego): la web lo levanta al salir y el Club lo tumba al entrar.
// Lo usan index.html y club/index.html.
window.CPMuro = (function () {
  const BW = 16, BH = 8, PX = 4;              // ladrillo en píxeles virtuales y tamaño del píxel
  const reduced = () => !window.cpMotion;
  let canvas;

  function build() {
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.ceil(innerWidth / PX);
    canvas.height = Math.ceil(innerHeight / PX);
    canvas.style.cssText = `position:fixed;left:0;top:0;width:${canvas.width * PX}px;height:${canvas.height * PX}px;z-index:20000;image-rendering:pixelated;pointer-events:none`;
    document.body.appendChild(canvas);
    const rows = Math.ceil(canvas.height / BH);
    const cols = Math.ceil(canvas.width / BW) + 1;
    const bricks = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      bricks.push({ x: c * BW - (r % 2 ? BW / 2 : 0), y: canvas.height - (r + 1) * BH, r: r / rows, j: Math.random(), dark: Math.random() < 0.16 });
    }
    return bricks;
  }

  function brick(g, b, x, y) {
    g.fillStyle = '#171717'; g.fillRect(x, y, BW, BH);
    g.fillStyle = b.dark ? '#C40D12' : '#FF1011'; g.fillRect(x, y, BW - 1, BH - 1);
    g.fillStyle = b.dark ? '#E11318' : '#FF5A55'; g.fillRect(x, y, BW - 1, 1);
    g.fillStyle = '#A5171C'; g.fillRect(x, y + BH - 2, BW - 1, 1);
  }

  // draw(g, bricks, p) con p de 0 a 1, a 24 cuadros por segundo: se siente de consola
  function run(ms, draw) {
    const bricks = build();
    const g = canvas.getContext('2d');
    const mine = canvas;
    return new Promise(resolve => {
      const start = performance.now();
      let last = -1;
      (function step(now) {
        const p = Math.min(1, Math.max(0, (now - start) / ms));
        const f = Math.floor((now - start) / 42);
        if (f !== last || p === 1) { last = f; g.clearRect(0, 0, mine.width, mine.height); draw(g, bricks, p, mine.height); }
        if (p < 1) requestAnimationFrame(step); else resolve(mine);
      })(start);
    });
  }

  return {
    levantar(ms = 480) {
      if (reduced()) return Promise.resolve();
      return run(ms, (g, bricks, p) => bricks.forEach(b => {
        const t = (p * 1.35 - b.r * 0.85 - b.j * 0.12) / 0.25;
        if (t > 0) brick(g, b, b.x, Math.round(b.y - (1 - Math.min(1, t)) * 40));
      }));
    },
    tumbar(ms = 720) {
      if (reduced()) return Promise.resolve();
      return run(ms, (g, bricks, p, h) => bricks.forEach(b => {
        // Se abre un hueco desde el centro, como si alguien lo atravesara
        const t = Math.max(0, p * 1.5 - Math.abs(b.x / (canvas.width || 1) - 0.5) * 0.7 - b.r * 0.2 - b.j * 0.18);
        const y = b.y + t * t * h * 2.4;
        if (y < h) brick(g, b, Math.round(b.x + (b.j - 0.5) * t * 60), Math.round(y));
      })).then(c => c.remove());
    },
    quitar() { if (canvas) canvas.remove(); }
  };
})();
