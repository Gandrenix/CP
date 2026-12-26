// Cuatro Paredes - Controlador principal de la portada

document.addEventListener('DOMContentLoaded', () => {
  initTitles();
  initNavbar();
  initMenu();
  initProductSheet();
  initOrderButtons();
  initModals();
  initWorld();
});

// 1. Títulos -----------------------------------------------------------------
// Arma las líneas estiradas (ver .tall en main.css). "|" separa líneas. El
// texto completo queda en aria-label para que se lea de corrido.
function setTallText(el, text) {
  el.setAttribute('aria-label', text.replace('|', ' '));
  el.innerHTML = text.split('|').map(line =>
    `<span class="tall-ln" aria-hidden="true"><span style="--n:${line.length}">${line}</span></span>`
  ).join('');
}

function initTitles() {
  const titles = document.querySelectorAll('[data-type]');
  titles.forEach(el => setTallText(el, el.textContent.trim()));
  if (!('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver(entries => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.remove('is-waiting');
      target.classList.add('is-typing');
      io.unobserve(target);
    });
  }, { threshold: 0.4 });
  titles.forEach(el => { el.classList.add('is-waiting'); io.observe(el); });
}

// 2. Navegación --------------------------------------------------------------
function initNavbar() {
  const nav = document.getElementById('mainNav');
  const toggle = document.getElementById('navToggle');
  const setOpen = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar navegación' : 'Abrir navegación');
  };
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
}

function scrollToMenu() {
  document.getElementById('menu').scrollIntoView();
}

// 3. Menú --------------------------------------------------------------------
const MENU_TITLES = {
  burgers: 'LAS BURGERS.',
  combos: 'LOS COMBOS.',
  papas: 'LAS PAPAS.',
  bebidas: 'LAS BEBIDAS.',
  adiciones: 'LAS ADICIONES.'
};

const money = (n) => '$' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

function findItem(id) {
  return Object.values(MENU_DATA).flat().find(i => i.id === id);
}

function mediaHtml(item, eager) {
  return `<img src="${item.image}" alt="${item.name}"${eager ? '' : ' loading="lazy"'}>`;
}

function cardHtml(item) {
  return `
    <article class="item">
      <div class="item-media">${mediaHtml(item)}</div>
      <div class="item-body">
        <h3 class="item-name">${item.name}</h3>
        <span class="item-price">${money(item.price)}</span>
        <p class="item-desc">${item.description}</p>
        <button type="button" class="item-cta" data-item="${item.id}" aria-label="${item.options ? 'Ver opciones de' : 'Agregar'} ${item.name}">${item.options ? 'VER OPCIONES' : 'AGREGAR'}</button>
      </div>
    </article>`;
}

function rowHtml(item) {
  return `
    <div class="price-row">
      <img src="${item.image}" alt="" loading="lazy">
      <div><h3>${item.name}</h3><p>${item.description}</p></div>
      <strong>${money(item.price)}</strong>
      <button type="button" class="price-add" data-item="${item.id}" aria-label="Agregar ${item.name}">AGREGAR</button>
    </div>`;
}

function showMenuCategory(cat) {
  const items = MENU_DATA[cat];
  document.querySelectorAll('#menuTabs button').forEach(b =>
    b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
  setTallText(document.getElementById('menuTitle'), MENU_TITLES[cat]);

  const box = document.getElementById('menuItems');
  if (cat === 'bebidas' || cat === 'adiciones') {
    box.innerHTML = `<div class="price-list">${items.map(rowHtml).join('')}</div>`;
  } else {
    const layout = cat === 'burgers' ? 'burgers' : items.length;
    box.innerHTML = `<div class="item-grid item-grid--${layout}">${items.map(cardHtml).join('')}</div>`;
  }
}

function initMenu() {
  document.getElementById('menuTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    showMenuCategory(btn.dataset.cat);
    btn.scrollIntoView({ block: 'nearest', inline: 'center' });
  });

  document.getElementById('menuItems').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-item]');
    if (!btn) return;
    const item = findItem(btn.dataset.item);
    if (item.options) openProduct(item);
    else window.cpCart.addItem(item);
  });

  showMenuCategory('burgers');
}

