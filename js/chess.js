/* =====================================================================
   Trilha do Xadrez — Motor de regras
   Geração de lances legais, FEN, SAN, PGN, xeque/mate/empates.
   Sem dependências. Funciona no navegador (window.Chess) e no Node.
   ===================================================================== */
(function (global) {
  'use strict';

  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const FILES = 'abcdefgh';
  const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const KING = DIAG.concat(ORTH);

  // Índice 0 = a8, 7 = h8, 56 = a1, 63 = h1 (mesma ordem da FEN)
  const sqName = (i) => FILES[i & 7] + (8 - (i >> 3));
  const sqIndex = (s) => (8 - Number(s[1])) * 8 + FILES.indexOf(s[0]);
  const colorOf = (p) => (p ? (p === p.toUpperCase() ? 'w' : 'b') : null);
  const isSquare = (s) => typeof s === 'string' && /^[a-h][1-8]$/.test(s);
  const opp = (c) => (c === 'w' ? 'b' : 'w');
  const onBoard = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  /* ---------- Regras personalizadas (Modo Crazy) ----------
     Cada peça pode "andar como" qualquer combinação de padrões:
       p peão · n cavalo · b bispo · r torre · q dama · k rei
     rules = { w: { p: ['p'], n: ['n'], b: ['b'], r: ['r'], q: ['q'], k: ['k'] }, b: { ... } }
     Sem regras (ou com as regras comuns) o motor usa o caminho original, idêntico ao xadrez normal. */
  const PIECE_TYPES = ['p', 'n', 'b', 'r', 'q', 'k'];
  const standardSide = () => ({ p: ['p'], n: ['n'], b: ['b'], r: ['r'], q: ['q'], k: ['k'] });
  const standardRules = () => ({ w: standardSide(), b: standardSide() });
  /** Completa e limpa uma matriz de regras: todas as peças, só padrões válidos, sem repetição, em ordem fixa. */
  function cleanRules(spec) {
    const out = {};
    for (const col of ['w', 'b']) {
      const side = spec && spec[col] && typeof spec[col] === 'object' ? spec[col] : {};
      out[col] = {};
      for (const t of PIECE_TYPES) {
        const src = Array.isArray(side[t]) ? side[t] : [t];
        out[col][t] = PIECE_TYPES.filter((x) => src.includes(x));
      }
    }
    return out;
  }
  function isStandardRules(spec) {
    const c = cleanRules(spec);
    return ['w', 'b'].every((col) => PIECE_TYPES.every((t) => c[col][t].length === 1 && c[col][t][0] === t));
  }
  /** Tabela de habilidades por caractere do tabuleiro ('B', 'n'…), usada na geração de lances e nos ataques. */
  function rulesTable(clean) {
    const T = {};
    for (const col of ['w', 'b']) {
      for (const t of PIECE_TYPES) {
        const l = clean[col][t];
        T[col === 'w' ? t.toUpperCase() : t] = {
          list: l, p: l.includes('p'), n: l.includes('n'), k: l.includes('k'),
          diag: l.includes('b') || l.includes('q'), orth: l.includes('r') || l.includes('q'),
        };
      }
    }
    return T;
  }

  class Chess {
    constructor(fen) {
      this.rules = null;      // tabela de habilidades (null = xadrez comum)
      this.rulesSpec = null;  // matriz de regras limpa, ou null
      if (!this.load(fen || START_FEN)) this.load(START_FEN);
    }

    /** Define as regras personalizadas (Modo Crazy). `null` volta ao xadrez comum.
     *  `force` mantém o caminho personalizado mesmo com regras comuns (usado nos testes). */
    setRules(spec, force = false) {
      if (!spec) { this.rules = null; this.rulesSpec = null; return this; }
      const clean = cleanRules(spec);
      this.rulesSpec = clean;
      this.rules = force || !isStandardRules(clean) ? rulesTable(clean) : null;
      return this;
    }

    /* ---------- Carregar / exportar ---------- */
    load(fen) {
      const parts = String(fen || '').trim().split(/\s+/);
      const rows = (parts[0] || '').split('/');
      if (rows.length !== 8) return false;
      const board = new Array(64).fill(null);
      for (let r = 0; r < 8; r++) {
        let c = 0;
        for (const ch of rows[r]) {
          if (/[1-8]/.test(ch)) c += Number(ch);
          else if (/[prnbqkPRNBQK]/.test(ch)) {
            if (c > 7) return false;
            board[r * 8 + c] = ch;
            c++;
          } else return false;
        }
        if (c !== 8) return false;
      }
      this.board = board;
      this.turnColor = parts[1] === 'b' ? 'b' : 'w';
      const cs = parts[2] || '-';
      this.castling = { K: cs.includes('K'), Q: cs.includes('Q'), k: cs.includes('k'), q: cs.includes('q') };
      this._fixCastling();
      this.ep = parts[3] && isSquare(parts[3]) ? sqIndex(parts[3]) : -1;
      this.half = parseInt(parts[4], 10) || 0;
      this.full = parseInt(parts[5], 10) || 1;
      this._hist = [];
      this._log = [];
      this._keys = [this._key()];
      this.startFen = this.fen();
      return true;
    }

    reset() { return this.load(START_FEN); }

    clear() {
      this.board = new Array(64).fill(null);
      this.turnColor = 'w';
      this.castling = { K: false, Q: false, k: false, q: false };
      this.ep = -1; this.half = 0; this.full = 1;
      this._hist = []; this._log = [];
      this._keys = [this._key()];
      this.startFen = this.fen();
    }

    _fixCastling() {
      const B = this.board, C = this.castling;
      if (B[60] !== 'K') { C.K = false; C.Q = false; }
      if (B[4] !== 'k') { C.k = false; C.q = false; }
      if (B[63] !== 'R') C.K = false;
      if (B[56] !== 'R') C.Q = false;
      if (B[7] !== 'r') C.k = false;
      if (B[0] !== 'r') C.q = false;
    }

    fen() {
      let s = '';
      for (let r = 0; r < 8; r++) {
        let e = 0;
        for (let c = 0; c < 8; c++) {
          const p = this.board[r * 8 + c];
          if (!p) e++;
          else { if (e) { s += e; e = 0; } s += p; }
        }
        if (e) s += e;
        if (r < 7) s += '/';
      }
      const C = this.castling;
      const cs = (C.K ? 'K' : '') + (C.Q ? 'Q' : '') + (C.k ? 'k' : '') + (C.q ? 'q' : '');
      return `${s} ${this.turnColor} ${cs || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
    }

    _key() { return this.fen().split(' ').slice(0, 4).join(' '); }

    /* ---------- Acesso ao tabuleiro ---------- */
    turn() { return this.turnColor; }
    get(sq) {
      const p = this.board[sqIndex(sq)];
      return p ? { type: p.toLowerCase(), color: colorOf(p) } : null;
    }
    put(piece, sq) {
      if (!isSquare(sq)) return false;
      const ch = piece.color === 'w' ? piece.type.toUpperCase() : piece.type.toLowerCase();
      this.board[sqIndex(sq)] = ch;
      return true;
    }
    remove(sq) {
      const p = this.get(sq);
      this.board[sqIndex(sq)] = null;
      return p;
    }
    /** Matriz 8x8 de caracteres (linha 0 = 8ª fileira). */
    rows() {
      const out = [];
      for (let r = 0; r < 8; r++) out.push(this.board.slice(r * 8, r * 8 + 8));
      return out;
    }
    kingIndex(color) { return this.board.indexOf(color === 'w' ? 'K' : 'k'); }

    /* ---------- Ataques ---------- */
    attacked(i, by) {
      if (this.rules) return this._attackedX(i, by);
      const B = this.board, r = i >> 3, c = i & 7;
      const at = (rr, cc) => (onBoard(rr, cc) ? B[rr * 8 + cc] : undefined);
      if (by === 'w') { if (at(r + 1, c - 1) === 'P' || at(r + 1, c + 1) === 'P') return true; }
      else if (at(r - 1, c - 1) === 'p' || at(r - 1, c + 1) === 'p') return true;
      const w = by === 'w';
      const N = w ? 'N' : 'n', K = w ? 'K' : 'k', Bi = w ? 'B' : 'b', R = w ? 'R' : 'r', Q = w ? 'Q' : 'q';
      for (const [dr, dc] of KNIGHT) if (at(r + dr, c + dc) === N) return true;
      for (const [dr, dc] of KING) if (at(r + dr, c + dc) === K) return true;
      for (const [dr, dc] of DIAG) {
        let rr = r + dr, cc = c + dc;
        while (onBoard(rr, cc)) {
          const p = B[rr * 8 + cc];
          if (p) { if (p === Bi || p === Q) return true; break; }
          rr += dr; cc += dc;
        }
      }
      for (const [dr, dc] of ORTH) {
        let rr = r + dr, cc = c + dc;
        while (onBoard(rr, cc)) {
          const p = B[rr * 8 + cc];
          if (p) { if (p === R || p === Q) return true; break; }
          rr += dr; cc += dc;
        }
      }
      return false;
    }

    /** Ataques com regras personalizadas: a mesma ideia, mas quem ataca é decidido pelos "jeitos de andar" de cada peça. */
    _attackedX(i, by) {
      const B = this.board, R = this.rules, r = i >> 3, c = i & 7;
      const at = (rr, cc) => (onBoard(rr, cc) ? B[rr * 8 + cc] : undefined);
      // padrão de peão: o atacante está uma fileira atrás da casa, na diagonal
      const pr = by === 'w' ? r + 1 : r - 1;
      for (const dc of [-1, 1]) {
        const p = at(pr, c + dc);
        if (p && colorOf(p) === by && R[p].p) return true;
      }
      for (const [dr, dc] of KNIGHT) { const p = at(r + dr, c + dc); if (p && colorOf(p) === by && R[p].n) return true; }
      for (const [dr, dc] of KING) { const p = at(r + dr, c + dc); if (p && colorOf(p) === by && R[p].k) return true; }
      for (const [dr, dc] of DIAG) {
        let rr = r + dr, cc = c + dc;
        while (onBoard(rr, cc)) {
          const p = B[rr * 8 + cc];
          if (p) { if (colorOf(p) === by && R[p].diag) return true; break; }
          rr += dr; cc += dc;
        }
      }
      for (const [dr, dc] of ORTH) {
        let rr = r + dr, cc = c + dc;
        while (onBoard(rr, cc)) {
          const p = B[rr * 8 + cc];
          if (p) { if (colorOf(p) === by && R[p].orth) return true; break; }
          rr += dr; cc += dc;
        }
      }
      return false;
    }

    isAttacked(sq, by) { return this.attacked(sqIndex(sq), by); }

    inCheck(color) {
      const c = color || this.turnColor;
      const k = this.kingIndex(c);
      return k >= 0 && this.attacked(k, opp(c));
    }

    /* ---------- Geração de lances ---------- */
    _pseudo() {
      if (this.rules) return this._pseudoX();
      const B = this.board, us = this.turnColor, them = opp(us), out = [];
      const push = (from, to, piece, captured, flags, promotion) =>
        out.push({ from, to, piece, captured: captured || null, flags, promotion: promotion || null });

      for (let i = 0; i < 64; i++) {
        const p = B[i];
        if (!p || colorOf(p) !== us) continue;
        const t = p.toLowerCase(), r = i >> 3, c = i & 7;

        if (t === 'p') {
          const dir = us === 'w' ? -1 : 1, start = us === 'w' ? 6 : 1, last = us === 'w' ? 0 : 7;
          const r1 = r + dir;
          if (r1 < 0 || r1 > 7) continue;
          const addP = (to, captured, flags) => {
            if (r1 === last) for (const pr of ['q', 'r', 'b', 'n']) push(i, to, p, captured, flags + 'p', pr);
            else push(i, to, p, captured, flags);
          };
          const f1 = r1 * 8 + c;
          if (!B[f1]) {
            addP(f1, null, 'n');
            if (r === start) {
              const f2 = (r + 2 * dir) * 8 + c;
              if (!B[f2]) push(i, f2, p, null, 'b');
            }
          }
          for (const dc of [-1, 1]) {
            const cc = c + dc;
            if (cc < 0 || cc > 7) continue;
            const to = r1 * 8 + cc, tp = B[to];
            if (tp && colorOf(tp) === them) addP(to, tp, 'c');
            else if (!tp && to === this.ep) {
              const cp = B[r * 8 + cc];
              if (cp && cp.toLowerCase() === 'p' && colorOf(cp) === them) push(i, to, p, cp, 'e');
            }
          }
        } else if (t === 'n' || t === 'k') {
          for (const [dr, dc] of t === 'n' ? KNIGHT : KING) {
            const rr = r + dr, cc = c + dc;
            if (!onBoard(rr, cc)) continue;
            const to = rr * 8 + cc, tp = B[to];
            if (!tp) push(i, to, p, null, 'n');
            else if (colorOf(tp) === them) push(i, to, p, tp, 'c');
          }
        } else {
          const dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : KING;
          for (const [dr, dc] of dirs) {
            let rr = r + dr, cc = c + dc;
            while (onBoard(rr, cc)) {
              const to = rr * 8 + cc, tp = B[to];
              if (!tp) push(i, to, p, null, 'n');
              else { if (colorOf(tp) === them) push(i, to, p, tp, 'c'); break; }
              rr += dr; cc += dc;
            }
          }
        }
      }

      // Roque
      const C = this.castling;
      if (us === 'w' && B[60] === 'K') {
        if (C.K && B[63] === 'R' && !B[61] && !B[62] &&
          !this.attacked(60, 'b') && !this.attacked(61, 'b') && !this.attacked(62, 'b')) push(60, 62, 'K', null, 'k');
        if (C.Q && B[56] === 'R' && !B[59] && !B[58] && !B[57] &&
          !this.attacked(60, 'b') && !this.attacked(59, 'b') && !this.attacked(58, 'b')) push(60, 58, 'K', null, 'q');
      } else if (us === 'b' && B[4] === 'k') {
        if (C.k && B[7] === 'r' && !B[5] && !B[6] &&
          !this.attacked(4, 'w') && !this.attacked(5, 'w') && !this.attacked(6, 'w')) push(4, 6, 'k', null, 'k');
        if (C.q && B[0] === 'r' && !B[3] && !B[2] && !B[1] &&
          !this.attacked(4, 'w') && !this.attacked(3, 'w') && !this.attacked(2, 'w')) push(4, 2, 'k', null, 'q');
      }
      return out;
    }

    /** Lances pseudo-legais com regras personalizadas: cada peça junta (sem repetir) todos os jeitos de andar marcados. */
    _pseudoX() {
      const B = this.board, us = this.turnColor, them = opp(us), R = this.rules, out = [];
      const dir = us === 'w' ? -1 : 1, start = us === 'w' ? 6 : 1, last = us === 'w' ? 0 : 7;

      for (let i = 0; i < 64; i++) {
        const p = B[i];
        if (!p || colorOf(p) !== us) continue;
        const a = R[p], isPawn = p.toLowerCase() === 'p', r = i >> 3, c = i & 7;
        const seen = new Set();
        // Só peões de verdade promovem (ao chegar na última fileira por qualquer caminho) e fazem/capturam en passant.
        const add = (to, captured, flags) => {
          if (seen.has(to)) return;
          seen.add(to);
          if (isPawn && (to >> 3) === last) {
            for (const pr of ['q', 'r', 'b', 'n']) out.push({ from: i, to, piece: p, captured: captured || null, flags: flags + 'p', promotion: pr });
          } else out.push({ from: i, to, piece: p, captured: captured || null, flags, promotion: null });
        };

        if (a.p) { // anda como peão (primeiro, para o duplo passo continuar valendo como tal)
          const r1 = r + dir;
          if (r1 >= 0 && r1 <= 7) {
            const f1 = r1 * 8 + c;
            if (!B[f1]) {
              add(f1, null, 'n');
              if (r === start) {
                const f2 = (r + 2 * dir) * 8 + c;
                if (!B[f2]) add(f2, null, isPawn ? 'b' : 'n');
              }
            }
            for (const dc of [-1, 1]) {
              const cc = c + dc;
              if (cc < 0 || cc > 7) continue;
              const to = r1 * 8 + cc, tp = B[to];
              if (tp && colorOf(tp) === them) add(to, tp, 'c');
              else if (!tp && isPawn && to === this.ep) {
                const cp = B[r * 8 + cc];
                if (cp && cp.toLowerCase() === 'p' && colorOf(cp) === them) add(to, cp, 'e');
              }
            }
          }
        }
        const leap = (offsets) => {
          for (const [dr, dc] of offsets) {
            const rr = r + dr, cc = c + dc;
            if (!onBoard(rr, cc)) continue;
            const to = rr * 8 + cc, tp = B[to];
            if (!tp) add(to, null, 'n');
            else if (colorOf(tp) === them) add(to, tp, 'c');
          }
        };
        const slide = (dirs) => {
          for (const [dr, dc] of dirs) {
            let rr = r + dr, cc = c + dc;
            while (onBoard(rr, cc)) {
              const to = rr * 8 + cc, tp = B[to];
              if (!tp) add(to, null, 'n');
              else { if (colorOf(tp) === them) add(to, tp, 'c'); break; }
              rr += dr; cc += dc;
            }
          }
        };
        if (a.n) leap(KNIGHT);
        if (a.k) leap(KING);
        if (a.diag) slide(DIAG);
        if (a.orth) slide(ORTH);
      }

      // Roque: só se o rei ainda andar como rei. Se o rei também alcança essa casa andando "normalmente"
      // (por exemplo, com poderes de torre), o roque vale no lugar do lance simples: é o mesmo clique.
      const C = this.castling;
      const castle = (from, to, piece, flags) => {
        for (let k = out.length - 1; k >= 0; k--) if (out[k].from === from && out[k].to === to) out.splice(k, 1);
        out.push({ from, to, piece, captured: null, flags, promotion: null });
      };
      if (R[us === 'w' ? 'K' : 'k'].k) {
        if (us === 'w' && B[60] === 'K') {
          if (C.K && B[63] === 'R' && !B[61] && !B[62] &&
            !this.attacked(60, 'b') && !this.attacked(61, 'b') && !this.attacked(62, 'b')) castle(60, 62, 'K', 'k');
          if (C.Q && B[56] === 'R' && !B[59] && !B[58] && !B[57] &&
            !this.attacked(60, 'b') && !this.attacked(59, 'b') && !this.attacked(58, 'b')) castle(60, 58, 'K', 'q');
        } else if (us === 'b' && B[4] === 'k') {
          if (C.k && B[7] === 'r' && !B[5] && !B[6] &&
            !this.attacked(4, 'w') && !this.attacked(5, 'w') && !this.attacked(6, 'w')) castle(4, 6, 'k', 'k');
          if (C.q && B[0] === 'r' && !B[3] && !B[2] && !B[1] &&
            !this.attacked(4, 'w') && !this.attacked(3, 'w') && !this.attacked(2, 'w')) castle(4, 2, 'k', 'q');
        }
      }
      return out;
    }

    _make(m) {
      const B = this.board, us = this.turnColor;
      this._hist.push({ m, castling: { ...this.castling }, ep: this.ep, half: this.half, full: this.full });
      B[m.to] = m.promotion ? (us === 'w' ? m.promotion.toUpperCase() : m.promotion) : m.piece;
      B[m.from] = null;
      if (m.flags === 'e') B[us === 'w' ? m.to + 8 : m.to - 8] = null;
      if (m.flags === 'k') { const rf = us === 'w' ? 63 : 7, rt = us === 'w' ? 61 : 5; B[rt] = B[rf]; B[rf] = null; }
      if (m.flags === 'q') { const rf = us === 'w' ? 56 : 0, rt = us === 'w' ? 59 : 3; B[rt] = B[rf]; B[rf] = null; }
      const C = this.castling;
      if (m.piece === 'K') { C.K = false; C.Q = false; }
      if (m.piece === 'k') { C.k = false; C.q = false; }
      for (const sq of [m.from, m.to]) {
        if (sq === 63) C.K = false;
        if (sq === 56) C.Q = false;
        if (sq === 7) C.k = false;
        if (sq === 0) C.q = false;
      }
      this.ep = m.flags === 'b' ? (m.from + m.to) / 2 : -1;
      this.half = m.piece.toLowerCase() === 'p' || m.captured ? 0 : this.half + 1;
      if (us === 'b') this.full++;
      this.turnColor = opp(us);
    }

    _unmake() {
      const h = this._hist.pop();
      if (!h) return null;
      const m = h.m, B = this.board;
      this.turnColor = opp(this.turnColor);
      const us = this.turnColor;
      B[m.from] = m.piece;
      if (m.flags === 'e') { B[m.to] = null; B[us === 'w' ? m.to + 8 : m.to - 8] = m.captured; }
      else B[m.to] = m.captured || null;
      if (m.flags === 'k') { const rf = us === 'w' ? 63 : 7, rt = us === 'w' ? 61 : 5; B[rf] = B[rt]; B[rt] = null; }
      if (m.flags === 'q') { const rf = us === 'w' ? 56 : 0, rt = us === 'w' ? 59 : 3; B[rf] = B[rt]; B[rt] = null; }
      this.castling = h.castling; this.ep = h.ep; this.half = h.half; this.full = h.full;
      return m;
    }

    _legal() {
      const us = this.turnColor, them = opp(us), out = [];
      for (const m of this._pseudo()) {
        this._make(m);
        const k = this.kingIndex(us);
        if (k < 0 || !this.attacked(k, them)) out.push(m);
        this._unmake();
      }
      return out;
    }

    /* ---------- Notação SAN ---------- */
    _sanBase(m, legal) {
      if (m.flags === 'k') return 'O-O';
      if (m.flags === 'q') return 'O-O-O';
      const t = m.piece.toLowerCase();
      if (t === 'p') {
        const promo = m.promotion ? '=' + m.promotion.toUpperCase() : '';
        // Regras personalizadas: peões podem ir à mesma casa de formas diferentes; nesse caso usa-se a casa de origem.
        if (this.rules && legal.some((o) => o.piece === m.piece && o.to === m.to && o.from !== m.from &&
          o.promotion === m.promotion && (!m.captured || (o.from & 7) === (m.from & 7)))) {
          return sqName(m.from) + (m.captured ? 'x' : '') + sqName(m.to) + promo;
        }
        return (m.captured ? FILES[m.from & 7] + 'x' : '') + sqName(m.to) + promo;
      }
      let s = t.toUpperCase();
      const amb = legal.filter((o) => o.piece === m.piece && o.to === m.to && o.from !== m.from);
      if (amb.length) {
        const sameFile = amb.some((o) => (o.from & 7) === (m.from & 7));
        const sameRank = amb.some((o) => (o.from >> 3) === (m.from >> 3));
        if (!sameFile) s += FILES[m.from & 7];
        else if (!sameRank) s += 8 - (m.from >> 3);
        else s += sqName(m.from);
      }
      if (m.captured) s += 'x';
      return s + sqName(m.to);
    }

    _san(m, legal) {
      let s = this._sanBase(m, legal);
      this._make(m);
      if (this.inCheck()) s += this._legal().length ? '+' : '#';
      this._unmake();
      return s;
    }

    _verbose(m, legal) {
      return {
        color: colorOf(m.piece),
        from: sqName(m.from),
        to: sqName(m.to),
        piece: m.piece.toLowerCase(),
        captured: m.captured ? m.captured.toLowerCase() : undefined,
        promotion: m.promotion || undefined,
        flags: m.flags,
        san: this._san(m, legal),
      };
    }

    /** Lista de lances legais. opts: { square: 'e2', verbose: true } */
    moves(opts = {}) {
      const legal = this._legal();
      let ms = legal;
      if (opts.square) { const s = sqIndex(opts.square); ms = ms.filter((m) => m.from === s); }
      return opts.verbose ? ms.map((m) => this._verbose(m, legal)) : ms.map((m) => this._san(m, legal));
    }

    _find(inp, legal) {
      if (inp && typeof inp === 'object') {
        return legal.find((m) => sqName(m.from) === inp.from && sqName(m.to) === inp.to &&
          (!m.promotion || m.promotion === (inp.promotion || 'q').toLowerCase())) || null;
      }
      const s = String(inp || '').trim().replace(/[+#?!]+$/, '').replace(/0/g, 'O');
      if (!s) return null;
      if (s === 'O-O' || s === 'O-O-O') return legal.find((m) => m.flags === (s === 'O-O' ? 'k' : 'q')) || null;
      // UCI: e2e4 / e7e8q
      let u = /^([a-h][1-8])([a-h][1-8])([qrbnQRBN])?$/.exec(s);
      if (u) {
        const f = legal.find((m) => sqName(m.from) === u[1] && sqName(m.to) === u[2] &&
          (!m.promotion || m.promotion === (u[3] || 'q').toLowerCase()));
        if (f) return f;
      }
      // SAN (tolerante a desambiguação extra ou ausente de "=")
      u = /^([NBRQK])?([a-h])?([1-8])?x?([a-h][1-8])(?:=?([NBRQnbrq]))?$/.exec(s);
      if (!u) return null;
      const [, pc, ff, fr, to, pr] = u;
      const type = pc ? pc.toLowerCase() : 'p';
      const cands = legal.filter((m) => m.piece.toLowerCase() === type && sqName(m.to) === to &&
        (!ff || FILES[m.from & 7] === ff) && (!fr || String(8 - (m.from >> 3)) === fr) &&
        (m.promotion ? m.promotion === (pr || 'q').toLowerCase() : !pr));
      return cands.length === 1 ? cands[0] : null;
    }

    /** Executa um lance (SAN, UCI ou {from,to,promotion}). Retorna o lance detalhado ou null. */
    move(inp) {
      const legal = this._legal();
      const m = this._find(inp, legal);
      if (!m) return null;
      const v = this._verbose(m, legal);
      this._make(m);
      this._keys.push(this._key());
      v.fen = this.fen();
      this._log.push(v);
      return v;
    }

    undo() {
      if (!this._log.length) return null;
      this._unmake();
      this._keys.pop();
      return this._log.pop();
    }

    history(opts = {}) { return opts.verbose ? this._log.slice() : this._log.map((m) => m.san); }

    /* ---------- Estado da partida ---------- */
    isCheckmate() { return this.inCheck() && this._legal().length === 0; }
    isStalemate() { return !this.inCheck() && this._legal().length === 0; }
    isInsufficientMaterial() {
      if (this.rules) {
        // Com regras personalizadas, só há empate por material se restarem apenas os reis e ambos andarem como reis comuns.
        for (const p of this.board) if (p && p.toLowerCase() !== 'k') return false;
        return ['K', 'k'].every((ch) => this.rules[ch].list.length === 1 && this.rules[ch].list[0] === 'k');
      }
      const pcs = [], bishopColors = [];
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (!p) continue;
        const t = p.toLowerCase();
        if (t === 'k') continue;
        if (t === 'b') bishopColors.push(((i >> 3) + (i & 7)) % 2);
        pcs.push(t);
      }
      if (!pcs.length) return true;
      if (pcs.length === 1 && (pcs[0] === 'n' || pcs[0] === 'b')) return true;
      if (pcs.every((t) => t === 'b') && bishopColors.every((x) => x === bishopColors[0])) return true;
      return false;
    }
    isThreefoldRepetition() {
      const k = this._keys[this._keys.length - 1];
      return this._keys.filter((x) => x === k).length >= 3;
    }
    isFiftyMoves() { return this.half >= 100; }
    isDraw() { return this.isStalemate() || this.isInsufficientMaterial() || this.isThreefoldRepetition() || this.isFiftyMoves(); }
    isGameOver() { return this.isCheckmate() || this.isDraw(); }

    /** Resumo textual do estado (em português). */
    status() {
      const side = this.turnColor === 'w' ? 'Brancas' : 'Pretas';
      if (this.isCheckmate()) return { over: true, result: this.turnColor === 'w' ? '0-1' : '1-0', text: `Xeque-mate! ${this.turnColor === 'w' ? 'Pretas' : 'Brancas'} vencem.` };
      if (this.isStalemate()) return { over: true, result: '1/2-1/2', text: 'Empate por afogamento.' };
      if (this.isInsufficientMaterial()) return { over: true, result: '1/2-1/2', text: 'Empate: material insuficiente.' };
      if (this.isThreefoldRepetition()) return { over: true, result: '1/2-1/2', text: 'Empate por repetição tripla.' };
      if (this.isFiftyMoves()) return { over: true, result: '1/2-1/2', text: 'Empate pela regra dos 50 lances.' };
      return { over: false, result: '*', text: this.inCheck() ? `${side} jogam — xeque!` : `${side} jogam.` };
    }

    /** Valida uma posição montada no editor. Retorna null se ok, ou a mensagem de erro. */
    validatePosition() {
      const B = this.board;
      if (B.filter((p) => p === 'K').length !== 1) return 'É preciso exatamente um rei branco.';
      if (B.filter((p) => p === 'k').length !== 1) return 'É preciso exatamente um rei preto.';
      for (let c = 0; c < 8; c++) {
        if (B[c] && B[c].toLowerCase() === 'p') return 'Não pode haver peões na 8ª fileira.';
        if (B[56 + c] && B[56 + c].toLowerCase() === 'p') return 'Não pode haver peões na 1ª fileira.';
      }
      if (this.inCheck(opp(this.turnColor))) return 'O lado que não joga não pode estar em xeque.';
      return null;
    }

    /* ---------- PGN ---------- */
    pgn(opts = {}) {
      const comments = opts.comments || {};
      const d = new Date();
      const h = Object.assign({
        Event: 'Estudo', Site: 'Trilha do Xadrez',
        Date: `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`,
        White: '?', Black: '?', Result: '*',
      }, opts.headers || {});
      if (this.startFen !== START_FEN) { h.SetUp = '1'; h.FEN = this.startFen; }
      const head = Object.entries(h).map(([k, v]) => `[${k} "${String(v).replace(/"/g, "'")}"]`).join('\n');
      const toks = [];
      if (comments[0]) toks.push(`{${comments[0]}}`);
      const sp = this.startFen.split(' ');
      const startColor = sp[1];
      let num = parseInt(sp[5], 10) || 1;
      this._log.forEach((m, idx) => {
        const isWhite = m.color === 'w';
        if (isWhite) toks.push(num + '.');
        else if (idx === 0 || comments[idx]) toks.push(num + '...');
        toks.push(m.san);
        if (!isWhite) num++;
        if (comments[idx + 1]) toks.push(`{${comments[idx + 1]}}`);
      });
      void startColor;
      toks.push(h.Result);
      // quebra de linha a cada ~80 caracteres
      const lines = [];
      let line = '';
      for (const t of toks) {
        if ((line + ' ' + t).trim().length > 80) { lines.push(line.trim()); line = t; }
        else line += ' ' + t;
      }
      if (line.trim()) lines.push(line.trim());
      return head + '\n\n' + lines.join('\n');
    }

    static parsePgn(text) {
      const headers = {};
      let body = String(text || '').replace(/\r/g, '');
      body = body.replace(/^\s*\[(\w+)\s+"([^"]*)"\]\s*$/gm, (_, k, v) => { headers[k] = v; return ''; });
      const moves = [], comments = {};
      let depth = 0, i = 0;
      while (i < body.length) {
        const ch = body[i];
        if (ch === '{') {
          const j = body.indexOf('}', i);
          const c = body.slice(i + 1, j < 0 ? body.length : j).trim();
          if (depth === 0 && c) comments[moves.length] = (comments[moves.length] ? comments[moves.length] + ' ' : '') + c;
          i = j < 0 ? body.length : j + 1;
          continue;
        }
        if (ch === ';') { const j = body.indexOf('\n', i); i = j < 0 ? body.length : j + 1; continue; }
        if (ch === '(') { depth++; i++; continue; }
        if (ch === ')') { depth = Math.max(0, depth - 1); i++; continue; }
        if (/\s/.test(ch)) { i++; continue; }
        let j = i;
        while (j < body.length && !/[\s{}();]/.test(body[j])) j++;
        const tok = body.slice(i, j);
        i = j;
        if (depth > 0) continue;
        if (/^\d+\.+$/.test(tok) || /^\$\d+$/.test(tok) || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok)) continue;
        const t = tok.replace(/^\d+\.+/, '');
        if (t) moves.push(t);
      }
      return { headers, moves, comments };
    }

    /** Carrega PGN. Retorna { ok, headers, moves, comments, error? } */
    loadPgn(text) {
      const p = Chess.parsePgn(text);
      const fen = p.headers.FEN || START_FEN;
      if (!this.load(fen)) return { ok: false, error: 'FEN inválida no PGN.', ...p };
      for (let k = 0; k < p.moves.length; k++) {
        if (!this.move(p.moves[k])) return { ok: false, error: `Lance inválido: ${p.moves[k]} (lance ${k + 1})`, ...p };
      }
      return { ok: true, ...p };
    }
  }

  Chess.START_FEN = START_FEN;
  Chess.sqName = sqName;
  Chess.sqIndex = sqIndex;
  Chess.colorOf = colorOf;
  Chess.isSquare = isSquare;
  Chess.FILES = FILES;
  Chess.PIECE_TYPES = PIECE_TYPES;
  Chess.standardRules = standardRules;
  Chess.cleanRules = cleanRules;
  Chess.isStandardRules = isStandardRules;

  /** FEN rápida a partir de uma sequência de lances. */
  Chess.fenAfter = function (moves, startFen) {
    const g = new Chess(startFen || START_FEN);
    const list = Array.isArray(moves) ? moves : Chess.parsePgn(moves).moves;
    for (const m of list) if (!g.move(m)) throw new Error('Lance inválido na sequência: ' + m);
    return g.fen();
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Chess;
  else global.Chess = Chess;
})(typeof window !== 'undefined' ? window : globalThis);
