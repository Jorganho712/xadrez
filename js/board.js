/* =====================================================================
   Trilha do Xadrez — Componente de tabuleiro
   Clique-para-mover, arrastar-e-soltar (mouse e toque), promoção,
   destaques, setas (botão direito desenha setas/círculos), animação.
   ===================================================================== */
(function (global) {
  'use strict';
  const { sqName } = Chess;

  const DEFAULT_PREFS = { boardTheme: 'madeira', pieceSet: 'geo', coords: true, legalHints: true, lastMove: true, animations: true };

  class Board {
    /**
     * @param {HTMLElement} el
     * @param {object} opts { game, orientation, interactive, movable, onMove, onSquareClick, theme, pieces, coords, drawable }
     */
    constructor(el, opts = {}) {
      this.el = el;
      this.o = Object.assign({ orientation: 'w', interactive: true, movable: 'both', drawable: true }, opts);
      this.game = opts.game || new Chess();
      this.selected = null;
      this.lastMove = null;
      this.arrows = [];        // setas do programa: [from, to, cor]
      this.userArrows = [];    // setas desenhadas pelo usuário
      this.userCircles = [];
      this.marks = {};         // { e4: 'good' | 'bad' | 'hint' | 'focus' }
      this.badge = null;       // { sq, sym, color, title }: bolinha de classificação no canto superior direito da casa
      this.drag = null;
      this.locked = false;
      this._build();
      this.render();
    }

    prefs() {
      const p = Object.assign({}, DEFAULT_PREFS, Board.getPrefs ? Board.getPrefs() : {});
      if (this.o.theme) p.boardTheme = this.o.theme;
      if (this.o.pieces) p.pieceSet = this.o.pieces;
      if (this.o.coords !== undefined) p.coords = this.o.coords;
      return p;
    }

    _build() {
      this.el.classList.add('cb');
      this.el.innerHTML = '<div class="cb-grid"></div><svg class="cb-arrows" viewBox="0 0 8 8" preserveAspectRatio="none"></svg><div class="cb-layer"></div>';
      this.grid = this.el.querySelector('.cb-grid');
      this.svg = this.el.querySelector('.cb-arrows');
      this.layer = this.el.querySelector('.cb-layer');
      this.squares = [];
      for (let d = 0; d < 64; d++) {
        const s = document.createElement('div');
        s.className = 'sq';
        s.dataset.d = d;
        this.grid.appendChild(s);
        this.squares.push(s);
      }
      this._down = this._onDown.bind(this);
      this._move = this._onMove.bind(this);
      this._up = this._onUp.bind(this);
      this.el.addEventListener('pointerdown', this._down);
      this.el.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    destroy() {
      this.el.removeEventListener('pointerdown', this._down);
      window.removeEventListener('pointermove', this._move);
      window.removeEventListener('pointerup', this._up);
      if (this.ghost) this.ghost.remove();
    }

    /* ---------- Coordenadas ---------- */
    idx(d) { return this.o.orientation === 'w' ? d : 63 - d; }
    disp(i) { return this.o.orientation === 'w' ? i : 63 - i; }
    _dispFromPoint(x, y) {
      const r = this.grid.getBoundingClientRect();
      if (x < r.left || y < r.top || x >= r.right || y >= r.bottom) return null;
      const c = Math.floor(((x - r.left) / r.width) * 8);
      const rr = Math.floor(((y - r.top) / r.height) * 8);
      return rr * 8 + c;
    }

    /* ---------- API ---------- */
    setGame(g) { this.game = g; this.selected = null; this.render(); }
    setOrientation(c) { this.o.orientation = c; this.render(); }
    flip() { this.setOrientation(this.o.orientation === 'w' ? 'b' : 'w'); }
    setArrows(list) { this.arrows = list || []; this._drawArrows(); }
    setMarks(m) { this.marks = m || {}; this.render(); }
    /** Bolinha de classificação (Brilhante, Erro…) no canto superior direito da casa `sq`. null remove. */
    setBadge(b) { this.badge = b || null; }
    setLastMove(from, to) { this.lastMove = from ? { from, to } : null; }
    clearUserDrawings() { this.userArrows = []; this.userCircles = []; this._drawArrows(); }
    setInteractive(v) { this.o.interactive = v; if (!v) { this.selected = null; this.render(); } }

    render(opts = {}) {
      const pf = this.prefs();
      const theme = (Pieces.BOARD_THEMES.find((t) => t.id === pf.boardTheme) || Pieces.BOARD_THEMES[0]);
      this.el.style.setProperty('--light', theme.light);
      this.el.style.setProperty('--dark', theme.dark);
      this.el.dataset.board = theme.id;
      this.el.dataset.pieces = pf.pieceSet;
      this.el.classList.toggle('no-anim', !pf.animations);

      const g = this.game, B = g.board;
      const checkIdx = g.inCheck() ? g.kingIndex(g.turnColor) : -1;
      let targets = [];
      if (this.selected != null && pf.legalHints) {
        targets = g.moves({ square: sqName(this.selected), verbose: true }).map((m) => m.to);
      }
      this._targets = this.selected != null ? g.moves({ square: sqName(this.selected), verbose: true }).map((m) => m.to) : [];
      const lm = pf.lastMove ? this.lastMove : null;

      for (let d = 0; d < 64; d++) {
        const i = this.idx(d), name = sqName(i), r = i >> 3, c = i & 7;
        const cls = ['sq', (r + c) % 2 === 0 ? 'light' : 'dark'];
        if (lm && (lm.from === name || lm.to === name)) cls.push('last');
        if (this.selected === i) cls.push('sel');
        if (checkIdx === i) cls.push('check');
        if (this.marks[name]) cls.push('mk-' + this.marks[name]);
        let html = '';
        if (pf.coords) {
          if (d >= 56) html += `<span class="co co-f">${name[0]}</span>`;
          if (d % 8 === 0) html += `<span class="co co-r">${name[1]}</span>`;
        }
        if (B[i]) {
          const hidden = this.drag && this.drag.active && this.drag.from === i ? ' ghosted' : '';
          html += `<div class="pc${hidden}" data-p="${B[i]}">${Pieces.pieceSVG(B[i], pf.pieceSet)}</div>`;
        }
        if (targets.includes(name)) html += `<div class="dot${B[i] ? ' cap' : ''}"></div>`;
        if (this.badge && this.badge.sq === name) {
          const bd = this.badge;
          html += `<span class="rv-badge" title="${String(bd.title || '').replace(/"/g, '&quot;')}" style="--rc:${bd.color}">${bd.sym}</span>`;
        }
        const s = this.squares[d];
        s.className = cls.join(' ');
        s.innerHTML = html;
      }
      this._drawArrows();
      if (opts.animate && pf.animations) this._animate(opts.animate);
    }

    _animate({ from, to }) {
      const dTo = this.disp(Chess.sqIndex(to)), dFrom = this.disp(Chess.sqIndex(from));
      const pc = this.squares[dTo].querySelector('.pc');
      if (!pc) return;
      const dx = ((dFrom & 7) - (dTo & 7)) * 100, dy = ((dFrom >> 3) - (dTo >> 3)) * 100;
      pc.style.transition = 'none';
      pc.style.transform = `translate(${dx}%, ${dy}%)`;
      pc.style.zIndex = 5;
      void pc.offsetWidth;
      pc.style.transition = 'transform .2s cubic-bezier(.3,.7,.3,1)';
      pc.style.transform = '';
      setTimeout(() => { pc.style.zIndex = ''; }, 220);
    }

    /* ---------- Setas ---------- */
    _center(sq) {
      const d = this.disp(Chess.sqIndex(sq));
      return [(d & 7) + 0.5, (d >> 3) + 0.5];
    }
    _drawArrows() {
      const parts = [];
      const all = this.arrows.concat(this.userArrows.map((a) => [a[0], a[1], 'user']));
      for (const [from, to, color] of all) {
        if (!Chess.isSquare(from) || !Chess.isSquare(to)) continue;
        const [x1, y1] = this._center(from), [x2, y2] = this._center(to);
        parts.push(`<polygon class="arrow a-${color || 'main'}" points="${arrowPoly(x1, y1, x2, y2)}"/>`);
      }
      for (const sq of this.userCircles) {
        const [x, y] = this._center(sq);
        parts.push(`<circle class="ring" cx="${x}" cy="${y}" r="0.44"/>`);
      }
      this.svg.innerHTML = parts.join('');
    }

    /* ---------- Interação ---------- */
    _canPick(p) {
      if (!this.o.interactive || this.locked) return false;
      const c = Chess.colorOf(p);
      if (c !== this.game.turnColor) return false;
      return this.o.movable === 'both' || this.o.movable === c;
    }

    _onDown(e) {
      const d = this._dispFromPoint(e.clientX, e.clientY);
      if (d == null) return;
      const i = this.idx(d), name = sqName(i);

      // Botão direito: desenhar
      if (e.button === 2) {
        if (!this.o.drawable) return;
        this.rdrag = { from: name };
        const up = (ev) => {
          window.removeEventListener('pointerup', up);
          const d2 = this._dispFromPoint(ev.clientX, ev.clientY);
          if (d2 == null) return;
          const to = sqName(this.idx(d2));
          if (to === this.rdrag.from) {
            const k = this.userCircles.indexOf(to);
            if (k >= 0) this.userCircles.splice(k, 1); else this.userCircles.push(to);
          } else {
            const k = this.userArrows.findIndex((a) => a[0] === this.rdrag.from && a[1] === to);
            if (k >= 0) this.userArrows.splice(k, 1); else this.userArrows.push([this.rdrag.from, to]);
          }
          this._drawArrows();
        };
        window.addEventListener('pointerup', up);
        return;
      }
      if (e.button > 0) return;
      if (this.userArrows.length || this.userCircles.length) this.clearUserDrawings();

      if (this.o.onSquareClick) { this.o.onSquareClick(name, e); return; }
      if (!this.o.interactive || this.locked) return;

      const p = this.game.board[i];
      if (this.selected != null && this._targets.includes(name)) {
        this._attempt(sqName(this.selected), name);
        return;
      }
      if (p && this._canPick(p)) {
        e.preventDefault();
        this.selected = i;
        this.drag = { from: i, x: e.clientX, y: e.clientY, active: false, pointerId: e.pointerId };
        window.addEventListener('pointermove', this._move);
        window.addEventListener('pointerup', this._up);
        this.render();
      } else if (this.selected != null) {
        this.selected = null;
        this.render();
      }
    }

    _onMove(e) {
      const dr = this.drag;
      if (!dr) return;
      if (!dr.active) {
        if (Math.hypot(e.clientX - dr.x, e.clientY - dr.y) < 5) return;
        dr.active = true;
        const size = this.grid.getBoundingClientRect().width / 8;
        const g = document.createElement('div');
        g.className = 'cb-ghost';
        g.dataset.pieces = this.prefs().pieceSet;
        g.style.width = g.style.height = size + 'px';
        g.innerHTML = Pieces.pieceSVG(this.game.board[dr.from], this.prefs().pieceSet);
        document.body.appendChild(g);
        this.ghost = g;
        this.render();
      }
      if (this.ghost) {
        const s = this.ghost.offsetWidth / 2;
        this.ghost.style.transform = `translate(${e.clientX - s}px, ${e.clientY - s}px)`;
      }
    }

    _onUp(e) {
      window.removeEventListener('pointermove', this._move);
      window.removeEventListener('pointerup', this._up);
      const dr = this.drag;
      this.drag = null;
      if (this.ghost) { this.ghost.remove(); this.ghost = null; }
      if (!dr) return;
      if (!dr.active) return; // foi um clique: mantém a seleção
      const d = this._dispFromPoint(e.clientX, e.clientY);
      const to = d == null ? null : sqName(this.idx(d));
      if (to && to !== sqName(dr.from) && this._targets.includes(to)) this._attempt(sqName(dr.from), to, true);
      else { if (to !== sqName(dr.from)) this.selected = null; this.render(); }
    }

    async _attempt(from, to, dragged) {
      const piece = this.game.board[Chess.sqIndex(from)];
      let promotion;
      // Só pergunta a peça quando o motor oferece promoção nesse lance (no Modo Crazy o peão pode chegar lá por outros caminhos)
      const promotes = !!piece && this.game.moves({ square: from, verbose: true }).some((m) => m.to === to && m.promotion);
      if (promotes) {
        promotion = await this._askPromotion(to, Chess.colorOf(piece));
        if (!promotion) { this.selected = null; this.render(); return; }
      }
      this.selected = null;
      this._lastDragged = !!dragged;
      if (this.o.onMove) this.o.onMove({ from, to, promotion }, { dragged: !!dragged });
      else {
        const mv = this.game.move({ from, to, promotion });
        if (mv) { this.setLastMove(mv.from, mv.to); Sound.play(mv); }
        this.render({ animate: dragged ? null : mv });
      }
    }

    _askPromotion(to, color) {
      return new Promise((resolve) => {
        const d = this.disp(Chess.sqIndex(to));
        const col = d & 7, top = (d >> 3) === 0;
        const pf = this.prefs();
        const box = document.createElement('div');
        box.className = 'cb-promo';
        box.style.left = (col * 12.5) + '%';
        box.style[top ? 'top' : 'bottom'] = '0';
        box.innerHTML = ['q', 'r', 'b', 'n'].map((t) => {
          const ch = color === 'w' ? t.toUpperCase() : t;
          return `<button data-t="${t}" title="${Pieces.NAMES[t]}">${Pieces.pieceSVG(ch, pf.pieceSet)}</button>`;
        }).join('');
        const veil = document.createElement('div');
        veil.className = 'cb-veil';
        const done = (v) => { box.remove(); veil.remove(); resolve(v); };
        veil.addEventListener('pointerdown', (e) => { e.stopPropagation(); done(null); });
        box.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          const b = e.target.closest('button');
          if (b) done(b.dataset.t);
        });
        this.layer.appendChild(veil);
        this.layer.appendChild(box);
      });
    }
  }

  function arrowPoly(x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, px = -uy, py = ux;
    const w = 0.085, hw = 0.24, hl = 0.36;
    const sx = x1 + ux * 0.18, sy = y1 + uy * 0.18;
    const tx = x2 - ux * 0.12, ty = y2 - uy * 0.12;
    const bx = tx - ux * hl, by = ty - uy * hl;
    const pts = [
      [sx + px * w, sy + py * w], [bx + px * w, by + py * w], [bx + px * hw, by + py * hw], [tx, ty],
      [bx - px * hw, by - py * hw], [bx - px * w, by - py * w], [sx - px * w, sy - py * w],
    ];
    return pts.map((p) => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(' ');
  }

  /** Mini tabuleiro estático (miniaturas). */
  Board.mini = function (el, fen, opts = {}) {
    const b = new Board(el, Object.assign({ game: new Chess(fen), interactive: false, drawable: false, coords: false }, opts));
    el.classList.add('cb-mini');
    return b;
  };

  global.Board = Board;
})(window);
