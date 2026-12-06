/* =====================================================================
   Trilha do Xadrez — Conjuntos de peças e temas de tabuleiro
   Todas as peças são SVG desenhadas aqui (sem imagens externas).
   ===================================================================== */
(function (global) {
  'use strict';

  /* Formas geométricas (viewBox 0 0 45 45) */
  const BASE = '<rect x="10.5" y="35" width="24" height="5.5" rx="2.4"/>';
  const SHAPES = {
    p: '<circle cx="22.5" cy="13.5" r="5.6"/>' +
      '<path d="M17.6 20.5h9.8l-1.6 3.2c2.9 2.6 4.4 6.6 4.9 11.3H14.3c.5-4.7 2-8.7 4.9-11.3z"/>' + BASE,
    r: '<path d="M12.5 8.5h4.3v3.6h3.5V8.5h4.4v3.6h3.5V8.5h4.3v8.2l-3 2.8H15.5l-3-2.8z"/>' +
      '<path d="M15.8 21h13.4l1.2 14H14.6z"/>' + BASE,
    n: '<path d="M14.2 35c-.3-6.6 2.2-10.2 6.4-13.6-2.8.2-4.9 1.5-6.7 3.3-1.7 1.6-4.3.3-3.9-2 .5-3.2 3.3-7.1 7.3-10.1l.4-4.6 3.3 3c8.7-.6 13.9 6.4 13.9 15.2V35z"/>' +
      '<circle class="d" cx="19.6" cy="15.4" r="1.45"/>' + BASE,
    b: '<circle cx="22.5" cy="7.6" r="2.9"/>' +
      '<path d="M22.5 10.8c-5.8 4.4-8.4 9.6-6.9 14.7.6 2.1 1.8 3.4 1.8 3.4h10.2s1.2-1.3 1.8-3.4c1.5-5.1-1.1-10.3-6.9-14.7z"/>' +
      '<path class="d" d="M21.6 15.2h1.8v3.2h3.1v1.8h-3.1v3.6h-1.8v-3.6h-3.1v-1.8h3.1z"/>' +
      '<path d="M15.4 30h14.2l-1.3 5H16.7z"/>' + BASE,
    q: '<path d="M11.8 30.5 8.6 15.4l4.9 8.4 2.1-13 4.3 11.6 2.6-13.6 2.6 13.6 4.3-11.6 2.1 13 4.9-8.4-3.2 15.1z"/>' +
      '<circle cx="8.6" cy="13.6" r="2.3"/><circle cx="15.6" cy="9" r="2.3"/><circle cx="22.5" cy="7" r="2.3"/>' +
      '<circle cx="29.4" cy="9" r="2.3"/><circle cx="36.4" cy="13.6" r="2.3"/>' +
      '<path d="M11.8 30.5h21.4L32 35H13z"/>' + BASE,
    k: '<path d="M21.2 3.5h2.6v3.2H27v2.6h-3.2v4.1h-2.6V9.3H18V6.7h3.2z"/>' +
      '<path d="M22.5 13.6c-2.6 0-3.9 2-3.6 4.4.2 1.7 1.6 3.2 3.6 5.3 2-2.1 3.4-3.6 3.6-5.3.3-2.4-1-4.4-3.6-4.4z"/>' +
      '<path d="M12.2 30.5c-3.3-4.7-3.6-10.5.6-13 3.7-2.2 7.6-.4 9.7 3.6 2.1-4 6-5.8 9.7-3.6 4.2 2.5 3.9 8.3.6 13z"/>' +
      '<path d="M12.2 30.5h20.6L31.6 35H13.4z"/>' + BASE,
  };

  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟︎' };
  const LETTER = { k: 'R', q: 'D', r: 'T', b: 'B', n: 'C', p: 'P' };
  const NAMES = { k: 'Rei', q: 'Dama', r: 'Torre', b: 'Bispo', n: 'Cavalo', p: 'Peão' };

  const PIECE_SETS = [
    { id: 'geo', name: 'Geométrico', kind: 'svg' },
    { id: 'madeira', name: 'Madeira', kind: 'svg' },
    { id: 'neon', name: 'Neon', kind: 'svg' },
    { id: 'classico', name: 'Clássico', kind: 'glyph' },
    { id: 'pastel', name: 'Pastel', kind: 'svg' },
    { id: 'letras', name: 'Letras', kind: 'letter' },
  ];

  const BOARD_THEMES = [
    { id: 'esmeralda', name: 'Esmeralda', light: '#ebe6d3', dark: '#4d7a5a' },
    { id: 'madeira', name: 'Madeira', light: '#f0d9b5', dark: '#b58863' },
    { id: 'torneio', name: 'Torneio', light: '#eeeed2', dark: '#769656' },
    { id: 'gelo', name: 'Gelo', light: '#dee3e6', dark: '#8ca2ad' },
    { id: 'marmore', name: 'Mármore', light: '#ece9e2', dark: '#a39b8f' },
    { id: 'lavanda', name: 'Lavanda', light: '#ece4f7', dark: '#9479c4' },
    { id: 'coral', name: 'Coral', light: '#fbe7da', dark: '#d9826a' },
    { id: 'oceano', name: 'Oceano', light: '#d4ecf2', dark: '#3f86a3' },
    { id: 'noite', name: 'Noite', light: '#5b6474', dark: '#2a303b' },
    { id: 'areia', name: 'Areia', light: '#f4e8c8', dark: '#c4a26a' },
    { id: 'contraste', name: 'Alto contraste', light: '#ffffff', dark: '#5a5a5a' },
  ];

  function pieceSVG(ch, setId) {
    const color = ch === ch.toUpperCase() ? 'w' : 'b';
    const t = ch.toLowerCase();
    const set = PIECE_SETS.find((s) => s.id === setId) || PIECE_SETS[0];
    if (set.kind === 'glyph') {
      return `<svg viewBox="0 0 45 45" aria-hidden="true"><text x="22.5" y="36.5" text-anchor="middle" class="glyph ${color}">${GLYPH[t]}</text></svg>`;
    }
    if (set.kind === 'letter') {
      return `<svg viewBox="0 0 45 45" aria-hidden="true"><circle cx="22.5" cy="22.5" r="17" class="tok ${color}"/>` +
        `<text x="22.5" y="29.6" text-anchor="middle" class="tokt ${color}">${LETTER[t]}</text></svg>`;
    }
    return `<svg viewBox="0 0 45 45" aria-hidden="true"><g class="pcg ${color}">${SHAPES[t]}</g></svg>`;
  }

  global.Pieces = { SHAPES, GLYPH, LETTER, NAMES, PIECE_SETS, BOARD_THEMES, pieceSVG };
})(window);
