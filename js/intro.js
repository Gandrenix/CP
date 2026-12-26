// Cuatro Paredes - Carga. La caja se cierra, la burger se arma al ritmo de lo
// que de verdad va cargando, un golpe de plancha y las cuatro paredes se abren.
// Una vez por visita, máximo ~2,6 s aunque la red sea lenta, y se salta tocando.
(function () {
  const root = document.documentElement;
  const box = document.getElementById('intro');
  if (!root.classList.contains('intro')) { box.remove(); return; }
  try { sessionStorage.setItem('cp-intro', '1'); } catch (e) { /* sin almacenamiento */ }

  const $ = (s) => box.querySelector(s);
  const layers = [...box.querySelectorAll('.capas i')];
  const words = ['PAN', 'SALSA', 'CARNE', 'QUESO', 'CEBOLLA', 'TOMATE', 'LECHUGA', 'PAN'];
  const walls = { t: ['X', 1], b: ['X', -1], l: ['Y', -1], r: ['Y', 1] };
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  let skipped = false;
  let wake = () => {};
  const skip = () => { skipped = true; wake(); };
  box.addEventListener('pointerdown', skip);
  addEventListener('keydown', skip, { once: true });
  // Pausa que un toque corta al instante
  const pause = (ms) => skipped ? Promise.resolve() : new Promise(r => { wake = r; setTimeout(r, ms); });

  // Progreso real: cada pieza que termina deja caer más capas
  let loaded = 0;
  const sheet = new Image();
  sheet.src = 'assets/img/capas_burger.webp';
  const hero = new Image();
  hero.src = 'assets/img/azul_maple_hero.webp';
  const jobs = [
    document.fonts ? document.fonts.load('700 1em Supply') : null,
    hero.decode().catch(() => {}),
    new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true })),
    new Promise(r => addEventListener('load', r, { once: true }))
  ];
  jobs.forEach(j => Promise.resolve(j).catch(() => {}).then(() => { loaded += 2; wake(); }));

  const flap = (key, deg) => { const [axis, sign] = walls[key]; return `rotate${axis}(${sign * deg}deg)`; };

  async function run() {
    const start = performance.now();
    Object.keys(walls).forEach((key, i) => {
      $('.wall-' + key).animate([{ transform: flap(key, -88) }, { transform: 'none' }],
        { duration: 240, delay: i * 45, easing: 'cubic-bezier(.3,0,.4,1.25)', fill: 'backwards' });
    });
    $('.intro-room').animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }],
      { duration: 260, delay: 170, easing: 'cubic-bezier(.2,1.5,.4,1)', fill: 'backwards' });
    await Promise.race([sheet.decode().catch(() => {}), wait(900)]);
    await pause(330 - (performance.now() - start));

    for (let i = 0; i < layers.length && !skipped; i++) {
      // Si la red va lenta la capa espera, pero nunca más allá del tope
      while (i >= loaded && performance.now() - start < 1700 && !skipped) await pause(60);
      $('.intro-word').textContent = words[i];
      layers[i].style.opacity = 1;
      layers[i].animate([
        { transform: 'translateY(-150%) rotate(' + (i % 2 ? 5 : -5) + 'deg)', opacity: 0 },
        { transform: 'none', opacity: 1, offset: 0.6 },
        { transform: 'scale(1.04,.82)', offset: 0.78 },
        { transform: 'none' }
      ], { duration: 210, easing: 'cubic-bezier(.5,0,.8,1)' });
      await pause(105);
    }

    if (!skipped) {
      await pause(120);
      $('.intro-word').textContent = '¡SMASH!';
      $('.capas').animate([
        { transform: 'none' }, { transform: 'scale(1.16,.55)', offset: 0.3 },
        { transform: 'scale(.95,1.1)', offset: 0.65 }, { transform: 'none' }
      ], { duration: 330, easing: 'ease-out' });
      await pause(300);
    }
    open();
  }

  function open() {
    box.style.pointerEvents = 'none';
    $('.intro-cover').remove();
    $('.intro-skip').remove();
    // La página ya se puede usar mientras las paredes terminan de caer
    root.classList.remove('intro');
    box.style.cssText += 'display:block;position:fixed;inset:0;z-index:10000;overflow:hidden;perspective:1300px';
    $('.intro-room').animate([{ transform: 'none' }, { transform: 'scale(1.1)', offset: 0.35 }, { transform: 'scale(0)' }],
      { duration: 300, easing: 'ease-in', fill: 'forwards' });
    const falls = Object.keys(walls).map((key, i) => $('.wall-' + key).animate(
      [{ transform: 'none' }, { transform: flap(key, 9), offset: 0.18 }, { transform: flap(key, -100) }],
      { duration: 620, delay: 90 + i * 40, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' }).finished);
    Promise.all(falls).catch(() => {}).then(() => box.remove());
  }

  run().catch(() => { root.classList.remove('intro'); box.remove(); });
})();
