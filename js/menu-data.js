// Cuatro Paredes - Datos del Menú y Contenido (Menú real 2026)

// Precios de combo: carta impresa 2026 y catálogo de Toteat. "Agranda a doble"
// en la carta es el precio del combo con doble carne.
const COMBO_NOTE = "Con papas rústicas y Coca-Cola.";
const COMBO_TRUFADAS_PRICE = 5500; // cambiar las papas del combo por trufadas

const MENU_DATA = {
  burgers: [
    {
      id: "azul-maple",
      name: "AZUL MAPLE",
      price: 29000,
      description: "Pan de papa, carne (130 gr), dip de queso azul, cebolla caramelizada en miel de maple y queso mozzarella.",
      options: [
        { key: "sola", label: "SOLA", price: 29000 },
        { key: "combo", label: "COMBO", note: COMBO_NOTE, price: 39500, combo: true },
        { key: "combo-doble", label: "COMBO DOBLE", note: "Doble carne. " + COMBO_NOTE, price: 45500, combo: true }
      ],
      image: "assets/img/card_azul_maple.webp"
    },
    {
      id: "sencilla",
      name: "SENCILLA",
      price: 24900,
      description: "Pan, queso, salsa, carne (130 gr), cebolla, tomate, lechuga.",
      options: [
        { key: "sola", label: "SOLA", price: 24900 },
        { key: "combo", label: "COMBO", note: COMBO_NOTE, price: 35500, combo: true }
      ],
      image: "assets/img/card_sencilla.webp"
    },
    {
      id: "doble",
      name: "DOBLE",
      price: 34900,
      description: "Pan, queso, salsa, doble carne (260 gr), cebolla, tomate, lechuga.",
      options: [
        { key: "sola", label: "SOLA", price: 34900 },
        { key: "combo", label: "COMBO", note: COMBO_NOTE, price: 44000, combo: true }
      ],
      image: "assets/img/card_doble.webp"
    },
    {
      id: "hot-sweet",
      name: "HOT SWEET",
      price: 27000,
      description: "Pan, salsa, carne (125 gr), cebolla, tomate, lechuga, mermelada de jalapeños y tocineta.",
      options: [
        { key: "sola", label: "SOLA", price: 27000 },
        { key: "combo", label: "COMBO", note: COMBO_NOTE, price: 37500, combo: true },
        { key: "combo-doble", label: "COMBO DOBLE", note: "Doble carne. " + COMBO_NOTE, price: 43900, combo: true }
      ],
      image: "assets/img/card_hot_sweet.webp"
    },
    {
      id: "trufada",
      name: "TRUFADA",
      price: 29000,
      description: "Pan, queso, carne, chutney de tomates, crumble de chorizo artesanal, cebolla morada picada y salsa trufada.",
      options: [
        { key: "sola", label: "SOLA", price: 29000 },
        { key: "combo", label: "COMBO", note: COMBO_NOTE, price: 39500, combo: true },
        { key: "combo-doble", label: "COMBO DOBLE", note: "Doble carne. " + COMBO_NOTE, price: 45500, combo: true }
      ],
      image: "assets/img/card_trufada.webp"
    }
  ],
  papas: [
    {
      id: "papas-trufadas",
      name: "PAPAS TRUFADAS",
      price: 24900,
      description: "Papa rústica (300 gr), tocineta crocante, cebollín picado, queso parmesano, salsa trufada y mermelada de tomate.",
      image: "assets/img/card_papas_trufadas.webp"
    },
    {
      id: "papas-cp",
      name: "PAPAS CP",
      price: 22000,
      description: "Papa rústica, tocineta crispy, salsa de pepinillos, doritos triturados y cebolla picada.",
      image: "assets/img/card_papas_cp.webp"
    },
    {
      id: "papas-rusticas",
      name: "PAPAS RÚSTICAS",
      price: 6500,
      description: "Nuestra papa de la casa, cortada rústica y frita al punto.",
      image: "assets/img/card_papas_rusticas.webp"
    }
  ],
  adiciones: [
    {
      id: "add-carne",
      extra: true,
      name: "CARNE (130 GR)",
      price: 10000,
      description: "Una porción extra de carne para cualquier burger.",
      image: "assets/img/icon-carne.png"
    },
    {
      id: "add-pollo",
      extra: true,
      name: "POLLO",
      price: 9000,
      description: "Pollo Jhonny Wings.",
      image: "assets/img/icon-alitas.png"
    },
    {
      id: "add-enchulado",
      extra: true,
      name: "ENCHULADO",
      price: 5000,
      description: "Extra de nuestra salsa insignia.",
      image: "assets/img/icon-salsa.png"
    },
    {
      id: "add-tocineta",
      extra: true,
      name: "TOCINETA",
      price: 4500,
      description: "Tocineta crocante extra.",
      image: "assets/img/icon-tocineta.png"
    },
    {
      id: "add-queso",
      extra: true,
      name: "QUESO",
      price: 4500,
      description: "Queso extra derretido.",
      image: "assets/img/icon-queso.png"
    },
    {
      id: "add-pepinillos",
      extra: true,
      name: "PEPINILLOS",
      price: 2000,
      description: "Porción extra de pepinillos.",
      image: "assets/img/icon-pepinillos.png"
    },
    {
      id: "galleta",
      name: "GALLETA CHIPS DE CHOCOLATE",
      price: 6000,
      description: "Galleta artesanal de chips de chocolate, recién horneada.",
      image: "assets/img/galleta_chocolate.jpg"
    }
  ],
  bebidas: [
    {
      id: "agua",
      name: "AGUA",
      price: 7000,
      description: "Botella de agua.",
      image: "assets/img/icon-agua.png"
    },
    {
      id: "coca-cola-250",
      name: "COCA-COLA (250 ML)",
      price: 5000,
      description: "Presentación personal en vidrio.",
      image: "assets/img/icon-cocacola250.png"
    },
    {
      id: "coca-cola-400",
      name: "COCA-COLA (400 ML)",
      price: 7000,
      description: "Presentación grande.",
      image: "assets/img/icon-cocacola400.png"
    },
    {
      id: "coca-cola-zero",
      name: "COCA-COLA ZERO (400 ML)",
      price: 7000,
      description: "Sin azúcar.",
      image: "assets/img/icon-cocacola400zero.png"
    },
    {
      id: "soda",
      name: "SODA",
      price: 7000,
      description: "Soda de la casa.",
      image: "assets/img/icon-soda.png"
    },
    {
      id: "soda-roja",
      name: "SODA ROJA",
      price: 7000,
      description: "Bebida refrescante sabor a cereza.",
      image: "assets/img/icon-sodaroja.png"
    },
    {
      id: "soda-azul",
      name: "SODA AZUL",
      price: 7000,
      description: "Bebida refrescante sabor cítrico con un toque de albahaca.",
      image: "assets/img/icon-sodaazul.png"
    }
  ],
  combos: [
    {
      id: "combo-para-dos",
      name: "COMBO PARA DOS",
      price: 67000,
      description: "2 burgers sencillas + 2 bebidas + papas CP.",
      image: "assets/img/burger_sencilla_combo.jpg"
    },
    {
      id: "combo-para-varios",
      name: "COMBO PARA VARIOS",
      price: 125000,
      description: "4 burgers sencillas + 4 sodas + 2 papas CP.",
      image: "assets/img/mesa_combo_varios.jpg"
    }
  ]
};
