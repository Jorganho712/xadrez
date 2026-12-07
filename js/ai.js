/* =====================================================================
   Trilha do Xadrez — Motor de jogo simples (adversário e sugestões)
   Negamax com poda alfa-beta, quiescência e tabelas peça-casa.
   É um motor didático: bom para treinar finais e jogar casualmente.
   ===================================================================== */
(function (global) {
  'use strict';
  const Chess = global.Chess || (typeof require !== 'undefined' ? require('./chess.js') : null);

  const MATE = 100000;
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

  /* Modo Crazy: com regras personalizadas o valor da peça vem dos seus "jeitos de andar", não da letra. */
  function powerVal(a) {
    let v = 0;
    if (a.diag && a.orth) v += 900; else if (a.diag) v += 330; else if (a.orth) v += 500;
    if (a.n) v += 320;
    if (a.k && !(a.diag && a.orth)) v += a.diag || a.orth ? 120 : 280;
    if (a.p) v += v ? 60 : 100;
    return v || 40;
  }
  let RULES = null; // tabela de regras da busca em andamento (null = xadrez comum)
  const valOf = (p) => {
    const t = p.toLowerCase();
    if (t === 'k') return 0;
    return RULES ? powerVal(RULES[p]) : VAL[t];
  };

  // Tabelas do ponto de vista das brancas (índice 0 = a8)
  const PST = {
    p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5,
      0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30,
      -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10,
      -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
      0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
      -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
    ke: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30,
      -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
  };

  const LEVELS = {
    1: { depth: 1, time: 300, noise: 140, name: 'Iniciante' },
    2: { depth: 2, time: 700, noise: 45, name: 'Casual' },
    3: { depth: 3, time: 1400, noise: 0, name: 'Clube' },
    4: { depth: 5, time: 2600, noise: 0, name: 'Forte' },
  };

  /** Avaliação estática do ponto de vista de quem joga. */
  function evaluate(g) {
    const B = g.board, R = g.rules;
    let s = 0, matW = 0, matB = 0, kW = -1, kB = -1;
    for (let i = 0; i < 64; i++) {
      const p = B[i];
      if (!p) continue;
      const t = p.toLowerCase();
      if (t === 'k') { if (p === 'K') kW = i; else kB = i; continue; }
      const v = R ? powerVal(R[p]) : VAL[t];
      if (p === t) matB += v; else matW += v;
    }
    const endgame = matW + matB - countPawns(B) <= 2 * 1300;
    for (let i = 0; i < 64; i++) {
      const p = B[i];
      if (!p) continue;
      let t = p.toLowerCase();
      const tbl = t === 'k' && endgame ? PST.ke : PST[t];
      const v = R && t !== 'k' ? powerVal(R[p]) : VAL[t];
      if (p !== t) s += v + tbl[i];
      else s -= v + tbl[i ^ 56];
    }
    // "Mop-up": empurra o rei solitário para a borda
    if (kW >= 0 && kB >= 0) {
      const dist = (a, b) => Math.abs((a >> 3) - (b >> 3)) + Math.abs((a & 7) - (b & 7));
      const center = (k) => Math.max(3 - (k >> 3), (k >> 3) - 4) + Math.max(3 - (k & 7), (k & 7) - 4);
      if (matB === 0 && matW >= 400) s += 12 * center(kB) + 4 * (14 - dist(kW, kB));
      if (matW === 0 && matB >= 400) s -= 12 * center(kW) + 4 * (14 - dist(kW, kB));
    }
    return g.turnColor === 'w' ? s : -s;
  }
  function countPawns(B) {
    let n = 0;
    for (const p of B) if (p === 'p' || p === 'P') n += 100;
    return n;
  }

  function moveScore(m) {
    let s = 0;
    if (m.captured) s += 10 * valOf(m.captured) - valOf(m.piece) + 1000;
    if (m.promotion) s += 900;
    return s;
  }
  const order = (ms) => ms.sort((a, b) => moveScore(b) - moveScore(a));

  function quiesce(g, alpha, beta, ctx, qd) {
    if ((++ctx.nodes & 2047) === 0 && Date.now() > ctx.deadline) ctx.stop = true;
    if (ctx.stop) return 0;
    const stand = evaluate(g);
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (qd >= 6) return stand;
    const caps = order(g._legal().filter((m) => m.captured || m.promotion));
    for (const m of caps) {
      g._make(m);
      const s = -quiesce(g, -beta, -alpha, ctx, qd + 1);
      g._unmake();
      if (ctx.stop) return 0;
      if (s >= beta) return s;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }

  function negamax(g, depth, alpha, beta, ply, ctx) {
    if ((++ctx.nodes & 2047) === 0 && Date.now() > ctx.deadline) ctx.stop = true;
    if (ctx.stop) return 0;
    if (g.half >= 100) return 0;
    const inCheck = g.inCheck();
    if (inCheck && ply < 10) depth++; // extensão de xeque: enxerga mates forçados mais longos
    if (depth <= 0 && !inCheck) return quiesce(g, alpha, beta, ctx, 0);
    if (depth <= 0 && ply > 14) return evaluate(g);
    const moves = g._legal();
    if (!moves.length) return inCheck ? -MATE + ply : 0;
    order(moves);
    let best = -Infinity;
    for (const m of moves) {
      g._make(m);
      const s = -negamax(g, depth - 1, -beta, -alpha, ply + 1, ctx);
      g._unmake();
      if (ctx.stop) return 0;
      if (s > best) best = s;
      if (s > alpha) alpha = s;
      if (alpha >= beta) break;
    }
    return best;
  }

  /**
   * Melhor lance para o lado que joga.
   * Retorna { from, to, promotion, san, score (centipeões, ponto de vista de quem joga), mate, depth }.
   */
  function bestMove(chess, level = 3) {
    RULES = chess.rules || null;
    try { return search(chess, level); } finally { RULES = null; }
  }

  function search(chess, level) {
    // level: 1–4, ou um objeto { depth, time, noise?, exclude?: 'e2e4' } (usado pela revisão de partidas)
    const cfg = typeof level === 'object' ? Object.assign({ depth: 3, time: 1500, noise: 0 }, level) : (LEVELS[level] || LEVELS[3]);
    const g = new Chess(chess.fen());
    if (chess.rules) { g.rules = chess.rules; g.rulesSpec = chess.rulesSpec; } // Modo Crazy: a busca joga com as mesmas regras
    const ctx = { nodes: 0, deadline: Date.now() + cfg.time, stop: false };
    let moves = order(g._legal());
    if (cfg.exclude) moves = moves.filter((m) => Chess.sqName(m.from) + Chess.sqName(m.to) + (m.promotion || '') !== cfg.exclude);
    if (!moves.length) return null;
    let best = moves[0], bestScore = -Infinity, reached = 0;
    for (let d = 1; d <= cfg.depth; d++) {
      let alpha = -Infinity, curBest = null, curScore = -Infinity;
      const sc = new Map();
      for (const m of moves) {
        g._make(m);
        let s = -negamax(g, d - 1, -Infinity, cfg.noise ? Infinity : -alpha, 1, ctx);
        g._unmake();
        if (ctx.stop) break;
        if (cfg.noise) s += (Math.random() * 2 - 1) * cfg.noise;
        sc.set(m, s);
        if (s > curScore) { curScore = s; curBest = m; }
        if (s > alpha) alpha = s;
      }
      if (ctx.stop && d > 1) break;
      if (curBest) { best = curBest; bestScore = curScore; reached = d; }
      moves.sort((a, b) => (sc.has(b) ? sc.get(b) : -Infinity) - (sc.has(a) ? sc.get(a) : -Infinity));
      if (Math.abs(bestScore) > MATE - 200 || ctx.stop) break;
    }
    const legal = g._legal();
    const mateIn = Math.abs(bestScore) > MATE - 200 ? Math.sign(bestScore) * Math.ceil((MATE - Math.abs(bestScore)) / 2) : 0;
    return {
      from: Chess.sqName(best.from), to: Chess.sqName(best.to), promotion: best.promotion || undefined,
      san: g._san(best, legal), score: Math.round(bestScore), mate: mateIn, depth: reached, nodes: ctx.nodes,
    };
  }

  /** Versão assíncrona: deixa a interface respirar antes de pensar. */
  function think(chess, level) {
    return new Promise((res) => setTimeout(() => res(bestMove(chess, level)), 40));
  }

  const api = { bestMove, think, evaluate, LEVELS, MATE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.TrilhaAI = api;
})(typeof window !== 'undefined' ? window : globalThis);