// 4. Producto: opciones, extras y cantidad en un solo lugar ------------------
let product = null; // { item, qty }

function openProduct(item) {
  product = { item, qty: 1 };
  const extras = MENU_DATA.adiciones.filter(a => a.extra);
  document.getElementById('productForm').innerHTML = `
    <div class="product-photo">${mediaHtml(item, true)}</div>
    <div class="product-body">
      <h2 id="productName">${item.name}</h2>
      <p>${item.description}</p>
      <fieldset>
        <legend>ELIGE</legend>
        ${item.options.map((o, i) => `
          <label class="choice"><input type="radio" name="option" value="${i}"${i === 0 ? ' checked' : ''}>
            <span>${o.label}${o.note ? `<small>${o.note}</small>` : ''}</span><b>${money(o.price)}</b></label>`).join('')}
        <label class="choice" id="trufadasChoice" hidden><input type="checkbox" name="trufadas">
          <span>Cambiar a papas trufadas</span><b>+${money(COMBO_TRUFADAS_PRICE)}</b></label>
      </fieldset>
      <fieldset>
        <legend>EXTRAS</legend>
        ${extras.map(x => `
          <label class="choice"><input type="checkbox" name="extra" value="${x.id}">
            <span>${x.name}</span><b>+${money(x.price)}</b></label>`).join('')}
      </fieldset>
      <div class="product-buy">
        <div class="stepper">
          <button type="button" data-step="-1" aria-label="Quitar una">−</button>
          <span id="productQty" aria-live="polite">1</span>
          <button type="button" data-step="1" aria-label="Agregar una">+</button>
        </div>
        <button type="submit" class="btn btn-red" id="productAdd"></button>
      </div>
    </div>`;
  updateProduct();
  openModal('productModal');
}

// Lee el formulario y devuelve la línea de pedido. El id incluye la
// configuración: dos Azul Maple iguales se suman, dos distintas van aparte.
function readProduct() {
  const form = document.getElementById('productForm');
  const option = product.item.options[Number(form.elements.option.value)];
  const trufadas = option.combo && form.elements.trufadas.checked;
  const extras = [...form.querySelectorAll('[name="extra"]:checked')].map(i => findItem(i.value));
  const detail = [option.combo ? option.label : '', trufadas ? 'PAPAS TRUFADAS' : '', ...extras.map(x => x.name)].filter(Boolean);
  return {
    id: [product.item.id, option.key, trufadas ? 'trufadas' : '', ...extras.map(x => x.id)].filter(Boolean).join('|'),
    title: product.item.name,
    detail: detail.join(' + '),
    name: [product.item.name, ...detail].join(' + ').replace(' + COMBO', ' COMBO'),
    price: option.price + (trufadas ? COMBO_TRUFADAS_PRICE : 0) + extras.reduce((s, x) => s + x.price, 0),
    image: product.item.image
  };
}

function updateProduct() {
  const form = document.getElementById('productForm');
  const option = product.item.options[Number(form.elements.option.value)];
  document.getElementById('trufadasChoice').hidden = !option.combo;
  document.getElementById('productQty').textContent = product.qty;
  document.getElementById('productAdd').textContent = `AGREGAR ${money(readProduct().price * product.qty)}`;
}

function initProductSheet() {
  const form = document.getElementById('productForm');
  form.addEventListener('change', updateProduct);
  form.addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]');
    if (!step) return;
    product.qty = Math.max(1, product.qty + Number(step.dataset.step));
    updateProduct();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    window.cpCart.addItem(readProduct(), product.qty);
    closeModal('productModal');
  });
}

// 5. Botones de pedido -------------------------------------------------------
// Sin nada elegido llevan al menú; con algo elegido abren el pedido. El texto
// ("HACER PEDIDO" / "VER PEDIDO (2)") lo mantiene al día cart.js.
function initOrderButtons() {
  document.querySelectorAll('[data-order-open]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (window.cpCart.items.length) window.cpCart.openCart();
      else scrollToMenu();
    });
  });
  document.getElementById('emptyCartMenu').addEventListener('click', () => window.cpCart.closeCart());
}

