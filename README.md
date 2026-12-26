# 🔥 CUATRO PAREDES | Smiley Face Burgers & Stuff

Sitio web oficial de **Cuatro Paredes** (Bucaramanga y Floridablanca, Colombia), construido a partir del menú real, los precios reales y el material de identidad de marca del restaurante (`Material restaurante/`).

---

## 🍔 Características del Proyecto

- **Dirección visual** (rediseño dic 2026, propuesta de Danny + carta impresa): planos de rojo `#FF1011`, azul `#A8CED4` y crema `#FEF9EF`, líneas rojas de 1px, esquinas rectas y Supply para todo. Los títulos van en Supply Bold estirada en vertical (`.tall` en `css/main.css`), como en los afiches, y aparecen letra por letra.
- **Inicio**: titular, foto de la *Azul Maple* y VER MENÚ en el primer pantallazo.
- **Menú**: categorías (*Burgers*, *Combos*, *Papas*, *Bebidas*, *Adiciones*). Cada burger abre una ficha con sola / combo / combo doble, extras y cantidad. Datos y precios en `js/menu-data.js`.
- **CP World**: EXPLORAR CP despliega experimentos, juego, eventos, colaboraciones y merch. Lo que no está confirmado dice PRONTO.
- **CP Club** (`/club/`): saldo por celular, con la tarjeta de 10 stickers (10 = burger gratis, calculada del costo real del premio). La pantalla del cliente usa `club/css/cuarto.css` encima de `club.css`; la caja (`/club/caja/`) solo usa `club.css`.
- **Movimiento** (`css/motion.css`, `js/intro.js`, `js/motion.js`, `js/muro.js`): caja de entrada de cuatro paredes (una vez por visita, se salta tocando), titular que se aplasta, fotos a dos tintas, papel que envuelve el pedido, sello, reflectores y muro de ladrillos hacia el Club. Sigue la preferencia del sistema y se cambia con el botón *Activar/Quitar movimiento* del pie. Para quitar solo la entrada, borra `#intro` y su script en `index.html`.
- **PQRS**: arma el mensaje y abre el WhatsApp del local.
- **Las Casas**: direcciones, horario (tomados del Instagram, dic 2026; el aviso ABIERTO/CERRADO se calcula en `js/motion.js`) y mapa (Leaflet + OpenStreetMap, autohospedado).
- **Pedido**: HACER PEDIDO lleva al menú si no hay nada elegido, y abre el pedido si ya hay algo. En celular vive en una barra fija abajo.
- **Carrito de Compras & Chat**: Drawer lateral con cálculo automático de subtotales y costo de envío. El pedido se envía por el chat de LiveConnect (ver abajo) y, si el chat no responde, se ofrece enviarlo por WhatsApp con el mismo texto.
- **Chat (LiveConnect)**: Botón flotante pixel-art con la marca y módulo `js/chat/` que lleva consultas y pedidos a la bandeja de LiveConnect. Los visitantes son anónimos; el cliente se reconoce por su **teléfono** (se normaliza a `57XXXXXXXXXX`) y el navegador recuerda sus datos para el siguiente pedido.

---

## 🛠️ Tecnologías

- **HTML5 Semántico**: Estructura accesible y optimizada para SEO.
- **CSS3 Puro (Vanilla)**: Variables CSS, Flexbox, CSS Grid y animaciones sin dependencias.
- **JavaScript (ES6+)**: Lógica modular para el carrito, ficha de producto, categorías, mapa y minijuego arcade.
- **Supply** (Pangram Pangram, licencia del cliente): única tipografía, servida desde `assets/fonts`. Sin Google Fonts.
- **Leaflet + OpenStreetMap**: Mapa interactivo autohospedado en el modal "Cómo llegar" (carga solo bajo demanda, sin costo de API).
- **Cloudflare Workers (assets estáticos)**: `wrangler.jsonc`, `.assetsignore` y `_headers` listos para desplegar con cabeceras de seguridad y caché que revalida.

---

## 🚀 Despliegue en Cloudflare

Producción: **https://cuatroparedes.wienerhound.com**

1. Conecta este repositorio en Cloudflare (Workers Builds) con el comando de despliegue `npx wrangler deploy`. Sin comando de build.
2. La configuración vive en el repo, no hace falta tocar nada más:
   - `wrangler.jsonc`: nombre del Worker (`cp`) y carpeta de assets (`.`).
   - `.assetsignore`: **qué NO se publica**. El repositorio contiene material interno (`Material restaurante/`, `Portafolio/`, fuentes originales…) que no debe salir en el sitio; solo se publican `index.html`, `css/`, `js/` y `assets/`. Si agregas carpetas nuevas con material interno, añádelas ahí.
   - `_headers`: cabeceras de seguridad y de caché.
3. Cloudflare limita cada archivo publicado a 25 MiB.

### Chat de LiveConnect en un dominio nuevo

El widget solo carga en los dominios autorizados del canal. Al cambiar de dominio, agrégalo en LiveConnect → Canales → *Chat Cuatro Paredes* → **Seguridad → Dominios de confianza**. Sin eso el chat muestra "Dominio no autorizado" y el carrito ofrece WhatsApp como alternativa.

### Netlify (ya no es el despliegue principal)

`netlify.toml` se conserva por compatibilidad, pero Netlify publica **toda** la carpeta (`publish = "."`), incluido el material interno. No se recomienda desplegar este repositorio allí sin primero separar el sitio en su propia carpeta.

---

## 💻 Ejecución Local

Para probar localmente:

```bash
# Con Python
python -m http.server 3000

# O con Node.js
npx serve .
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.
