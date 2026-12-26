// CP Burger Breaker - Dibujo. Todo sale de la marca: la caja de cuatro paredes
// del cargador, las capas de la burger (assets/img/capas_burger.webp) y Smiley.
window.CPGame = window.CPGame || {};

(function () {
  const C = { red: '#FF1011', dark: '#B00000', blue: '#A8CED4', cream: '#FEF9EF', black: '#171717' };
  const FONT = "'Supply', ui-monospace, monospace";
  const WALL = 22;          // grosor de las paredes
  const GRILL = 20;         // plancha del piso

  const sheet = new Image();
  sheet.src = 'assets/img/capas_burger.webp';
  // Fila de cada capa en la lámina [y, alto] y cuánto sube la torre al ponerla
  const LAYERS = {
    pan: [725, 100, 74], salsa: [666, 55, 27], carne: [450, 102, 50], queso: [556, 106, 46],
    cebolla: [362, 84, 42], tomate: [268, 90, 52], lechuga: [170, 94, 58], tapa: [0, 166, 120]
  };

  function layer(ctx, kind, cx, bottom, width) {
    const [sy, sh] = LAYERS[kind];
    const h = sh * width / 560;
    ctx.drawImage(sheet, 0, sy, 560, sh, cx - width / 2, bottom - h, width, h);
  }

  // Torre de capas desde abajo. lean desplaza cada capa respecto a la anterior.
  function tower(ctx, layers, cx, base, width, lean) {
    let y = base, x = cx;
    layers.forEach((kind, i) => {
      layer(ctx, kind, x, y, width);
      y -= LAYERS[kind][2] * width / 560;
      x += lean * (i + 1) * 0.55;
    });
    return base - y;
  }
  const towerHeight = (layers, width) => layers.reduce((s, k) => s + LAYERS[k][2], 0) * width / 560;

  // Letra alta de la marca
  function text(ctx, str, x, y, size, color, opt) {
    const { tall = 1.5, align = 'center', rot = 0, line = null } = opt || {};
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(1, tall);
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    if (line) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.28; ctx.strokeStyle = line; ctx.strokeText(str, 0, 0); }
    ctx.fillStyle = color;
    ctx.fillText(str, 0, 0);
    ctx.restore();
  }

  // El cuarto. bulge = {l,r,t}: {at, amp} cuánto se abomba cada pared y dónde
  function room(ctx, W, H, bulge, heat) {
    ctx.fillStyle = C.cream;
    ctx.fillRect(0, 0, W, H);
    const T = WALL;
    const side = (sign, b, edge) => {
      const x = edge - sign * T;
      ctx.fillStyle = C.blue;
      ctx.beginPath();
      ctx.moveTo(edge, 0);
      ctx.lineTo(x, T);
      ctx.quadraticCurveTo(x, Math.max(T, b.at - 130), x + sign * b.amp, b.at);
      ctx.quadraticCurveTo(x, b.at + 130, x, H);
      ctx.lineTo(edge, H);
      ctx.fill();
    };
    side(-1, bulge.l, 0);
    side(1, bulge.r, W);
    ctx.fillStyle = C.red;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(T, T);
    ctx.quadraticCurveTo(bulge.t.at, T - bulge.t.amp * 2, W - T, T);
    ctx.lineTo(W, 0);
    ctx.fill();
    text(ctx, 'CUATRO', W / 2, T / 2 - bulge.t.amp * 0.5 + 1, 12, C.cream, { tall: 1.25 });
    text(ctx, 'PAREDES', T / 2 - bulge.l.amp * 0.5, H / 2, 12, C.red, { tall: 1.25, rot: -Math.PI / 2 });
    text(ctx, 'PAREDES', W - T / 2 + bulge.r.amp * 0.5, H / 2, 12, C.red, { tall: 1.25, rot: Math.PI / 2 });
    // Plancha: lo que cae ahí se quema
    ctx.fillStyle = C.black;
    ctx.fillRect(0, H - GRILL, W, GRILL);
    ctx.fillStyle = heat > 0 ? C.red : '#4A1210';
    for (let x = 10; x < W; x += 19) ctx.fillRect(x, H - GRILL + 6, 9, 3 + heat * 5);
  }

  function brick(ctx, b, t) {
    const { x, y, w, h } = b;
    const wob = b.hit > 0 ? Math.sin(b.hit * 40) * b.hit * 9 : 0;
    ctx.save();
    ctx.translate(x + w / 2 + wob, y + h / 2);
    if (b.pop < 1) { const k = Math.max(0, b.pop); ctx.scale(k * (2 - k) * (1 + (1 - k) * 0.2), k); }
    const fill = { r: C.red, b: C.blue, c: C.cream, i: C.cream, k: C.black }[b.type];
    ctx.fillStyle = b.hit > 0.12 ? '#FFF' : fill;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.lineWidth = b.type === 'i' ? 2.4 : 1.6;
    ctx.strokeStyle = b.type === 'k' || b.type === 'i' ? C.black : b.type === 'r' ? C.dark : C.red;
    ctx.strokeRect(-w / 2 + 0.8, -h / 2 + 0.8, w - 1.6, h - 1.6);
    if (b.type === 'i') {
      // Se ve cuál ingrediente trae: apuntarle es parte del juego
      const [sy, sh] = LAYERS[b.kind];
      const iw = Math.min(w - 6, 42), ih = Math.min(h - 6, sh * iw / 560 * 2.1);
      ctx.drawImage(sheet, 0, sy, 560, sh, -iw / 2, -ih / 2 + Math.sin(t * 4 + x) * 0.9, iw, ih);
    } else if (b.type === 'k') {
      ctx.strokeStyle = C.cream;
      ctx.lineWidth = 1.3;
      if (b.hp === 1) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.28, -h / 2); ctx.lineTo(-w * 0.08, -1); ctx.lineTo(-w * 0.2, h / 2);
        ctx.moveTo(-w * 0.08, -1); ctx.lineTo(w * 0.2, 2); ctx.lineTo(w * 0.32, -h / 2);
        ctx.stroke();
      } else ctx.strokeRect(-w / 2 + 3.5, -h / 2 + 3.5, w - 7, h - 7);
    } else {
      ctx.fillStyle = b.type === 'r' ? 'rgba(254,249,239,.28)' : 'rgba(255,16,17,.16)';
      ctx.fillRect(-w / 2 + 3.5, -h / 2 + 3.5, w - 7, 2);
    }
    ctx.restore();
  }

  // Smiley: mood = 'feliz' | 'susto' | 'fuego'
  function smiley(ctx, x, y, r, rot, sx, sy, mood) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.fillStyle = mood === 'fuego' ? C.black : C.red;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.fillStyle = mood === 'fuego' ? C.red : C.cream;
    ctx.beginPath(); ctx.arc(0, 0, r - 2.2, 0, 7); ctx.fill();
    const ink = mood === 'fuego' ? C.cream : C.red;
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.arc(-r * 0.31, -r * 0.2, r * 0.13, 0, 7); ctx.arc(r * 0.31, -r * 0.2, r * 0.13, 0, 7); ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = r * 0.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'susto') ctx.arc(0, r * 0.32, r * 0.18, 0, 7);
    else ctx.arc(0, r * 0.02, r * 0.45, 0.5, Math.PI - 0.5);
    ctx.stroke();
    ctx.restore();
  }

  function tray(ctx, x, y, w, tilt, flash) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = flash > 0 ? C.red : C.black;
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 4, 0); ctx.lineTo(w / 2 + 4, 0); ctx.lineTo(w / 2 - 7, 10); ctx.lineTo(-w / 2 + 7, 10);
    ctx.fill();
    text(ctx, 'C/P', 0, 5.6, 7, C.cream, { tall: 1 });
    ctx.restore();
  }

  // Burger Dealer: pan de sombrero negro, gafas oscuras y abrigo
  function dealer(ctx, d, t) {
    const hurt = d.hurt > 0;
    ctx.save();
    ctx.translate(d.x + (hurt ? Math.sin(t * 90) * 4 : 0), d.y + Math.sin(t * 3) * 4);
    ctx.rotate(Math.sin(t * 2.2) * 0.05);
    const s = d.chief ? 1.18 : 1;
    ctx.scale(s, s * (1 - d.hurt * 0.5));
    // abrigo
    ctx.fillStyle = C.black;
    ctx.beginPath();
    ctx.moveTo(-34, 26); ctx.lineTo(34, 26); ctx.lineTo(52, 74); ctx.lineTo(-52, 74);
    ctx.fill();
    ctx.fillStyle = C.red;
    ctx.beginPath(); ctx.moveTo(-13, 26); ctx.lineTo(13, 26); ctx.lineTo(0, 60); ctx.fill();
    // cara: una burger completa
    layer(ctx, 'pan', 0, 36, 92);
    layer(ctx, 'carne', 0, 26, 98);
    layer(ctx, 'queso', 0, 24, 96);
    layer(ctx, 'tapa', 0, 10, 92);
    // gafas
    ctx.fillStyle = hurt ? C.red : C.black;
    ctx.fillRect(-32, -8, 27, 13);
    ctx.fillRect(5, -8, 27, 13);
    ctx.fillRect(-6, -7, 12, 3);
    ctx.fillStyle = C.cream;
    ctx.fillRect(-28, -5, 7, 3);
    ctx.fillRect(9, -5, 7, 3);
    // sombrero (el jefe lleva corona)
    if (d.chief) {
      ctx.fillStyle = C.red;
      ctx.beginPath();
      ctx.moveTo(-26, -12); ctx.lineTo(-32, -38); ctx.lineTo(-15, -26); ctx.lineTo(0, -44); ctx.lineTo(15, -26); ctx.lineTo(32, -38); ctx.lineTo(26, -12);
      ctx.fill();
      ctx.strokeStyle = C.black; ctx.lineWidth = 2.5; ctx.stroke();
    } else {
      ctx.fillStyle = C.black;
      ctx.fillRect(-46, -17, 92, 6);
      ctx.beginPath(); ctx.moveTo(-28, -16); ctx.lineTo(-22, -38); ctx.quadraticCurveTo(0, -30, 22, -38); ctx.lineTo(28, -16); ctx.fill();
      ctx.fillStyle = C.red; ctx.fillRect(-27, -22, 54, 5);
    }
    ctx.restore();
  }

  function chili(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = C.black;
    ctx.beginPath(); ctx.moveTo(-6, -9); ctx.quadraticCurveTo(10, -8, 3, 14); ctx.quadraticCurveTo(-2, 3, -6, -9); ctx.fill();
    ctx.fillStyle = C.red; ctx.fillRect(-7, -13, 6, 5);
    ctx.restore();
  }

  // Ingrediente cayendo: el disco azul lo separa del fondo crema
  function drop(ctx, kind, x, y, t) {
    ctx.save();
    ctx.translate(x + Math.sin(t * 4) * 5, y);
    ctx.fillStyle = C.blue;
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, 7); ctx.fill();
    ctx.rotate(Math.sin(t * 4 + 1) * 0.16);
    const h = LAYERS[kind][1] * 74 / 560;
    layer(ctx, kind, 0, h / 2, 74);
    ctx.restore();
  }

  function badge(ctx, x, y, str, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 5) * 0.14);
    ctx.fillStyle = C.red;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2 + t, r = i % 2 ? 19 : 25;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.86);
    }
    ctx.fill();
    text(ctx, str, 0, 0.5, str.length > 4 ? 9.5 : 12, C.cream, { tall: 1.5 });
    ctx.restore();
  }

  window.CPGame.Art = { C, WALL, GRILL, LAYERS, sheet, layer, tower, towerHeight, text, room, brick, smiley, tray, dealer, chili, drop, badge };
})();
