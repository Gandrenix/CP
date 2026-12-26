// Cuatro Paredes - Lógica del Carrito y Generador de Pedidos

class CuatroParedesCart {
  constructor() {
    this.items = [];
    this.city = 'BUCARAMANGA';
    this.mode = 'DOMICILIO';   // DOMICILIO or RECOGER
    this.phoneBga = '573178705555';
    this.deliveryFee = 5000;
    
    this.loadFromStorage();
    this.initElements();
    this.bindEvents();
    this.render();
  }

  initElements() {
    this.cartDrawer = document.getElementById('cartDrawer');
    this.cartBackdrop = document.getElementById('cartBackdrop');
    this.cartCloseBtn = document.getElementById('cartCloseBtn');
    this.cartItemsList = document.getElementById('cartItemsList');
    this.cartFormBlock = document.getElementById('cartFormBlock');
    this.cartSubtotalElem = document.getElementById('cartSubtotal');
    this.cartDeliveryFeeElem = document.getElementById('cartDeliveryFee');
    this.cartTotalElem = document.getElementById('cartTotal');
    this.chatOrderBtn = document.getElementById('chatOrderBtn');
    this.emptyCartState = document.getElementById('emptyCartState');
    this.cartSummaryBlock = document.getElementById('cartSummaryBlock');
  }

