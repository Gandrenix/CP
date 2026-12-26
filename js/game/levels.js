// CP Burger Breaker - Datos: comandas, paredes y dealers. Para agregar un
// nivel o cambiar una receta solo se toca este archivo.
//
// Paredes: cada fila es un string y todas las filas miden lo mismo.
//   .  vacío        r b c  ladrillo rojo, azul, crema
//   k  ladrillo negro (dos golpes)      i  trae un ingrediente de la comanda
window.CPGame = window.CPGame || {};

(function () {
  // Las burgers de la carta, sin los panes (el de abajo ya está en la bandeja
  // y el de arriba cae solo cuando se completa).
  const RECIPES = [
    { name: 'AZUL MAPLE', layers: ['carne', 'salsa', 'queso', 'cebolla'] },
    { name: 'TRUFADA', layers: ['salsa', 'carne', 'tomate', 'cebolla'] },
    { name: 'HOT SWEET', layers: ['salsa', 'carne', 'cebolla', 'tomate', 'lechuga'] },
    { name: 'SENCILLA', layers: ['salsa', 'carne', 'queso', 'cebolla', 'tomate', 'lechuga'] },
    { name: 'DOBLE', layers: ['salsa', 'carne', 'queso', 'carne', 'tomate', 'lechuga'] }
  ];

  // Ayudas que caen: nombre corto porque se lee cayendo
  const POWERS = {
    DOBLE: { text: 'DOBLE', shout: '¡DOBLE SMILEY!', weight: 24 },
    PAPAS: { text: 'PAPAS', shout: '¡LLUVIA DE PAPAS!', weight: 22, seconds: 6 },
    HOT: { text: 'HOT', shout: '¡HOT SWEET!', weight: 18, seconds: 6 },
    COMBO: { text: 'COMBO', shout: '¡BANDEJA COMBO!', weight: 20, seconds: 12 },
    CALMA: { text: 'CALMA', shout: 'CON CALMA…', weight: 10, seconds: 7 },
    VIDA: { text: '+1', shout: '¡UNA VIDA MÁS!', weight: 6 }
  };

  const LEVELS = [
    { name: 'PARED 1', song: 'cumbia', speed: 460, rows: [
      'bbrrrrbb',
      'rbrbrbrb',
      'bibrrbib',
      'rrbiibrr',
      'brbrrbrb'
    ] },
    { name: 'PARED 2', song: 'funk', sub: 'Sonríe.', speed: 470, rows: [
      '..rrrrrrr..',
      '.rrrrrrrrr.',
      'rrkkrrrkkrr',
      'rirrrirrrir',
      'rrkrrrrrkrr',
      '.rrkkkkkrr.',
      '..rirrrir..'
    ] },
    { name: 'BURGER DEALER', song: 'dealer', sub: 'Vende burgers por debajo de la mesa.', speed: 470,
      boss: { hp: 14, move: 70, every: 2.1, shots: 1 },
      rows: ['', '', '', '', '', '', 'b.b.bib.b.b'] },
    { name: 'PARED 3', song: 'surf', sub: 'Se mueve.', speed: 485, slide: 26, rows: [
      'bbbb...rrrr',
      'bi.....r..r',
      'b...k..rirr',
      'b..k...r...',
      'bi.k...r...',
      'bbbb...r...'
    ] },
    { name: 'PARED 4', song: 'fondo', sub: 'La del fondo.', speed: 495, rows: [
      '...ccccc...',
      '..ccicicc..',
      '.ccccccccc.',
      'bbibbbbbibb',
      'rrrrrirrrrr',
      'kkkkk.kkkkk',
      'ccicccccicc',
      '.ccccccccc.'
    ] },
    { name: 'EL JEFE', song: 'jefe', sub: 'El dueño del negocio redondo.', speed: 500,
      boss: { hp: 24, move: 105, every: 1.9, shots: 3, chief: true },
      rows: ['', '', '', '', '', '', 'k.i.k.k.i.k', '.b.b.i.b.b.'] }
  ];

  window.CPGame.RECIPES = RECIPES;
  window.CPGame.POWERS = POWERS;
  window.CPGame.LEVELS = LEVELS;
})();
