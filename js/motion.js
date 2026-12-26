// Cuatro Paredes - Movimiento de la portada (ver css/motion.css).
// Nada aquí es necesario para comprar: si este archivo no carga, la web funciona igual.
(function () {
  const calm = !window.cpMotion;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  interruptor();
  estado();
  cinta();
  if (calm) return;
  titular();
  entradas();
  afiche();
  focos();
  paquete();
  sello();
  puertaDelClub();

  function interruptor() {
    const btn = $('#motionToggle');
    btn.textContent = calm ? 'Activar movimiento' : 'Quitar movimiento';
    btn.addEventListener('click', () => {
      try {
        localStorage.setItem('cp-motion', calm ? '1' : '0');
        sessionStorage.removeItem('cp-intro');
      } catch (e) { return; }
      scrollTo(0, 0);
      location.replace(location.pathname);
    });
  }

  // Abierto o cerrado según el horario publicado, en hora de Colombia (UTC-5)
  function estado() {
    const el = $('#estado');
    const now = new Date(Date.now() - 5 * 3600000);
    const day = now.getUTCDay();
    const min = now.getUTCHours() * 60 + now.getUTCMinutes();
    const long = day === 0 || day >= 5;
    // Donde el horario publicado no alcanza, no se afirma nada: los festivos entre
    // semana cierran a las 11 (y no a las 10:30), y en Navidad y Año Nuevo cambia.
    const special = (d) => ['12-24', '12-25', '12-31', '01-01'].includes(d.toISOString().slice(5, 10));
    if (!long && min >= 1350 && min < 1380) return;
    if (special(now) || (min >= 1350 && special(new Date(+now + 86400000)))) return;
    const open = min >= 720 && min < (long ? 1380 : 1350);
    el.dataset.abierto = open ? '1' : '0';
    el.textContent = open ? `ABIERTO HASTA LAS ${long ? '11:00' : '10:30'} P.M.` : `CERRADO. ${min < 720 ? 'HOY' : 'MAÑANA'} ABRIMOS 12:00`;
    el.hidden = false;
  }

  // La cinta de ingredientes y la carita del encabezado avanzan con la página
  function cinta() {
    const tape = $('#tape');
    const one = tape.innerHTML;
    tape.innerHTML = one.repeat(6);
    $$('span', tape).slice(1).forEach(s => s.setAttribute('aria-hidden', 'true'));
    if (calm) return;
    const face = $('.brand .ico-smiley');
    let ticking = false;
    const move = () => {
      ticking = false;
      const w = tape.firstElementChild.offsetWidth;
      if (scrollY < innerHeight * 1.5) tape.style.transform = `translateX(${-((scrollY * 0.9 + 40) % w)}px)`;
      face.style.setProperty('--roll', (scrollY * 0.35).toFixed(1) + 'deg');
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
    move();
  }

  // El titular se aplasta bajo el cursor; en celular, donde se toque
  function titular() {
    const title = $('.hero-title');
    const lines = $$('.smash', title);
    lines.forEach(l => { l.innerHTML = [...l.textContent].map(c => c === ' ' ? ' ' : `<i>${c}</i>`).join(''); });
    const letters = $$('.smash i', title);
    let spots = null;
    const measure = () => { spots = letters.map(l => { const r = l.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 + scrollY]; }); };
    const press = (x, y, reach) => letters.forEach((l, i) => {
      const d = Math.hypot(spots[i][0] - x, (spots[i][1] - y) * 0.8) / reach;
      l.style.setProperty('--k', Math.max(0, 1 - d).toFixed(2));
    });
    const release = () => { lines.forEach(l => l.classList.remove('is-hot')); letters.forEach(l => l.style.setProperty('--k', 0)); };
    addEventListener('resize', () => { spots = null; });

    let queued = null;
    title.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!queued) requestAnimationFrame(() => {
        if (!spots) measure();
        lines.forEach(l => l.classList.add('is-hot'));
        if (queued) press(queued[0], queued[1], 190);
        queued = null;
      });
      queued = [e.clientX, e.clientY + scrollY];
    });
    title.addEventListener('pointerleave', () => { queued = null; release(); });
    title.addEventListener('click', (e) => {
      if (!spots) measure();
      lines.forEach(l => l.classList.add('is-hot'));
      press(e.clientX, e.clientY + scrollY, 320);
      setTimeout(release, 170);
    });
  }

  // Marcos y fotos: se arman al aparecer. El menú se vuelve a llenar en cada
  // pestaña, por eso se observa la caja completa.
  function entradas() {
    const io = new IntersectionObserver(list => list.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add('is-in');
      io.unobserve(target);
    }), { threshold: 0.18 });

    const menu = $('#menuItems');
    const prepare = () => {
      $$('.item', menu).forEach((item, i) => {
        item.style.setProperty('--i', i % 3);
        item.classList.add('walls');
        const media = $('.item-media', item);
        if ($('img', media)) { media.classList.add('print'); io.observe(media); }
        io.observe(item);
      });
      $$('.price-row', menu).forEach((row, i) => row.style.setProperty('--i', i));
    };
    prepare();
    new MutationObserver(prepare).observe(menu, { childList: true });
  }

  function afiche() {
    const art = $('#worldArt');
    const boil = () => {
      art.classList.remove('is-boiling');
      void art.offsetWidth;
      art.classList.add('is-boiling');
    };
    $('img', art).addEventListener('animationend', () => art.classList.remove('is-boiling'));
    $('img', art).addEventListener('click', boil);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      art.classList.add('is-in');
      boil();
      io.disconnect();
    }, { threshold: 0.3 });
    io.observe(art);
  }

  // Reflectores reales de la fachada: posición en la foto (0 a 1) y alcance
  function focos() {
    const photo = $('.casas-photo');
    const img = $('img', photo);
    const spots = [[.083, .292, .2], [.242, .29, .2], [.72, .283, .2], [.874, .281, .2], [.486, .327, .22], [.272, .438, .24], [.747, .433, .24], [.505, .55, .42]];
    photo.classList.add('is-off');
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      await img.decode().catch(() => {});
      const { width: w, height: h } = photo.getBoundingClientRect();
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      const ox = (w - img.naturalWidth * k) * px;
      const oy = (h - img.naturalHeight * k) * py;
      spots.forEach(([u, v, d], i) => {
        const f = img.cloneNode();
        f.className = 'foco';
        f.alt = '';
        f.loading = 'eager';
        f.style.cssText = `--x:${ox + u * img.naturalWidth * k}px;--y:${oy + v * img.naturalHeight * k}px;--d:${d * img.naturalWidth * k}px;--w:${200 + i * 130}ms`;
        photo.appendChild(f);
      });
      setTimeout(() => {
        photo.classList.remove('is-off');
        setTimeout(() => $$('.foco', photo).forEach(f => f.remove()), 550);
      }, 200 + spots.length * 130 + 300);
    }, { threshold: 0.35 });
    io.observe(photo);
  }

  // Agregar: la foto se envuelve en papel y salta al botón del pedido
  function paquete() {
    let from = null;
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-item], #productAdd');
      if (!btn) return;
      const box = btn.id === 'productAdd' ? $('.product-photo') : btn.closest('.item, .price-row');
      const pic = box && ($('img', box) || box);
      if (pic) { const r = pic.getBoundingClientRect(); from = [r.left + r.width / 2, Math.max(70, r.top + r.height / 2)]; }
    }, true);

    document.addEventListener('cp:agregado', ({ detail }) => {
      const to = $$('[data-order-open]').find(b => b.offsetWidth && b.getBoundingClientRect().top < innerHeight);
      if (!from || !to || $('.paquete')) return;
      const pack = document.createElement('div');
      pack.className = 'paquete';
      pack.innerHTML = `<img src="${detail.image}" alt=""><u></u><u></u><u></u><u></u><s><span class="ico ico-smiley" style="width:40px;height:40px"></span></s>`;
      document.body.appendChild(pack);
      const [x, y] = [from[0] - 60, from[1] - 60];
      const r = to.getBoundingClientRect();
      const [tx, ty] = [r.left + r.width / 2 - 60, r.top + r.height / 2 - 60];
      const top = Math.max(-20, Math.min(y, ty) - 90);
      const turns = ['rotateX(-96deg)', 'rotateY(-96deg)', 'rotateX(96deg)', 'rotateY(96deg)'];
      $$('u', pack).forEach((u, i) => u.animate([{ transform: turns[i], opacity: 1 }, { transform: 'none', opacity: 1 }],
        { duration: 150, delay: 40 + i * 45, easing: 'ease-in', fill: 'backwards' }));
      $('s', pack).animate([{ transform: 'scale(3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 120, delay: 310, fill: 'backwards', easing: 'ease-in' });
      pack.animate([
        { transform: `translate(${x}px,${y}px) scale(.8)` },
        { transform: `translate(${x}px,${y}px) scale(1)`, offset: 0.12 },
        { transform: `translate(${x}px,${y}px) scale(1.08,.86)`, offset: 0.56, easing: 'cubic-bezier(.2,.7,.5,1)' },
        { transform: `translate(${(x + tx) / 2}px,${top}px) scale(.75) rotate(170deg)`, offset: 0.78, easing: 'cubic-bezier(.6,0,.9,.6)' },
        { transform: `translate(${tx}px,${ty}px) scale(.16) rotate(360deg)` }
      ], { duration: 780, fill: 'both' }).finished.catch(() => {}).then(() => {
        pack.remove();
        to.classList.add('is-bumped');
        setTimeout(() => to.classList.remove('is-bumped'), 450);
      });
    });
  }

  function sello() {
    document.addEventListener('cp:enviado', () => {
      const el = document.createElement('div');
      el.className = 'sello';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<div><span class="ico ico-smiley"></span><p>NEGOCIO<br>REDONDO.</p></div>';
      document.body.appendChild(el);
      el.firstChild.animate([
        { transform: 'scale(2.6) rotate(-20deg)', opacity: 0 }, { transform: 'scale(.94) rotate(-7deg)', opacity: 1, offset: 0.13 },
        { transform: 'scale(1) rotate(-7deg)', opacity: 1, offset: 0.18 }, { transform: 'scale(1) rotate(-7deg)', opacity: 1, offset: 0.86 },
        { transform: 'scale(.9) rotate(-7deg)', opacity: 0 }
      ], { duration: 1700, easing: 'ease-in' }).finished.catch(() => {}).then(() => el.remove());
    });
  }

  // De la web al Club se pasa atravesando un muro
  function puertaDelClub() {
    $$('a[href="/club/"]').forEach(a => a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !window.CPMuro) return;
      e.preventDefault();
      window.CPMuro.levantar().then(() => { location.href = a.href; });
    }));
    // Al volver con "atrás" la página puede salir de la memoria con el muro puesto
    addEventListener('pageshow', (e) => { if (e.persisted && window.CPMuro) window.CPMuro.quitar(); });
  }
})();
