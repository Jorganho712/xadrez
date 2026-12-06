/* =====================================================================
   Trilha do Xadrez — Revisão de partidas (inspirada no Game Review)

   O QUE É OFICIAL E O QUE É ESTIMATIVA
   - As FAIXAS de perda de Expected Points (Best 0,00 · Excellent até 0,02 ·
     Good até 0,05 · Inaccuracy até 0,10 · Mistake até 0,20 · Blunder acima)
     são as documentadas pelo Chess.com (Classification V2).
   - O Chess.com calcula Expected Points com um modelo próprio que usa o
     rating dos jogadores. Esse modelo não é público. Aqui usamos uma curva
     logística aberta (a mesma "chance de vitória" usada pelo Lichess),
     sem ajuste por rating.
   - A precisão do Chess.com (CAPS2) não é pública. Aqui calculamos uma
     PRECISÃO ESTIMADA com a fórmula aberta do Lichess.
   - Brilliant, Great e Miss seguem as definições do Chess.com, mas os
     critérios exatos (que dependem do rating) não são públicos: usamos
     heurísticas explicadas abaixo.
   - O motor é o motor didático da Trilha, bem mais fraco que o Stockfish.
   ===================================================================== */
(function (global) {
  'use strict';
  const Chess = global.Chess || (typeof require !== 'undefined' ? require('./chess.js') : null);
  const AI = global.TrilhaAI || (typeof require !== 'undefined' ? require('./ai.js') : null);

  /* ---------- Classificações ---------- */
  const CLASSES = {
    brilliant: { name: 'Brilhante', en: 'Brilliant', sym: '!!', color: '#1baca6', desc: 'Um bom sacrifício de peça: o melhor lance (ou quase), sem ficar em posição ruim e sem já estar completamente ganho sem ele.' },
    great: { name: 'Ótimo lance', en: 'Great Move', sym: '!', color: '#5b8bb0', desc: 'Lance crítico para o resultado: o único bom lance, ou que vira uma posição perdida em igual (ou igual em ganha).' },
    best: { name: 'Melhor', en: 'Best', sym: '★', color: '#81b64c', desc: 'O lance que o motor jogaria. Perda de 0,00 Expected Points.' },
    excellent: { name: 'Excelente', en: 'Excellent', sym: '👍', color: '#81b64c', desc: 'Quase tão bom quanto o melhor. Perda de 0,00 a 0,02 Expected Points.' },
    good: { name: 'Bom', en: 'Good', sym: '✓', color: '#95b776', desc: 'Correto, mas não o mais forte. Perda de 0,02 a 0,05 Expected Points.' },
    book: { name: 'Teoria', en: 'Book', sym: '📖', color: '#a88865', desc: 'Lance conhecido da teoria de aberturas.' },
    inaccuracy: { name: 'Imprecisão', en: 'Inaccuracy', sym: '?!', color: '#f7c045', desc: 'Piora um pouco a posição. Perda de 0,05 a 0,10 Expected Points.' },
    mistake: { name: 'Erro', en: 'Mistake', sym: '?', color: '#e58f2a', desc: 'Piora bastante a posição. Perda de 0,10 a 0,20 Expected Points.' },
    miss: { name: 'Oportunidade perdida', en: 'Miss', sym: '✕', color: '#ee6b55', desc: 'Não aproveitou o erro do adversário e deixou escapar a chance de ficar ganhando.' },
    blunder: { name: 'Erro grave', en: 'Blunder', sym: '??', color: '#ca3431', desc: 'Erro sério que piora muito a posição. Perda de 0,20 a 1,00 Expected Points.' },
  };
  const ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];

  /** Faixas documentadas pelo Chess.com (perda de Expected Points). */
  const THRESHOLDS = [
    { id: 'best', min: 0, max: 0 },
    { id: 'excellent', min: 0, max: 0.02 },
    { id: 'good', min: 0.02, max: 0.05 },
    { id: 'inaccuracy', min: 0.05, max: 0.10 },
    { id: 'mistake', min: 0.10, max: 0.20 },
    { id: 'blunder', min: 0.20, max: 1 },
  ];

  function classifyLoss(loss) {
    const l = Math.round(loss * 1000) / 1000;
    if (l <= 0) return 'best';
    if (l <= 0.02) return 'excellent';
    if (l <= 0.05) return 'good';
    if (l <= 0.10) return 'inaccuracy';
    if (l <= 0.20) return 'mistake';
    return 'blunder';
  }

  /* ---------- Expected Points (estimativa aberta) ---------- */
  const K = 0.00368208; // curva usada pelo Lichess para "chance de vitória"
  /** Pontos esperados (0–1) a partir de centipeões, do ponto de vista de quem tem a vantagem. */
  function cpToEP(cp) { return 1 / (1 + Math.exp(-K * cp)); }

  /** ev = { cp, mate, mated, draw } do ponto de vista das brancas → EP para a cor pedida. */
  function epFor(ev, color) {
    if (ev.mated) return ev.mated === color ? 0 : 1;
    if (ev.draw) return 0.5;
    if (ev.mate) return (ev.mate > 0) === (color === 'w') ? 1 : 0;
    const e = cpToEP(ev.cp);
    return color === 'w' ? e : 1 - e;
  }

  /** Precisão de um lance (0–100) — fórmula aberta do Lichess, NÃO é o CAPS2. */
  function moveAccuracy(loss) {
    const diff = Math.max(0, loss) * 100;
    return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * diff) - 3.1669));
  }
  function gameAccuracy(list) {
    if (!list.length) return null;
    const mean = list.reduce((a, b) => a + b, 0) / list.length;
    const harm = list.length / list.reduce((a, b) => a + 1 / Math.max(1, b), 0);
    return (mean + harm) / 2;
  }

  /* ---------- Teoria de aberturas (livro) ---------- */
  const BOOK_LINES = [
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3 Ba7',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 c3 O-O',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Be2 h6',
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5',
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5 Bb3 d5 dxe5 Be6',
    'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8',
    'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4 exd4 Nxd4 c5',
    'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4',
    'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7',
    'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 d6',
    'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7',
    'e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7 O-O O-O',
    'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5 Nf6',
    'e4 e5 f4 exf4 Nf3 d6 d4 g5 h4 g4 Ng1',
    'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7',
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5',
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6 Qd2 Nf6',
    'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 Bd3 Nf6 O-O Qc7',
    'e4 c5 Nf3 Nc6 Bb5 g6 O-O Bg7 Re1 e5',
    'e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 O-O Nc6',
    'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6',
    'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 f4 e6',
    'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O',
    'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Qg4 O-O',
    'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4',
    'e4 e6 d4 d5 Nd2 c5 exd5 exd5 Ngf3 Nc6 Bb5 Bd6',
    'e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O',
    'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7',
    'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 Nd7',
    'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4',
    'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5',
    'e4 d5 exd5 Nf6 d4 Nxd5 Nf3 g6 Be2 Bg7',
    'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 O-O Bd3 Na6',
    'e4 g6 d4 Bg7 Nc3 d6 Be3 a6 Qd2 b5',
    'e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4 Be2 e6 O-O Be7',
    'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6',
    'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 O-O Bd3 Nbd7',
    'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6',
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O',
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bd3 Bb7',
    'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O',
    'd4 Nf6 Nf3 e6 Bf4 c5 e3 Nc6 c3 d5 Nbd2 Bd6',
    'd4 d5 Nf3 Nf6 c4 e6 Nc3 Be7 Bf4 O-O e3 c5',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7',
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 d5 Nh5',
    'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Be3 Qa5',
    'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 b6 Bg5 Bb7',
    'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6',
    'd4 Nf6 c4 e6 Nf3 b6 g3 Ba6 b3 Bb4+ Bd2 Be7',
    'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2 a6',
    'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 e4 g6 Nf3 Bg7',
    'd4 Nf6 c4 c5 d5 b5 cxb5 a6 bxa6 Bxa6 Nc3 d6',
    'd4 f5 g3 Nf6 Bg2 e6 Nf3 Be7 O-O O-O c4 d6',
    'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6 O-O Be7',
    'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 e6 O-O Nge7',
    'c4 Nf6 Nc3 e6 e4 d5 e5 d4',
    'c4 e6 Nc3 d5 d4 Nf6',
    'Nf3 d5 g3 Nf6 Bg2 c6 O-O Bg4 d3 Nbd7',
    'Nf3 d5 c4 e6 g3 Nf6 Bg2 Be7 O-O O-O b3 c5',
    'Nf3 Nf6 c4 g6 Nc3 Bg7 e4 d6 d4 O-O',
  ];
  let BOOK = null;
  const posKey = (fen) => fen.split(' ').slice(0, 4).join(' ');
  function book() {
    if (BOOK) return BOOK;
    BOOK = new Set();
    for (const line of BOOK_LINES) {
      const g = new Chess();
      for (const san of line.split(' ')) {
        if (!g.move(san)) { if (typeof console !== 'undefined') console.warn('Livro: lance inválido', san, 'em', line); break; }
        BOOK.add(posKey(g.fen()));
      }
    }
    return BOOK;
  }

  /* ---------- Heurística de sacrifício ---------- */
  const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  /** Material (em peões) que o lado `color` pode perder de imediato na posição `g` (adversário a jogar). */
  function hangingValue(g, color) {
    const caps = g.moves({ verbose: true }).filter((m) => m.captured);
    let worst = 0;
    const bySq = {};
    caps.forEach((m) => { (bySq[m.to] = bySq[m.to] || []).push(m); });
    for (const sq of Object.keys(bySq)) {
      const target = g.get ? g.get(sq) : g.board[Chess.sqIndex(sq)];
      const t = (typeof target === 'string' ? target : target && target.type || '').toLowerCase();
      if (!t || t === 'p' || t === 'k') continue; // sacrifício de PEÇA (peões não contam)
      const la = Math.min(...bySq[sq].map((m) => V[m.piece]));
      const defended = g.isAttacked(sq, color);
      const loss = defended ? Math.max(0, V[t] - la) : V[t];
      if (loss > worst) worst = loss;
    }
    return worst;
  }

  /* ---------- Análise ---------- */
  const DEPTHS = {
    rapida: { name: 'Rápida', depth: 2, time: 500 },
    padrao: { name: 'Padrão', depth: 3, time: 1200 },
    profunda: { name: 'Profunda', depth: 4, time: 2500 },
  };
  const tick = () => new Promise((r) => setTimeout(r, 0));
  const uciOf = (m) => m.from + m.to + (m.promotion || '');

  function evalPosition(g, cfg, extra) {
    if (g.isCheckmate()) return { ev: { mated: g.turn() }, best: null };
    if (g.isStalemate() || g.isDraw()) return { ev: { draw: true, cp: 0 }, best: null };
    const r = AI.bestMove(g, Object.assign({}, cfg, extra || {}));
    if (!r) return { ev: { draw: true, cp: 0 }, best: null };
    const pov = g.turn() === 'w' ? 1 : -1;
    const ev = r.mate ? { mate: r.mate * pov, cp: pov * Math.sign(r.mate) * 10000 } : { cp: r.score * pov };
    return { ev, best: { san: r.san, uci: r.from + r.to + (r.promotion || ''), from: r.from, to: r.to, score: r.score, mate: r.mate } };
  }

  function nonPawnMaterial(g) {
    let s = 0;
    for (const p of g.board) if (p && !'pPkK'.includes(p)) s += V[p.toLowerCase()];
    return s;
  }

  /**
   * Revisa uma partida.
   * @param {string} startFen
   * @param {string[]} sans lances em SAN
   * @param {{ depth?: 'rapida'|'padrao'|'profunda', onProgress?: (p:number, txt:string)=>void, cancel?: {stop:boolean} }} opts
   */
  async function analyse(startFen, sans, opts = {}) {
    const cfg = DEPTHS[opts.depth] || DEPTHS.padrao;
    const onProgress = opts.onProgress || (() => {});
    const cancel = opts.cancel || {};
    const fens = [], moves = [];
    const g = new Chess(startFen || Chess.START_FEN);
    fens.push(g.fen());
    for (const san of sans) {
      const legal = g.moves({ verbose: true });
      const r = g.move(san);
      if (!r) break;
      const v = legal.find((m) => m.san === r.san) || r;
      moves.push(Object.assign({}, v, { san: r.san }));
      fens.push(g.fen());
    }
    const N = moves.length;
    const bk = book();

    // 1) Avaliação de todas as posições
    const evals = [], bests = [], inBook = [];
    let stillBook = true;
    for (let i = 0; i <= N; i++) {
      if (cancel.stop) return null;
      onProgress(i / (N + 1) * 0.8, `Avaliando posição ${i}/${N}`);
      await tick();
      if (i > 0) { stillBook = stillBook && i <= 30 && bk.has(posKey(fens[i])); inBook[i - 1] = stillBook; }
      const pos = new Chess(fens[i]);
      const lightCfg = stillBook && i < N && bk.has(posKey(fens[Math.min(N, i + 1)])) ? DEPTHS.rapida : cfg;
      const { ev, best } = evalPosition(pos, lightCfg);
      evals.push(ev); bests.push(best);
    }

    // 2) Classificação dos lances
    const out = [];
    for (let i = 0; i < N; i++) {
      if (cancel.stop) return null;
      onProgress(0.8 + (i / N) * 0.15, `Classificando lance ${i + 1}/${N}`);
      if (i % 4 === 0) await tick();
      const m = moves[i], color = m.color;
      const best = bests[i];
      const isBest = !!best && best.uci === uciOf(m);
      const epBest = epFor(evals[i], color);
      const epAfter = epFor(evals[i + 1], color);
      const loss = isBest ? 0 : Math.max(0, epBest - epAfter);
      const epMove = isBest ? epBest : epAfter;
      let cls = classifyLoss(loss);
      const notes = [];
      const before = new Chess(fens[i]);
      const after = new Chess(fens[i + 1]);
      const nLegal = before.moves().length;
      let sacrifice = false, secondEP = null;

      if (inBook[i]) cls = 'book';
      else {
        // Miss: o adversário acabou de errar (perdeu ≥ 0,10) e você deixou escapar (perdeu ≥ 0,10) a chance.
        const prev = out[i - 1];
        if (prev && prev.loss >= 0.10 && loss >= 0.10 && epBest >= 0.6) {
          cls = 'miss';
          notes.push('O adversário errou no lance anterior, mas a chance de ficar com vantagem escapou.');
        }
        if ((cls === 'best' || cls === 'excellent') && nLegal > 1) {
          const hang = hangingValue(after, color);
          const gained = m.captured ? V[m.captured] : 0;
          sacrifice = m.piece !== 'k' && hang - gained >= 2;
          const prevMove = moves[i - 1];
          const recapture = prevMove && prevMove.captured && prevMove.to === m.to;
          const quiet = recapture || (before.inCheck() && nLegal < 3);
          if (sacrifice ? epMove >= 0.5 : (!quiet && epMove > 0.05)) {
            await tick();
            const alt = evalPosition(before, cfg, { exclude: uciOf(m) });
            secondEP = epFor(alt.ev, color);
            if (sacrifice && epMove >= 0.5 && secondEP < 0.92) {
              cls = 'brilliant';
              notes.push('Sacrifício de peça correto: o motor confirma que o lance se sustenta.');
            } else if (!quiet && !after.isCheckmate() && epMove - secondEP >= 0.20) {
              cls = 'great';
              notes.push('Praticamente o único bom lance: as alternativas perdiam muito.');
            }
          }
        }
      }
      out.push({
        ply: i + 1, san: m.san, color, from: m.from, to: m.to, cls, loss, epBest, epAfter, epMove, secondEP, sacrifice,
        accuracy: cls === 'book' ? 100 : moveAccuracy(loss), best, isBest, notes, pv: [],
        phase: null,
      });
    }

    // 3) Fases da partida
    out.forEach((mv, i) => {
      const pos = new Chess(fens[i]);
      const npm = nonPawnMaterial(pos);
      mv.phase = npm <= 26 ? 'endgame' : (inBook[i] || i < 20) ? 'opening' : 'middlegame';
    });

    // 4) Momentos-chave + variação recomendada
    const KEY = ['brilliant', 'great', 'miss', 'mistake', 'blunder'];
    const lastBook = inBook.lastIndexOf(true);
    for (let i = 0; i < out.length; i++) {
      const mv = out[i];
      if (!KEY.includes(mv.cls) || !mv.best) continue;
      if (cancel.stop) return null;
      onProgress(0.95 + (i / N) * 0.05, 'Calculando variações');
      await tick();
      const pv = new Chess(fens[i]);
      const line = [];
      let r = pv.move(mv.best.san);
      if (r) line.push(r.san);
      for (let k = 0; k < 3 && r && !pv.isGameOver(); k++) {
        const b = AI.bestMove(pv, { depth: 2, time: 300 });
        if (!b) break;
        r = pv.move(b.san);
        if (r) line.push(r.san);
      }
      mv.pv = line;
    }

    // 5) Resumo
    const side = (c) => {
      const mine = out.filter((x) => x.color === c);
      const counts = {};
      ORDER.forEach((k) => { counts[k] = 0; });
      mine.forEach((x) => { counts[x.cls]++; });
      const phases = {};
      ['opening', 'middlegame', 'endgame'].forEach((ph) => {
        const acc = gameAccuracy(mine.filter((x) => x.phase === ph).map((x) => x.accuracy));
        phases[ph] = acc == null ? null : Math.round(acc * 10) / 10;
      });
      const acc = gameAccuracy(mine.map((x) => x.accuracy));
      return { accuracy: acc == null ? null : Math.round(acc * 10) / 10, counts, phases, moves: mine.length };
    };
    onProgress(1, 'Pronto');
    const end = new Chess(fens[N]);
    return {
      version: 1, depth: opts.depth || 'padrao', startFen: fens[0], sans: moves.map((m) => m.san),
      moves: out, evals: evals.map((e) => ({ ...e, ep: epFor(e, 'w') })), lastBook: lastBook >= 0 ? lastBook + 1 : 0,
      summary: { w: side('w'), b: side('b') }, result: end.status(),
    };
  }

  const PHASES = { opening: 'Abertura', middlegame: 'Meio-jogo', endgame: 'Final' };
  /** Rótulo qualitativo de uma precisão (estimativa da Trilha, não do Chess.com). */
  function phaseLabel(acc) {
    if (acc == null) return { t: '—', c: 'none' };
    if (acc >= 90) return { t: 'Excelente', c: 'great' };
    if (acc >= 80) return { t: 'Boa', c: 'good' };
    if (acc >= 65) return { t: 'Imprecisa', c: 'inacc' };
    return { t: 'Fraca', c: 'bad' };
  }

  /* ---------- Ratings (fórmulas públicas) ---------- */
  const Ratings = {
    /** Pontuação esperada de A contra B no modelo Elo. */
    eloExpected(ra, rb) { return 1 / (1 + Math.pow(10, (rb - ra) / 400)); },
    eloUpdate(ra, rb, score, k = 20) { const e = this.eloExpected(ra, rb); return { expected: e, delta: k * (score - e), rating: ra + k * (score - e) }; },
    /** Glicko-1 (Glickman, 1995) para um período com uma ou mais partidas. games: [{ r, rd, s }] */
    glicko1(r, rd, games) {
      const q = Math.log(10) / 400;
      const g = (x) => 1 / Math.sqrt(1 + (3 * q * q * x * x) / (Math.PI * Math.PI));
      let d2inv = 0, sum = 0;
      for (const o of games) {
        const gj = g(o.rd);
        const E = 1 / (1 + Math.pow(10, (-gj * (r - o.r)) / 400));
        d2inv += q * q * gj * gj * E * (1 - E);
        sum += gj * (o.s - E);
      }
      const denom = 1 / (rd * rd) + d2inv;
      const newR = r + (q / denom) * sum;
      const newRd = Math.sqrt(1 / denom);
      return { rating: newR, rd: newRd, delta: newR - r };
    },
    /** Rating de desempenho aproximado ("regra dos 400"). */
    performance(avgOpp, wins, draws, losses) {
      const n = wins + draws + losses;
      if (!n) return null;
      return avgOpp + (400 * (wins - losses)) / n;
    },
  };

  const Review = { CLASSES, ORDER, THRESHOLDS, DEPTHS, PHASES, classifyLoss, cpToEP, epFor, moveAccuracy, gameAccuracy, analyse, phaseLabel, Ratings, BOOK_LINES, book, hangingValue };
  if (typeof module !== 'undefined' && module.exports) module.exports = Review;
  else global.Review = Review;
})(typeof window !== 'undefined' ? window : globalThis);
