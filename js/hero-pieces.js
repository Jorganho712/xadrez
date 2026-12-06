/* =====================================================================
   Trilha do Xadrez — Peças "de vitrine" (SVG torneado)
   Gera peças grandes e realistas (peão, torre, dama, rei) a partir de um
   perfil de torno espelhado, com gradiente cilíndrico, faixas douradas e
   luz de contorno. Usado no destaque da tela Aprender.
   ===================================================================== */
(function (global) {
  'use strict';

  const W = 240, CX = 120;
  // Base comum (lado direito, de baixo para cima): pé arredondado, dois anéis e o "pescoço".
  const BASE = [
    ['L', 196, 404], ['C', 207, 404, 209, 391, 198, 388], ['L', 188, 386],
    ['C', 195, 382, 195, 371, 185, 368], ['L', 172, 366], ['C', 176, 358, 168, 350, 156, 347],
  ];

  const PROFILES = {
    p: {
      name: 'Peão',
      seg: [
        ['C', 140, 338, 132, 312, 132, 288], ['C', 132, 270, 134, 259, 139, 252],
        ['L', 158, 250], ['C', 167, 250, 167, 237, 158, 236], ['L', 139, 234],
        ['C', 158, 228, 166, 214, 166, 196], ['C', 166, 170, 146, 152, 120, 152],
      ],
      bands: [[236, 250], [386, 389]],
    },
    r: {
      name: 'Torre',
      seg: [
        ['C', 144, 338, 140, 322, 140, 304], ['L', 144, 218], ['C', 144, 212, 150, 210, 158, 210],
        ['C', 167, 210, 167, 196, 158, 195], ['L', 152, 195], ['C', 159, 188, 164, 180, 164, 168],
        ['L', 164, 100], ['L', 144, 100], ['L', 144, 116], ['L', 132, 116], ['L', 132, 100], ['L', 120, 100],
      ],
      bands: [[195, 210], [160, 166], [386, 389]],
    },
    q: {
      name: 'Dama',
      seg: [
        ['C', 138, 332, 130, 292, 131, 246], ['C', 132, 222, 135, 208, 140, 200],
        ['L', 161, 198], ['C', 169, 198, 169, 184, 161, 183], ['L', 142, 182],
        ['C', 158, 168, 168, 150, 168, 132], ['L', 174, 100], ['L', 158, 118], ['L', 146, 94],
        ['L', 134, 116], ['L', 120, 92],
      ],
      bands: [[183, 198], [128, 136], [386, 389]],
      balls: [[174, 96, 5.5], [146, 90, 5.5], [94, 90, 5.5], [66, 96, 5.5], [120, 80, 10]],
    },
    k: {
      name: 'Rei',
      seg: [
        ['C', 138, 332, 130, 290, 131, 240], ['C', 132, 214, 135, 200, 140, 192],
        ['L', 162, 190], ['C', 170, 190, 170, 176, 162, 175], ['L', 142, 174],
        ['C', 160, 160, 168, 142, 166, 126], ['C', 166, 116, 160, 110, 150, 110], ['L', 142, 110],
        ['C', 140, 100, 134, 94, 128, 92], ['L', 128, 82], ['L', 146, 82], ['L', 146, 68],
        ['L', 128, 68], ['L', 128, 48], ['L', 120, 48],
      ],
      bands: [[175, 190], [107, 113], [46, 93], [386, 389]],
    },
  };

  const MATERIALS = {
    ivory: [[0, '#4f4a3b'], [0.16, '#a99f86'], [0.34, '#fbf6ea'], [0.48, '#ece4cf'], [0.74, '#a1977f'], [1, '#3e3a2e']],
    ebony: [[0, '#030504'], [0.2, '#25271f'], [0.33, '#6a6a5c'], [0.42, '#30322a'], [0.78, '#0f110d'], [1, '#030403']],
  };
  const GOLD = [[0, '#5a4418'], [0.3, '#c9a24f'], [0.42, '#f4dc9a'], [0.62, '#b8913f'], [1, '#4a3712']];

  const pathCache = {};
  function outline(kind) {
    if (pathCache[kind]) return pathCache[kind];
    const seg = BASE.concat(PROFILES[kind].seg);
    const m = (x) => +(W - x).toFixed(1);
    const pts = [[CX, 404]];
    let d = `M${CX} 404`;
    for (const s of seg) {
      d += s[0] === 'L' ? `L${s[1]} ${s[2]}` : `C${s[1]} ${s[2]} ${s[3]} ${s[4]} ${s[5]} ${s[6]}`;
      pts.push(s[0] === 'L' ? [s[1], s[2]] : [s[5], s[6]]);
    }
    // Lado esquerdo: espelha e percorre os segmentos ao contrário.
    for (let i = seg.length - 1; i >= 0; i--) {
      const s = seg[i], prev = pts[i];
      d += s[0] === 'L' ? `L${m(prev[0])} ${prev[1]}` : `C${m(s[3])} ${s[4]} ${m(s[1])} ${s[2]} ${m(prev[0])} ${prev[1]}`;
    }
    return (pathCache[kind] = d + 'Z');
  }

  const stops = (arr) => arr.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  let uid = 0;

  /**
   * SVG de uma peça de vitrine.
   * @param {'p'|'r'|'q'|'k'} kind
   * @param {{material?:'ivory'|'ebony', shadow?:boolean, cls?:string}} opts
   */
  function svg(kind, opts = {}) {
    const P = PROFILES[kind] || PROFILES.p;
    const mat = MATERIALS[opts.material] || MATERIALS.ivory;
    const id = 'hp' + (++uid);
    const d = outline(kind in PROFILES ? kind : 'p');
    const clip = `clip-path="url(#${id}c)"`;
    const bands = (P.bands || []).map(([a, b]) => `<rect x="0" y="${a}" width="${W}" height="${b - a}" fill="url(#${id}g)"/>`).join('');
    const balls = (P.balls || []).map(([x, y, r]) =>
      `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}b)" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>`).join('');
    return `<svg class="hero-svg ${opts.cls || ''}" viewBox="0 0 ${W} 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${P.name}">
      <defs>
        <linearGradient id="${id}m" gradientUnits="userSpaceOnUse" x1="44" y1="0" x2="196" y2="0">${stops(mat)}</linearGradient>
        <linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="44" y1="0" x2="196" y2="0">${stops(GOLD)}</linearGradient>
        <radialGradient id="${id}b" cx=".35" cy=".3" r=".8">${stops([[0, '#fff3c8'], [0.4, '#d9b35c'], [1, '#5a4418']])}</radialGradient>
        <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="0"><stop offset=".72" stop-color="#8fe0a8" stop-opacity="0"/><stop offset="1" stop-color="#8fe0a8" stop-opacity=".42"/></linearGradient>
        <linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
        <clipPath id="${id}c"><path d="${d}"/></clipPath>
        ${opts.shadow ? `<filter id="${id}s" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="7"/></filter>` : ''}
      </defs>
      ${opts.shadow ? `<ellipse cx="120" cy="406" rx="96" ry="9" fill="#000" opacity=".55" filter="url(#${id}s)"/>` : ''}
      <g ${clip}>
        <rect width="${W}" height="420" fill="url(#${id}m)"/>
        ${bands}
        <rect width="${W}" height="420" fill="url(#${id}r)"/>
        <rect width="${W}" height="420" fill="url(#${id}v)"/>
        <rect x="88" y="0" width="7" height="420" fill="#fff" opacity="${opts.material === 'ebony' ? '.10' : '.22'}"/>
      </g>
      <path d="${d}" fill="none" stroke="rgba(0,0,0,.38)" stroke-width="1.2" stroke-linejoin="round"/>
      ${balls}
    </svg>`;
  }

  global.HeroPieces = { svg, PROFILES, names: Object.fromEntries(Object.entries(PROFILES).map(([k, v]) => [k, v.name])) };
})(window);
