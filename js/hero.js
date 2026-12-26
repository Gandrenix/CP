// Cuatro Paredes - Portada. La foto del Azul Maple está separada en capas
// (local, mesa, sombra, manos) y cada una se mueve según qué tan cerca está.
// Y como la burger queda en la mano de quien mira, se puede morder.
(function () {
  const hero = document.getElementById('hero');
  const photo = hero.querySelector('.hero-photo');
  const frame = hero.querySelector('.hero-frame');
  const hold = hero.querySelector('.hero-hold');
  const button = document.getElementById('heroBite');
  const label = button.firstElementChild;
  const calm = !window.cpMotion;

  if (!calm) capas();
  mordiscos();

  function capas() {
    const layers = [...photo.querySelectorAll('[data-depth]')].map(el => ({ el, depth: +el.dataset.depth }));
    const now = { x: 0, y: 0, s: 0 };
    const goal = { x: 0, y: 0, s: 0 };
    let raf = 0;

    const paint = () => {
      raf = 0;
      let moving = false;
      for (const k in now) {
        now[k] += (goal[k] - now[k]) * 0.11;
        if (Math.abs(goal[k] - now[k]) > 0.0008) moving = true;
      }
      const reach = Math.min(30, photo.offsetWidth * 0.045);
      layers.forEach(({ el, depth }) => {
        const x = now.x * reach * depth;
        const y = now.y * reach * 0.7 * depth - now.s * 80 * depth;
        const lift = el.classList.contains('hero-hands') ? 'translateY(var(--drop)) ' : '';
        el.style.transform = `${lift}translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)` + (depth === 1 ? ` rotate(${(now.x * 1.6).toFixed(2)}deg)` : '');
      });
      frame.style.transform = `rotateY(${(now.x * -3.2).toFixed(2)}deg) rotateX(${(now.y * 2.4).toFixed(2)}deg)`;
      if (moving) wake();
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(paint); };

    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      goal.x = e.clientX / innerWidth * 2 - 1;
      goal.y = e.clientY / innerHeight * 2 - 1;
      wake();
    });
    hero.addEventListener('pointerleave', () => { goal.x = goal.y = 0; wake(); });
    // Al bajar, las manos se adelantan a la foto
    addEventListener('scroll', () => {
      if (scrollY > innerHeight * 1.4) return;
      goal.s = Math.min(1, scrollY / innerHeight);
      wake();
    }, { passive: true });
    // En celular manda la inclinación, donde el navegador la entrega sin pedir permiso
    if (matchMedia('(pointer: coarse)').matches && window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) {
      let zero = null;
      const clamp = (v) => Math.max(-1, Math.min(1, v));
      addEventListener('deviceorientation', (e) => {
        if (e.gamma === null || scrollY > innerHeight) return;
        if (!zero) zero = [e.gamma, e.beta];
        // El punto neutro sigue despacio a la mano: sirve igual sentado que acostado
        zero[0] += (e.gamma - zero[0]) * 0.01;
        zero[1] += (e.beta - zero[1]) * 0.01;
        goal.x = clamp((e.gamma - zero[0]) / 16);
        goal.y = clamp((e.beta - zero[1]) / 16);
        wake();
      });
    }
  }

  // Cuatro cuadros de la misma toma: entera, primer mordisco, media, último bocado
  function mordiscos() {
    const words = ['MUÉRDELA', '¡ÑAM!', 'UNA MÁS', '¿OTRA?'];
    const frames = [hold.querySelector('img')];
    let bites = 0;
    let busy = false;

    // Los otros cuadros se piden cuando la portada ya cargó; no frenan nada
    const fetchAll = () => {
      for (let i = 1; i < 4; i++) {
        const im = new Image();
        im.src = `assets/img/hero_manos_${i + 1}.webp`;
        im.alt = '';
        im.hidden = true;
        frames.push(im);
        hold.appendChild(im);
      }
      button.hidden = false;
    };
    button.hidden = true;
    if (document.readyState === 'complete') fetchAll(); else addEventListener('load', fetchAll, { once: true });

    const show = (n) => { frames.forEach((f, i) => { f.hidden = i !== n; }); label.textContent = words[n]; };

    const migas = () => {
      const w = hold.offsetWidth;
      const colors = ['#D9923F', '#F2D29B', '#5B2D1A', '#F6E7B8'];
      for (let i = 0; i < 18; i++) {
        const m = document.createElement('i');
        m.className = 'miga';
        m.style.background = colors[i % 4];
        hold.appendChild(m);
        const px = w * (0.4 + Math.random() * 0.17), py = w * 0.16;
        const dx = (Math.random() - 0.5) * 230, dy = -40 - Math.random() * 90;
        m.animate([
          { transform: `translate(${px}px,${py}px)` },
          { transform: `translate(${px + dx * 0.6}px,${py + dy}px) rotate(200deg)`, offset: 0.38, easing: 'ease-in' },
          { transform: `translate(${px + dx}px,${py + 330}px) rotate(560deg)`, opacity: 0.7 }
        ], { duration: 640 + Math.random() * 360, easing: 'ease-out' }).finished.catch(() => {}).then(() => m.remove());
      }
    };

    // La burger se acerca a la boca, el cuadro cambia en el punto más cercano y vuelve
    const morder = async () => {
      bites += 1;
      const next = frames[bites];
      await next.decode().catch(() => {});
      if (calm) { show(bites); return; }
      const up = hold.animate([{ transform: 'none' }, { transform: 'translateY(-7%) scale(1.13)' }], { duration: 190, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
      await up.finished.catch(() => {});
      show(bites);
      migas();
      hold.animate([
        { transform: 'translateY(-7%) scale(1.13)' }, { transform: 'translateY(-4%) scale(1.09,1.03) rotate(1.2deg)', offset: 0.25 },
        { transform: 'translateY(1.5%) scale(.99) rotate(-.6deg)', offset: 0.65 }, { transform: 'none' }
      ], { duration: 460, easing: 'ease-out' });
      up.cancel();
    };

    // Terminada, llega otra entera y se abre la ficha para pedirla
    const otra = async () => {
      bites = 0;
      if (!calm) {
        const down = hold.animate([{ transform: 'none' }, { transform: 'translateY(95%) rotate(-4deg)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
        await down.finished.catch(() => {});
        show(0);
        hold.animate([{ transform: 'translateY(95%) rotate(5deg)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,1.25,.35,1)' });
        down.cancel();
      } else show(0);
      openProduct(MENU_DATA.burgers.find(b => b.id === 'azul-maple'));
    };

    const tap = async () => {
      if (busy || frames.length < 4) return;
      busy = true;
      await (bites < 3 ? morder() : otra());
      busy = false;
    };
    button.addEventListener('click', tap);
    // Tocar la burger también muerde (no los brazos ni el aire)
    const spot = document.createElement('i');
    spot.className = 'hero-spot';
    spot.addEventListener('click', tap);
    hold.appendChild(spot);
  }
})();