// 6. Modales -----------------------------------------------------------------
let modalReturnFocus = null;

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modalReturnFocus = document.activeElement;
  modal.classList.add('open');
  modal.querySelector('.cp-modal-content').scrollTop = 0;
  document.body.style.overflow = 'hidden';
  modal.querySelector('.modal-close-trigger').focus({ preventScroll: true });
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal || !modal.classList.contains('open')) return;
  modal.classList.remove('open');
  document.body.style.overflow = '';
  if (id === 'arcadeModal') destroyArcadeInstance();
  if (modalReturnFocus) modalReturnFocus.focus({ preventScroll: true });
}

function initModals() {
  document.querySelectorAll('.cp-modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('.modal-close-trigger')) closeModal(modal.id);
    });
  });
  document.querySelectorAll('[data-modal-open]').forEach(btn => {
    btn.addEventListener('click', () => openModal(btn.dataset.modalOpen));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = document.querySelector('.cp-modal.open');
    if (open) closeModal(open.id);
    else window.cpCart.closeCart();
  });
  // PQRS: sale por el WhatsApp del local, que es donde lo atienden
  document.getElementById('pqrsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const text = `${f.tipo.value.toUpperCase()} (página web)\nNombre: ${f.nombre.value.trim()}\n${f.mensaje.value.trim()}`;
    window.open(`https://api.whatsapp.com/send?phone=${window.cpCart.phoneBga}&text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    closeModal('pqrsModal');
  });
  document.getElementById('openMap').addEventListener('click', () => {
    openModal('storeMapModal');
    if (window.showStoreOnMap) window.showStoreOnMap('bucaramanga');
  });
}

// 7. CP World ----------------------------------------------------------------
function initWorld() {
  const toggle = document.getElementById('worldToggle');
  const list = document.getElementById('worldList');
  toggle.addEventListener('click', () => {
    list.hidden = !list.hidden;
    toggle.setAttribute('aria-expanded', String(!list.hidden));
    toggle.textContent = list.hidden ? 'EXPLORAR CP' : 'CERRAR';
    if (!list.hidden) list.scrollIntoView({ block: 'nearest' });
  });
  list.querySelector('[data-menu-cat]').addEventListener('click', (e) => showMenuCategory(e.currentTarget.dataset.menuCat));

  document.getElementById('openArcade').addEventListener('click', () => {
    openModal('arcadeModal');
    loadArcadeScripts().then(startArcadeInstance).catch(err => {
      console.error('No se pudo cargar CP Burger Breaker', err);
    });
  });
}

// Minijuego "CP Burger Breaker" (js/game/*.js): los archivos se inyectan la
// primera vez que se abre, y la instancia se crea/destruye con cada apertura
// para no dejar loops de requestAnimationFrame corriendo con el modal cerrado.
let cpArcadeInstance = null;
let cpArcadeScriptsPromise = null;

function loadArcadeScripts() {
  if (cpArcadeScriptsPromise) return cpArcadeScriptsPromise;
  cpArcadeScriptsPromise = (window.CP_GAME_SCRIPTS || []).reduce((chain, src) => {
    return chain.then(() => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    }));
  }, Promise.resolve());
  return cpArcadeScriptsPromise;
}

function startArcadeInstance() {
  // Pudieron cerrar el modal mientras cargaban los archivos
  if (cpArcadeInstance || !document.getElementById('arcadeModal').classList.contains('open')) return;
  const canvas = document.getElementById('arcadeCanvas');
  const shell = document.getElementById('gameShell');
  const canvasWrap = document.querySelector('.game-canvas-wrap');
  if (!window.CPGame || !window.CPGame.BurgerBreaker) return;

  cpArcadeInstance = new window.CPGame.BurgerBreaker({
    canvas, canvasWrap, shell, hudRoot: shell, primaryBtn: document.getElementById('startArcadeBtn')
  });
}

function destroyArcadeInstance() {
  if (cpArcadeInstance) {
    cpArcadeInstance.destroy();
    cpArcadeInstance = null;
  }
}