  bindEvents() {
    if (this.cartCloseBtn) {
      this.cartCloseBtn.addEventListener('click', () => this.closeCart());
    }
    if (this.cartBackdrop) {
      this.cartBackdrop.addEventListener('click', () => this.closeCart());
    }

    if (this.chatOrderBtn) {
      this.chatOrderBtn.addEventListener('click', () => this.checkoutChat());
    }

    document.querySelectorAll('[data-order-mode]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const mode = e.currentTarget.getAttribute('data-order-mode');
        this.setMode(mode);
      });
    });
  }

  setMode(mode) {
    this.mode = mode.toUpperCase();
    this.saveToStorage();
    this.render();
  }

  addItem(item, quantity = 1, notes = '') {
    const existingIndex = this.items.findIndex(i => i.id === item.id);
    if (existingIndex > -1) {
      this.items[existingIndex].quantity += quantity;
    } else {
      this.items.push({
        id: item.id,
        name: item.name,       // completo: es lo que viaja en el mensaje del pedido
        title: item.title,     // solo para mostrar en el panel
        detail: item.detail,
        price: item.price,
        image: item.image,
        quantity: quantity,
        notes: notes
      });
    }

    this.saveToStorage();
    this.render();
    this.showToast(`En tu pedido: ${item.name}`);
    document.dispatchEvent(new CustomEvent('cp:agregado', { detail: item }));
  }

  removeItem(id) {
    this.items = this.items.filter(i => i.id !== id);
    this.saveToStorage();
    this.render();
  }

  updateQuantity(id, delta) {
    const item = this.items.find(i => i.id === id);
    if (!item) return;

    item.quantity += delta;
    if (item.quantity <= 0) {
      this.removeItem(id);
    } else {
      this.saveToStorage();
      this.render();
    }
  }

  getSubtotal() {
    return this.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  getTotal() {
    const sub = this.getSubtotal();
    if (sub === 0) return 0;
    const delivery = (this.mode === 'DOMICILIO') ? this.deliveryFee : 0;
    return sub + delivery;
  }

  formatMoney(amount) {
    return '$' + amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  // Cliente que vuelve: se pre-llenan sus datos de la vez anterior (los guarda
  // el módulo de chat en su navegador) sin pisar lo que ya escribió.
  prefillCustomer() {
    if (!window.CPChat || !window.CPChat.customer) return;
    const saved = window.CPChat.customer.load();
    [['checkoutCustomerName', saved.name],
     ['checkoutCustomerPhone', saved.phone],
     ['checkoutCustomerAddress', saved.address]].forEach(([id, value]) => {
      const input = document.getElementById(id);
      if (input && value && !input.value) input.value = value;
    });
  }

  openCart() {
    this.prefillCustomer();
    this.setOrderStatus('');
    if (this.cartDrawer) this.cartDrawer.classList.add('open');
    if (this.cartBackdrop) this.cartBackdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (this.cartCloseBtn) this.cartCloseBtn.focus({ preventScroll: true });
  }

  closeCart() {
    if (this.cartDrawer) this.cartDrawer.classList.remove('open');
    if (this.cartBackdrop) this.cartBackdrop.classList.remove('open');
    document.body.style.overflow = '';
  }

  render() {
    const totalCount = this.items.reduce((sum, item) => sum + item.quantity, 0);

    document.querySelectorAll('[data-order-label]').forEach(label => {
      const short = label.hasAttribute('data-short');
      if (totalCount) label.textContent = `VER PEDIDO (${totalCount})`;
      else label.textContent = short ? 'PEDIR' : 'HACER PEDIDO';
    });

    if (!this.cartItemsList) return;

    if (this.items.length === 0) {
      if (this.emptyCartState) this.emptyCartState.style.display = 'block';
      if (this.cartSummaryBlock) this.cartSummaryBlock.style.display = 'none';
      if (this.cartFormBlock) this.cartFormBlock.hidden = true;
      this.cartItemsList.innerHTML = '';
      return;
    }

    if (this.emptyCartState) this.emptyCartState.style.display = 'none';
    if (this.cartSummaryBlock) this.cartSummaryBlock.style.display = 'block';
    if (this.cartFormBlock) this.cartFormBlock.hidden = false;

    const isDelivery = this.mode === 'DOMICILIO';
    document.querySelectorAll('[data-order-mode]').forEach(b => {
      const active = b.getAttribute('data-order-mode') === this.mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    document.getElementById('addressField').hidden = !isDelivery;
    document.getElementById('cartDeliveryLine').hidden = !isDelivery;

    this.cartItemsList.innerHTML = this.items.map(item => `
      <div class="cart-item-row" data-id="${item.id}">
        <img src="${item.image}" alt="" class="cart-item-thumb${/\/icon-/.test(item.image) ? ' cart-item-thumb--icon' : ''}">
        <div class="cart-item-info">
          <div class="cart-item-title">${item.title || item.name}</div>
          ${item.detail ? `<div class="cart-item-detail">${item.detail}</div>` : ''}
          <div class="cart-item-controls">
            <button class="qty-btn" onclick="cpCart.updateQuantity('${item.id}', -1)" aria-label="Quitar una">−</button>
            <span class="qty-val">${item.quantity}</span>
            <button class="qty-btn" onclick="cpCart.updateQuantity('${item.id}', 1)" aria-label="Agregar una">+</button>
          </div>
        </div>
        <div class="cart-item-right">
          <span class="cart-item-subtotal">${this.formatMoney(item.price * item.quantity)}</span>
          <button class="cart-item-del" onclick="cpCart.removeItem('${item.id}')" aria-label="Eliminar ${item.name}">Quitar</button>
        </div>
      </div>
    `).join('');

    const subtotal = this.getSubtotal();
    const fee = (this.mode === 'DOMICILIO') ? this.deliveryFee : 0;
    const total = this.getTotal();

    if (this.cartSubtotalElem) this.cartSubtotalElem.textContent = this.formatMoney(subtotal);
    if (this.cartDeliveryFeeElem) {
      this.cartDeliveryFeeElem.textContent = this.formatMoney(fee);
    }
    if (this.cartTotalElem) this.cartTotalElem.textContent = this.formatMoney(total);
  }

  // Datos del pedido en el formato que entiende CPChat (js/chat). El carrito
  // solo describe el pedido; cómo viaja al local es asunto del módulo de chat.
  getOrderSnapshot() {
    const field = (id) => document.getElementById(id)?.value.trim() || '';
    return {
      city: this.city,
      mode: this.mode,
      name: field('checkoutCustomerName'),
      phone: field('checkoutCustomerPhone'),
      address: field('checkoutCustomerAddress'),
      notes: field('checkoutCustomerNotes'),
      items: this.items.map(i => ({ name: i.name, quantity: i.quantity })),
      subtotal: this.getSubtotal(),
      deliveryFee: this.mode === 'DOMICILIO' ? this.deliveryFee : 0,
      total: this.getTotal()
    };
  }

  async checkoutChat() {
    // Sin el módulo de chat (script bloqueado), se conserva el flujo viejo.
    if (!window.CPChat || !window.CPChat.sendOrder) {
      this.checkoutWhatsApp();
      return;
    }
    const btn = this.chatOrderBtn;
    if (btn.disabled) return;
    const label = btn.querySelector('.btn-chat-order-label');
    const idleText = label.textContent;
    this.setOrderStatus('');
    btn.disabled = true;
    btn.classList.add('is-sending');
    label.textContent = 'ENVIANDO';

    // showCard:false -> el aviso de falla se muestra aquí en el carrito (el
    // aviso flotante del chat queda tapado por el carrito abierto).
    const result = await window.CPChat.sendOrder(this.getOrderSnapshot(), { showCard: false });

    btn.disabled = false;
    btn.classList.remove('is-sending');
    label.textContent = idleText;

    if (!result.ok) {
      this.setOrderStatus(result.error, result.fallbackUrl);
      return;
    }

    // El pedido ya salió: se vacía el carrito (si no, el próximo pedido
    // reenviaría estas mismas burgers) y se limpian las notas, que son de este
    // pedido. Nombre, teléfono y dirección se conservan para el siguiente.
    this.items = [];
    this.saveToStorage();
    this.render();
    const notes = document.getElementById('checkoutCustomerNotes');
    if (notes) notes.value = '';

    this.closeCart();
    this.showToast('¡Pedido enviado! Te respondemos por el chat.');
    document.dispatchEvent(new CustomEvent('cp:enviado'));
  }

  // Mensaje fijo bajo el botón de enviar. Con fallbackUrl, ofrece enviar el
  // mismo pedido por WhatsApp. Texto vacío = limpiar.
  setOrderStatus(text, fallbackUrl) {
    const status = document.getElementById('chatOrderStatus');
    const fallback = document.getElementById('chatFallbackBtn');
    if (!status || !fallback) return;
    status.textContent = text || '';
    status.hidden = !text;
    fallback.hidden = !fallbackUrl;
    if (fallbackUrl) fallback.href = fallbackUrl;
  }

  checkoutWhatsApp() {
    if (this.items.length === 0) {
      alert('Tu carrito está vacío. Agrega una deliciosa burger primero.');
      return;
    }

    const customerName = document.getElementById('checkoutCustomerName')?.value.trim() || 'Cliente';
    const customerPhone = document.getElementById('checkoutCustomerPhone')?.value.trim() || '';
    const customerAddress = document.getElementById('checkoutCustomerAddress')?.value.trim() || '';
    const customerNotes = document.getElementById('checkoutCustomerNotes')?.value.trim() || 'Sin notas';

    let orderText = `🔥 *PEDIDO CUATRO PAREDES* 🔥\n`;
    orderText += `--------------------------------\n`;
    orderText += `📍 *Ciudad:* ${this.city}\n`;
    orderText += `🛵 *Modalidad:* ${this.mode}\n`;
    orderText += `👤 *Cliente:* ${customerName}\n`;
    if (customerPhone) orderText += `📞 *Tel:* ${customerPhone}\n`;
    if (this.mode === 'DOMICILIO') {
      orderText += `🏠 *Dirección:* ${customerAddress || 'Por confirmar'}\n`;
    }
    orderText += `--------------------------------\n`;
    orderText += `*ITEMS:* \n`;

    this.items.forEach(item => {
      orderText += `• ${item.quantity}x ${item.name} (${this.formatMoney(item.price * item.quantity)})\n`;
    });

    orderText += `--------------------------------\n`;
    orderText += `*Subtotal:* ${this.formatMoney(this.getSubtotal())}\n`;
    if (this.mode === 'DOMICILIO') {
      orderText += `*Envío:* ${this.formatMoney(this.deliveryFee)}\n`;
    }
    orderText += `*TOTAL A PAGAR:* ${this.formatMoney(this.getTotal())}\n`;
    orderText += `--------------------------------\n`;
    orderText += `💬 *Notas:* ${customerNotes}\n\n`;
    orderText += `_Hecho para el antojo. ¡Parchado en Cuatro Paredes!_`;

    const url = `https://api.whatsapp.com/send?phone=${this.phoneBga}&text=${encodeURIComponent(orderText)}`;
    
    window.open(url, '_blank');
  }

  saveToStorage() {
    try {
      localStorage.setItem('cp_cart_items', JSON.stringify(this.items));
      localStorage.setItem('cp_cart_city', this.city);
      localStorage.setItem('cp_cart_mode', this.mode);
    } catch (e) {}
  }

  loadFromStorage() {
    try {
      const savedItems = localStorage.getItem('cp_cart_items');
      const savedCity = localStorage.getItem('cp_cart_city');
      const savedMode = localStorage.getItem('cp_cart_mode');
      if (savedItems) this.items = JSON.parse(savedItems);
      if (savedCity) this.city = savedCity;
      if (savedMode) this.mode = savedMode;
    } catch (e) {}
  }

  showToast(message) {
    let toast = document.getElementById('cpToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'cpToast';
      toast.className = 'cp-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  }
}

let cpCart;
document.addEventListener('DOMContentLoaded', () => {
  cpCart = new CuatroParedesCart();
  // `let` a nivel de script no crea una propiedad en window, y app.js lo
  // consulta como window.cpCart.
  window.cpCart = cpCart;
});
