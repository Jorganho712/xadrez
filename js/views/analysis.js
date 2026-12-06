/* Trilha do Xadrez — Tabuleiro de análise (jogar, anotar, editar, motor, PGN/FEN) */
(function () {
  'use strict';
  const { $, $$, esc, icon } = U;
  const ORDER = ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p'];

  App.views.analysis = {
    render(el) {
      const st = Store.get();
      const A = Object.assign({ startFen: Chess.START_FEN, moves: [], ply: 0, comments: {}, noteId: null, title: '', orientation: null }, st.analysis || {});
      A.ai = Object.assign({ on: false, color: 'b', level: 2 }, A.ai || {});
      A.ai.on = false;
      let tab = App.state.boardTab || 'lances';
      App.state.boardTab = null;
      let game, board, editGame = null, editPiece = 'P', thinking = false, suggestion = null;
      let reviewRun = null, rvDepth = 'padrao', destroyed = false;

      const persist = U.debounce(() => { st.analysis = { startFen: A.startFen, moves: A.moves, ply: A.ply, comments: A.comments, noteId: A.noteId, title: A.title, orientation: A.orientation, ai: { color: A.ai.color, level: A.ai.level }, review: A.review || null }; Store.save(); }, 400);

      /** A revisão salva ainda corresponde à partida do tabuleiro? */
      const reviewOk = () => {
        const r = A.review;
        if (!r || !r.sans || !r.sans.length || r.sans.length > A.moves.length) return false;
        if (r.startFen !== new Chess(A.startFen).fen()) return false;
        return r.sans.every((s, i) => s === A.moves[i]);
      };
      const reviewAt = (ply) => (ply > 0 && reviewOk() && ply <= A.review.moves.length ? A.review.moves[ply - 1] : null);

      el.innerHTML = `
        <div class="page-head"><div><h1>Tabuleiro</h1><p class="muted">Analise posições, jogue contra o computador, monte posições e salve tudo no seu caderno.</p></div>
          <div class="row"><button class="btn primary" data-a="save">${icon('save')}<span>Salvar no caderno</span></button></div></div>
        <div class="an-grid">
          <div class="an-board-col">
            <div class="an-status"><span data-status></span><span class="eval-pill hidden" data-eval></span></div>
            <div class="board-el"></div>
            <div class="an-controls">
              <button class="icon-btn" data-a="first" title="Início">${icon('first')}</button>
              <button class="icon-btn" data-a="prev" title="Voltar (←)">${icon('left')}</button>
              <button class="icon-btn" data-a="next" title="Avançar (→)">${icon('right')}</button>
              <button class="icon-btn" data-a="last" title="Fim">${icon('last')}</button>
              <button class="icon-btn" data-a="flip" title="Girar">${icon('flip')}</button>
              <button class="icon-btn" data-a="undo" title="Desfazer último lance">${icon('undo')}</button>
              <button class="icon-btn" data-a="new" title="Nova partida">${icon('reset')}</button>
            </div>
            <p class="muted small" style="text-align:center;margin-top:10px">Dica: botão direito desenha setas e círculos no tabuleiro.</p>
          </div>
          <div class="card">
            <div class="tabs">
              <button data-tab="lances">${icon('book')}Lances</button>
              <button data-tab="revisao">${icon('search')}Revisão</button>
              <button data-tab="ia">${icon('cpu')}Computador</button>
              <button data-tab="editor">${icon('edit')}Editor</button>
              <button data-tab="io">${icon('download')}FEN / PGN</button>
            </div>
            <div data-panel></div>
          </div>
        </div>`;

      const panel = $('[data-panel]', el);
      const rebuild = () => {
        game = new Chess(A.startFen);
        for (let i = 0; i < A.ply; i++) if (!game.move(A.moves[i])) { A.moves = A.moves.slice(0, i); A.ply = i; break; }
        return game;
      };
      rebuild();
      board = new Board($('.board-el', el), { game, orientation: A.orientation || 'w', onMove: (mv, info) => userMove(mv, info) });

      function refreshBoard(anim) {
        const lm = game.history({ verbose: true }).slice(-1)[0];
        board.setLastMove(lm ? lm.from : null, lm ? lm.to : null);
        board.setGame(game);
        const rv = tab !== 'editor' ? reviewAt(A.ply) : null;
        const rvArrow = rv && rv.best && !rv.isBest && rv.cls !== 'book' ? [[rv.best.from, rv.best.to, 'green']] : [];
        board.setArrows(suggestion ? [[suggestion.from, suggestion.to, 'blue']] : rvArrow);
        drawReviewBadge(rv);
        board.render({ animate: anim });
        const s = game.status();
        $('[data-status]', el).textContent = (A.title ? A.title + ' · ' : '') + s.text;
        const ev = $('[data-eval]', el);
        ev.classList.toggle('hidden', !suggestion);
        if (suggestion) ev.textContent = suggestion.label;
        if (tab === 'lances') renderMoves();
        if (tab === 'revisao') renderReview();
      }

      /** Bolinha da classificação no canto superior direito da casa de destino (como no Game Review). */
      function drawReviewBadge(rv) {
        if (!rv) { board.setBadge(null); return; }
        const C = Review.CLASSES[rv.cls];
        board.setBadge({ sq: rv.to, sym: C.sym, color: C.color, title: `${C.name} (${C.en})` });
      }

      function goto(ply) {
        if (tab === 'editor') return;
        A.ply = Math.max(0, Math.min(A.moves.length, ply));
        suggestion = null;
        rebuild();
        refreshBoard();
        persist();
      }

      function userMove(mv, info = {}) {
        if (tab === 'editor' || thinking) return;
        if (A.ai.on && game.turn() === A.ai.color) return;
        const r = game.move(mv);
        if (!r) return;
        if (A.ply < A.moves.length) {
          A.moves = A.moves.slice(0, A.ply);
          Object.keys(A.comments).forEach((k) => { if (Number(k) > A.ply) delete A.comments[k]; });
        }
        A.moves.push(r.san);
        A.ply++;
        suggestion = null;
        Sound.play(r);
        refreshBoard(info.dragged ? null : r);
        persist();
        if (A.ai.on) aiTurn();
      }

      async function aiTurn() {
        if (!A.ai.on || game.isGameOver()) return gameEnd();
        if (game.turn() !== A.ai.color) return;
        thinking = true;
        board.locked = true;
        if (tab === 'ia') renderPanel();
        const best = await TrilhaAI.think(game, A.ai.level);
        thinking = false;
        board.locked = false;
        if (!best || !A.ai.on) { if (tab === 'ia') renderPanel(); return; }
        const r = game.move(best);
        A.moves = A.moves.slice(0, A.ply);
        A.moves.push(r.san);
        A.ply++;
        Sound.play(r);
        refreshBoard(r);
        persist();
        if (tab === 'ia') renderPanel();
        gameEnd();
      }

      function gameEnd() {
        if (!A.ai.on || !game.isGameOver()) return;
        const s = game.status();
        const userWon = game.isCheckmate() && game.turn() === A.ai.color;
        if (userWon) {
          Store.get().profile.aiWins++;
          const res = Store.addXP(10 + A.ai.level * 5);
          U.confetti();
          U.toast(`🏆 Você venceu o computador! +${10 + A.ai.level * 5} XP`, 'gold', 3500);
          App.announce(res);
        } else U.toast(s.text, 'info', 3000);
        A.ai.on = false;
        if (tab === 'ia') renderPanel();
      }

      /* ----- Painéis ----- */
      function renderMoves() {
        const hist = game.history({ verbose: true });
        const full = new Chess(A.startFen);
        const items = A.moves.map((san) => full.move(san));
        let html = '';
        const startBlack = A.startFen.split(' ')[1] === 'b';
        let num = parseInt(A.startFen.split(' ')[5], 10) || 1;
        let i = 0;
        const labels = [];
        if (startBlack && items.length) { html += `<span class="num">${num}.</span><span class="muted" style="padding:5px 8px">…</span>`; }
        for (; i < items.length; i++) {
          const m = items[i];
          labels[i] = m.color === 'w' ? `${num}.` : `${num}…`;
          if (m.color === 'w') html += `<span class="num">${num}.</span>`;
          const rv = reviewAt(i + 1);
          const rvIc = rv ? `<i class="rv-ic sm" style="--rc:${Review.CLASSES[rv.cls].color}" title="${esc(Review.CLASSES[rv.cls].name)}">${Review.CLASSES[rv.cls].sym}</i>` : '';
          html += `<button data-ply="${i + 1}" class="${i + 1 === A.ply ? 'cur' : ''} ${A.comments[i + 1] ? 'has-note' : ''}">${rvIc}${esc(m.san)}</button>`;
          if (m.color === 'b') num++;
        }
        void hist;
        if (!items.length) html = '<div class="empty-ml">Faça lances no tabuleiro para começar a análise.</div>';
        const cmtLabel = A.ply ? `Comentário após ${labels[A.ply - 1]} ${esc(A.moves[A.ply - 1])}` : 'Comentário da posição inicial';
        panel.innerHTML = `
          <div class="movelist">${html}</div>
          <label class="field" style="margin-top:14px"><span>${cmtLabel}</span>
            <textarea class="input" data-cmt rows="3" placeholder="Ideias, planos, erros, alternativas…">${esc(A.comments[A.ply] || '')}</textarea></label>
          <div class="row">
            <button class="btn ghost sm" data-p="copy-pgn">${icon('copy')}<span>Copiar PGN</span></button>
            <button class="btn ghost sm" data-p="copy-fen">${icon('copy')}<span>Copiar FEN</span></button>
            ${A.noteId ? `<span class="tag on">${icon('link')} ligado a um item do caderno</span>` : ''}
          </div>`;
        $$('[data-ply]', panel).forEach((b) => b.onclick = () => goto(Number(b.dataset.ply)));
        const cur = $('.cur', panel);
        if (cur) cur.scrollIntoView({ block: 'nearest' });
        $('[data-cmt]', panel).oninput = (e) => {
          const v = e.target.value.trim();
          if (v) A.comments[A.ply] = e.target.value; else delete A.comments[A.ply];
          const btn = $(`[data-ply="${A.ply}"]`, panel);
          if (btn) btn.classList.toggle('has-note', !!v);
          persist();
        };
        $('[data-p="copy-pgn"]', panel).onclick = () => U.copy(pgnText());
        $('[data-p="copy-fen"]', panel).onclick = () => U.copy(game.fen());
      }

      function pgnText() {
        const g = new Chess(A.startFen);
        A.moves.forEach((m) => g.move(m));
        const res = g.status();
        return g.pgn({ comments: A.comments, headers: { Event: A.title || 'Análise', Result: res.over ? res.result : '*' } });
      }

      function renderIA() {
        const lv = TrilhaAI.LEVELS;
        panel.innerHTML = `
          <h3>${icon('sparkle')} Sugestão do motor</h3>
          <p class="muted small">Um motor simples e didático: ótimo para ideias, mas não é infalível.</p>
          <div class="row"><button class="btn ghost" data-p="suggest" ${thinking ? 'disabled' : ''}>${icon('bulb')}<span>Sugerir lance</span></button>
          ${suggestion ? `<span class="eval-pill">${esc(suggestion.san)} · ${esc(suggestion.label)}</span>` : ''}</div>
          <hr style="border:0;border-top:2px solid var(--border);margin:18px 0">
          <h3>${icon('cpu')} Jogar contra o computador</h3>
          <label class="field"><span>Você joga de</span>
            <div class="seg" data-p="color"><button data-v="b" class="${A.ai.color === 'b' ? 'on' : ''}">Brancas</button><button data-v="w" class="${A.ai.color === 'w' ? 'on' : ''}">Pretas</button></div></label>
          <label class="field"><span>Nível</span>
            <div class="seg" data-p="level">${Object.entries(lv).map(([k, v]) => `<button data-v="${k}" class="${Number(k) === A.ai.level ? 'on' : ''}">${k} · ${v.name}</button>`).join('')}</div></label>
          <div class="row">
            ${A.ai.on
              ? `<button class="btn danger" data-p="stop">Parar</button>${thinking ? '<span class="stat-chip"><span class="thinking"><i></i><i></i><i></i></span> pensando…</span>' : '<span class="muted">Sua vez!</span>'}`
              : `<button class="btn primary" data-p="play">${icon('play')}<span>Jogar desta posição</span></button><button class="btn ghost" data-p="play-new">Nova partida</button>`}
          </div>`;
        $('[data-p="suggest"]', panel).onclick = async () => {
          thinking = true; renderIA();
          const r = await TrilhaAI.think(game, 4);
          thinking = false;
          if (r) {
            const pov = game.turn() === 'w' ? 1 : -1;
            const label = r.mate ? `#${r.mate * pov > 0 ? '' : '-'}${Math.abs(r.mate)}` : `${(r.score * pov / 100 >= 0 ? '+' : '')}${(r.score * pov / 100).toFixed(2)}`;
            suggestion = { from: r.from, to: r.to, san: r.san, label };
          }
          refreshBoard();
          renderIA();
        };
        $$('[data-p="color"] button', panel).forEach((b) => b.onclick = () => { A.ai.color = b.dataset.v; persist(); renderIA(); });
        $$('[data-p="level"] button', panel).forEach((b) => b.onclick = () => { A.ai.level = Number(b.dataset.v); persist(); renderIA(); });
        const start = (fresh) => {
          if (fresh) { A.startFen = Chess.START_FEN; A.moves = []; A.ply = 0; A.comments = {}; A.noteId = null; A.title = ''; rebuild(); }
          else if (A.ply < A.moves.length) { A.moves = A.moves.slice(0, A.ply); }
          if (game.isGameOver()) return U.toast('A partida nesta posição já terminou.', 'bad');
          A.ai.on = true;
          A.orientation = A.ai.color === 'b' ? 'w' : 'b';
          board.setOrientation(A.orientation);
          suggestion = null;
          refreshBoard();
          renderIA();
          aiTurn();
        };
        const p = $('[data-p="play"]', panel); if (p) p.onclick = () => start(false);
        const pn = $('[data-p="play-new"]', panel); if (pn) pn.onclick = () => start(true);
        const sp = $('[data-p="stop"]', panel); if (sp) sp.onclick = () => { A.ai.on = false; renderIA(); };
      }

      function renderEditor() {
        if (!editGame) editGame = new Chess(game.fen());
        const pf = Store.get().settings.pieceSet;
        const pal = ORDER.map((p) => `<button data-pc="${p}" class="${editPiece === p ? 'on' : ''}" title="${Pieces.NAMES[p.toLowerCase()]} ${p === p.toUpperCase() ? 'branco' : 'preto'}">${Pieces.pieceSVG(p, pf)}</button>`);
        pal.splice(6, 0, `<button data-pc="x" class="trash ${editPiece === 'x' ? 'on' : ''}" title="Apagar">${icon('trash')}</button>`);
        const C = editGame.castling;
        panel.innerHTML = `
          <p class="muted small">Escolha uma peça e clique nas casas. Clique numa peça igual para removê-la.</p>
          <div class="palette" data-dk="${pf}">${pal.join('')}<span></span></div>
          <label class="field" style="margin-top:14px"><span>Quem joga</span>
            <div class="seg" data-p="turn"><button data-v="w" class="${editGame.turnColor === 'w' ? 'on' : ''}">Brancas</button><button data-v="b" class="${editGame.turnColor === 'b' ? 'on' : ''}">Pretas</button></div></label>
          <label class="field"><span>Roques possíveis</span><div class="row">
            ${[['K', 'O-O brancas'], ['Q', 'O-O-O brancas'], ['k', 'O-O pretas'], ['q', 'O-O-O pretas']].map(([k, l]) => `<label class="tag"><input type="checkbox" data-c="${k}" ${C[k] ? 'checked' : ''}> ${l}</label>`).join('')}
          </div></label>
          <div class="row">
            <button class="btn ghost sm" data-p="startpos">Posição inicial</button>
            <button class="btn ghost sm" data-p="clear">Limpar</button>
            <button class="btn primary sm" data-p="apply">${icon('check')}<span>Usar esta posição</span></button>
          </div>`;
        $$('[data-pc]', panel).forEach((b) => b.onclick = () => { editPiece = b.dataset.pc; renderEditor(); });
        $$('[data-p="turn"] button', panel).forEach((b) => b.onclick = () => { editGame.turnColor = b.dataset.v; editGame.ep = -1; renderEditor(); });
        $$('[data-c]', panel).forEach((c) => c.onchange = () => { editGame.castling[c.dataset.c] = c.checked; editGame._fixCastling(); renderEditor(); });
        $('[data-p="startpos"]', panel).onclick = () => { editGame.load(Chess.START_FEN); board.setGame(editGame); renderEditor(); };
        $('[data-p="clear"]', panel).onclick = () => { editGame.clear(); board.setGame(editGame); renderEditor(); };
        $('[data-p="apply"]', panel).onclick = () => {
          editGame._fixCastling();
          editGame.ep = -1;
          const errMsg = editGame.validatePosition();
          if (errMsg) return U.toast(errMsg, 'bad', 3200);
          A.startFen = editGame.fen(); A.moves = []; A.ply = 0; A.comments = {}; A.noteId = null; A.title = '';
          editGame = null;
          rebuild();
          setTab('lances');
          persist();
          U.toast('Posição carregada no tabuleiro', 'ok');
        };
        board.setGame(editGame);
      }

      function renderIO() {
        panel.innerHTML = `
          <label class="field"><span>FEN da posição atual</span>
            <div class="row" style="flex-wrap:nowrap"><input class="input mono" data-p="fen" value="${esc(game.fen())}"><button class="btn ghost sm" data-p="load-fen">Carregar</button></div></label>
          <label class="field"><span>PGN (cole uma partida para importar)</span>
            <textarea class="input mono" data-p="pgn" rows="9">${esc(A.moves.length ? pgnText() : '')}</textarea></label>
          <div class="row">
            <button class="btn ghost sm" data-p="load-pgn">${icon('upload')}<span>Importar PGN</span></button>
            <button class="btn ghost sm" data-p="file">${icon('upload')}<span>Abrir arquivo .pgn</span></button>
            <button class="btn ghost sm" data-p="dl">${icon('download')}<span>Baixar PGN</span></button>
          </div>`;
        $('[data-p="load-fen"]', panel).onclick = () => {
          const f = $('[data-p="fen"]', panel).value.trim();
          const t = new Chess();
          if (!t.load(f) || t.validatePosition()) return U.toast('FEN inválida: ' + (t.validatePosition() || 'formato incorreto'), 'bad', 3200);
          A.startFen = t.fen(); A.moves = []; A.ply = 0; A.comments = {}; A.noteId = null; A.title = '';
          goto(0);
          U.toast('Posição carregada', 'ok');
        };
        const loadPgn = (text) => {
          const t = new Chess();
          const r = t.loadPgn(text);
          if (!r.ok && !r.moves.length) return U.toast(r.error || 'PGN inválido', 'bad', 3200);
          if (!r.ok) U.toast(r.error + ' — importado até aí.', 'bad', 3500);
          A.startFen = r.headers.FEN || Chess.START_FEN;
          A.moves = t.history();
          A.ply = A.moves.length;
          A.comments = r.comments || {};
          A.noteId = null;
          A.title = [r.headers.White, r.headers.Black].filter((x) => x && x !== '?').join(' × ') || r.headers.Event || '';
          goto(A.ply);
          setTab('lances');
          U.toast(`PGN importado: ${A.moves.length} lances`, 'ok');
        };
        $('[data-p="load-pgn"]', panel).onclick = () => loadPgn($('[data-p="pgn"]', panel).value);
        $('[data-p="file"]', panel).onclick = async () => { const f = await U.pickFile('.pgn,.txt'); if (f) loadPgn(f.text.split(/\n\s*\n(?=\[Event)/)[0]); };
        $('[data-p="dl"]', panel).onclick = () => U.download((A.title || 'analise').replace(/[^\w\- ]+/g, '') + '.pgn', pgnText(), 'application/x-chess-pgn');
      }

      function renderPanel() {
        $$('.tabs button', el).forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
        if (tab !== 'editor' && editGame) { editGame = null; board.setGame(game); }
        if (tab === 'editor') { board.setBadge(null); board.setArrows([]); }
        board.o.onSquareClick = tab === 'editor' ? editClick : null;
        board.o.drawable = tab !== 'editor';
        if (tab === 'lances') renderMoves();
        else if (tab === 'revisao') renderReview();
        else if (tab === 'ia') renderIA();
        else if (tab === 'editor') renderEditor();
        else renderIO();
      }
      function setTab(t) { tab = t; renderPanel(); if (t === 'lances' || t === 'revisao') refreshBoard(); }

      /* ----- Revisão da partida (estilo Game Review) ----- */
      function moveLabel(i) {
        const parts = A.startFen.split(' ');
        const startBlack = parts[1] === 'b';
        const n = (parseInt(parts[5], 10) || 1) + Math.floor((i + (startBlack ? 1 : 0)) / 2);
        return (i + (startBlack ? 1 : 0)) % 2 === 0 ? `${n}.` : `${n}…`;
      }
      const pct = (x) => `${Math.round(x * 100)}%`;

      function graphSVG(rep) {
        const W = 600, H = 120, ev = rep.evals, n = Math.max(1, ev.length - 1);
        const pts = ev.map((e, i) => [(i / n) * W, (1 - e.ep) * H]);
        const path = pts.map((p) => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
        const marks = rep.moves.filter((m) => ['brilliant', 'great', 'miss', 'mistake', 'blunder', 'inaccuracy'].includes(m.cls))
          .map((m) => `<circle cx="${pts[m.ply][0].toFixed(1)}" cy="${pts[m.ply][1].toFixed(1)}" r="4.5" fill="${Review.CLASSES[m.cls].color}" stroke="#fff" stroke-width="1.2"><title>${esc(moveLabel(m.ply - 1) + ' ' + m.san)} · ${esc(Review.CLASSES[m.cls].name)}</title></circle>`).join('');
        const cx = ((Math.min(A.ply, n) / n) * W).toFixed(1);
        return `<svg class="rv-graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de avaliação">
          <rect width="${W}" height="${H}" fill="#3a3936"/>
          <path d="M0 ${H} ${path} L${W} ${H} Z" fill="#f2f1ee"/>
          <line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#8b8a86" stroke-width="1" stroke-dasharray="3 4"/>
          <line x1="${cx}" x2="${cx}" y1="0" y2="${H}" stroke="var(--primary)" stroke-width="2"/>
          ${marks}</svg>`;
      }

      function currentCard(rep) {
        if (!A.ply) return `<p class="muted small" style="margin:0">Posição inicial. Navegue pelos lances (← →) ou clique no gráfico para ver a classificação de cada um.</p>`;
        const m = rep.moves[A.ply - 1];
        if (!m) return `<p class="muted small" style="margin:0">Este lance foi feito depois da revisão. Revise de novo para classificá-lo.</p>`;
        const C = Review.CLASSES[m.cls];
        const lines = [];
        if (m.cls !== 'book') lines.push(`Pontos esperados (estimativa): ${pct(m.epBest)} com o melhor lance → ${pct(m.epMove)} depois deste lance · perda de <b>${m.loss.toFixed(2)}</b>`);
        if (m.best && !m.isBest && m.cls !== 'book') lines.push(`Melhor lance do motor: <b>${esc(m.best.san)}</b>${m.pv.length ? ` — linha: <span class="mono">${esc(m.pv.join(' '))}</span>` : ''}`);
        else if (m.isBest && m.cls !== 'book') lines.push('Foi exatamente o lance que o motor escolheria.');
        m.notes.forEach((t) => lines.push(esc(t)));
        return `<div class="rv-cur-head"><span class="rv-ic lg" style="--rc:${C.color}">${C.sym}</span>
            <div><b>${esc(moveLabel(m.ply - 1))} ${esc(m.san)}</b> é <b style="color:${C.color}">${esc(C.name.toLowerCase())}</b> <span class="muted small">(${C.en})</span>
            <div class="muted small">${esc(C.desc)}</div></div></div>
          ${lines.length ? `<ul class="rv-lines">${lines.map((l) => `<li>${l}</li>`).join('')}</ul>` : ''}`;
      }

      function renderReview() {
        if (!A.moves.length) {
          panel.innerHTML = `<div class="empty"><div class="big">🔍</div><p>Jogue no tabuleiro ou importe uma partida (aba <b>FEN / PGN</b>) para revisá-la.</p></div>`;
          return;
        }
        if (reviewRun) {
          panel.innerHTML = `<h3>${icon('cpu')} Revisando a partida…</h3>
            <div class="progress"><i data-rv-bar style="width:${Math.round(reviewRun.p * 100)}%"></i></div>
            <p class="muted small" data-rv-txt style="margin-top:8px">${esc(reviewRun.txt)}</p>
            <button class="btn ghost sm" data-rv="cancel">Cancelar</button>`;
          $('[data-rv="cancel"]', panel).onclick = () => { reviewRun.cancel.stop = true; reviewRun = null; renderReview(); };
          return;
        }
        if (!reviewOk()) {
          panel.innerHTML = `
            <h3>${icon('search')} Revisão da partida</h3>
            <p class="muted small">Classifica cada lance como no Game Review do Chess.com (Brilhante, Ótimo, Melhor, Excelente, Bom, Teoria, Imprecisão, Erro, Oportunidade perdida e Erro grave). Também mostra o gráfico de avaliação, a precisão de cada lado, o desempenho por fase e os momentos decisivos.</p>
            ${A.review ? '<p class="small"><b>Os lances mudaram desde a última revisão.</b> Revise de novo.</p>' : ''}
            <label class="field"><span>Profundidade do motor</span><div class="seg" data-rv-depth>
              ${Object.entries(Review.DEPTHS).map(([k, d]) => `<button data-v="${k}" class="${rvDepth === k ? 'on' : ''}">${d.name}</button>`).join('')}</div></label>
            <button class="btn primary" data-rv="run">${icon('sparkle')}<span>Revisar ${A.moves.length} lances</span></button>
            <div class="rv-disclaimer">${icon('info')}<span>As <b>faixas de Expected Points</b> usadas aqui são as documentadas pelo Chess.com. Já o modelo de pontos esperados do Chess.com, a precisão <b>CAPS2</b> e os critérios exatos de Brilhante, Ótimo e Oportunidade perdida <b>não são públicos</b>. A Trilha os estima com o próprio motor, bem mais fraco que o Stockfish. <b>Não é uma classificação oficial.</b> <a href="#/guia">Saiba mais no Guia</a>.</span></div>`;
          $$('[data-rv-depth] button', panel).forEach((b) => b.onclick = () => { rvDepth = b.dataset.v; renderReview(); });
          $('[data-rv="run"]', panel).onclick = () => startReview();
          return;
        }
        const rep = A.review, W = rep.summary.w, B = rep.summary.b;
        const accBox = (s, label, cls) => `<div class="rv-player ${cls}"><small>${label}</small><b>${s.accuracy == null ? '—' : s.accuracy.toFixed(1)}</b><span>precisão estimada</span></div>`;
        const keys = rep.moves.filter((m) => ['brilliant', 'great', 'miss', 'mistake', 'blunder'].includes(m.cls));
        const lb = rep.lastBook ? rep.moves[rep.lastBook - 1] : null;
        const phaseCell = (v) => { const l = Review.phaseLabel(v); return `<td><span class="rv-phase ${l.c}">${l.t}</span>${v == null ? '' : ` <small class="muted">${v.toFixed(0)}</small>`}</td>`; };
        panel.innerHTML = `
          <div class="rv-head">${accBox(W, 'Brancas', 'w')}<div class="rv-vs">${esc(rep.result.over ? rep.result.result : '')}</div>${accBox(B, 'Pretas', 'b')}</div>
          <div class="rv-graph-wrap" title="Clique para ir até o lance">${graphSVG(rep)}</div>
          <div class="rv-cur">${currentCard(rep)}</div>
          <div class="row" style="margin:10px 0 4px">
            <button class="btn ghost sm" data-rv="prev-key">${icon('left')}<span>Momento anterior</span></button>
            <button class="btn ghost sm" data-rv="next-key"><span>Próximo momento</span>${icon('right')}</button>
          </div>
          <details class="rv-sec" open><summary>Classificações</summary>
            <table class="rv-table"><thead><tr><th></th><th>Brancas</th><th>Pretas</th></tr></thead><tbody>
            ${Review.ORDER.map((k) => { const C = Review.CLASSES[k]; return `<tr><td><span class="rv-ic sm" style="--rc:${C.color}">${C.sym}</span> ${esc(C.name)} <small class="muted">${C.en}</small></td><td>${W.counts[k]}</td><td>${B.counts[k]}</td></tr>`; }).join('')}
            </tbody></table></details>
          <details class="rv-sec" open><summary>Desempenho por fase</summary>
            <table class="rv-table"><thead><tr><th></th><th>Brancas</th><th>Pretas</th></tr></thead><tbody>
            ${Object.entries(Review.PHASES).map(([k, n]) => `<tr><td>${n}</td>${phaseCell(W.phases[k])}${phaseCell(B.phases[k])}</tr>`).join('')}
            </tbody></table></details>
          <details class="rv-sec" open><summary>Momentos-chave (${keys.length + (lb ? 1 : 0)})</summary>
            <div class="rv-keys">
              ${lb ? `<button data-ply="${lb.ply}"><span class="rv-ic sm" style="--rc:${Review.CLASSES.book.color}">📖</span><span>${esc(moveLabel(lb.ply - 1))} ${esc(lb.san)}</span><small>último lance de teoria</small></button>` : ''}
              ${keys.map((m) => `<button data-ply="${m.ply}"><span class="rv-ic sm" style="--rc:${Review.CLASSES[m.cls].color}">${Review.CLASSES[m.cls].sym}</span><span>${esc(moveLabel(m.ply - 1))} ${esc(m.san)}</span><small>${esc(Review.CLASSES[m.cls].name)}${m.best && !m.isBest ? ` · melhor: ${esc(m.best.san)}` : ''}</small></button>`).join('') || '<p class="muted small">Nenhum lance especial ou erro relevante. Partida limpa!</p>'}
            </div></details>
          <div class="rv-disclaimer">${icon('info')}<span><b>Game Rating:</b> o Chess.com estima “a que rating você jogou” com um modelo próprio, que não é público. Por isso a Trilha não mostra esse número. Precisão e pontos esperados aqui são <b>estimativas</b> (curva aberta do Lichess e motor da Trilha, profundidade ${esc(Review.DEPTHS[rep.depth] ? Review.DEPTHS[rep.depth].name : rep.depth)}), não números oficiais do Chess.com. <a href="#/guia">Como funciona?</a></span></div>
          <div class="row" style="margin-top:12px">
            <button class="btn ghost sm" data-rv="comments">${icon('edit')}<span>Gravar como comentários</span></button>
            <button class="btn ghost sm" data-rv="redo">${icon('reset')}<span>Revisar de novo</span></button>
          </div>`;
        const svg = $('.rv-graph', panel);
        svg.onclick = (e) => { const r = svg.getBoundingClientRect(); goto(Math.round(((e.clientX - r.left) / r.width) * (rep.evals.length - 1))); };
        $$('[data-ply]', panel).forEach((b) => b.onclick = () => goto(Number(b.dataset.ply)));
        const keyPlies = keys.map((m) => m.ply);
        $('[data-rv="prev-key"]', panel).onclick = () => { const p = keyPlies.filter((x) => x < A.ply).pop(); if (p) goto(p); else U.toast('Não há momento-chave antes deste lance.', 'info'); };
        $('[data-rv="next-key"]', panel).onclick = () => { const p = keyPlies.find((x) => x > A.ply); if (p) goto(p); else U.toast('Não há mais momentos-chave.', 'info'); };
        $('[data-rv="redo"]', panel).onclick = () => { A.review = null; persist(); refreshBoard(); };
        $('[data-rv="comments"]', panel).onclick = () => {
          let n = 0;
          rep.moves.forEach((m) => {
            if (!['brilliant', 'great', 'inaccuracy', 'mistake', 'miss', 'blunder'].includes(m.cls)) return;
            const C = Review.CLASSES[m.cls];
            const prev = A.comments[m.ply] || '';
            if (prev.includes('[Revisão]')) return;
            const best = m.best && !m.isBest ? ` Melhor: ${m.best.san}${m.pv.length > 1 ? ` (${m.pv.join(' ')})` : ''}.` : '';
            A.comments[m.ply] = (prev ? prev.trim() + '\n' : '') + `[Revisão] ${C.sym} ${C.name}.${best}`;
            n++;
          });
          persist();
          U.toast(n ? `${n} comentário(s) adicionados — salve no caderno para guardar.` : 'Os comentários da revisão já estavam gravados.', 'ok', 3200);
        };
        const cur = $('.rv-keys [data-ply="' + A.ply + '"]', panel);
        if (cur) cur.classList.add('on');
      }

      async function startReview() {
        const cancel = { stop: false };
        reviewRun = { cancel, p: 0, txt: 'Preparando…' };
        renderReview();
        let rep = null;
        try {
          rep = await Review.analyse(A.startFen, A.moves.slice(), {
            depth: rvDepth, cancel,
            onProgress: (p, txt) => {
              if (!reviewRun || reviewRun.cancel !== cancel) return;
              reviewRun.p = p; reviewRun.txt = txt;
              const bar = panel.querySelector('[data-rv-bar]'), t = panel.querySelector('[data-rv-txt]');
              if (bar) bar.style.width = Math.round(p * 100) + '%';
              if (t) t.textContent = txt;
            },
          });
        } catch (e) { console.error(e); U.toast('Não foi possível revisar: ' + e.message, 'bad', 3500); }
        if (cancel.stop || destroyed) return;
        reviewRun = null;
        if (rep) {
          A.review = rep;
          persist();
          const res = Store.addXP(5);
          U.toast('Revisão pronta! +5 XP', 'ok');
          App.announce(res);
        }
        if (tab === 'revisao') renderReview();
        refreshBoard();
      }

      function editClick(sq) {
        const i = Chess.sqIndex(sq);
        if (editPiece === 'x' || editGame.board[i] === editPiece) editGame.board[i] = null;
        else {
          if (editPiece.toLowerCase() === 'k') { const k = editGame.board.indexOf(editPiece); if (k >= 0) editGame.board[k] = null; }
          editGame.board[i] = editPiece;
        }
        editGame._fixCastling();
        board.render();
      }

      $$('.tabs button', el).forEach((b) => b.onclick = () => setTab(b.dataset.tab));

      $('[data-a="first"]', el).onclick = () => goto(0);
      $('[data-a="prev"]', el).onclick = () => goto(A.ply - 1);
      $('[data-a="next"]', el).onclick = () => goto(A.ply + 1);
      $('[data-a="last"]', el).onclick = () => goto(A.moves.length);
      $('[data-a="flip"]', el).onclick = () => { board.flip(); A.orientation = board.o.orientation; persist(); };
      $('[data-a="undo"]', el).onclick = () => {
        if (!A.moves.length) return;
        A.moves.pop(); delete A.comments[A.moves.length + 1];
        goto(A.moves.length);
      };
      $('[data-a="new"]', el).onclick = async () => {
        if (A.moves.length && !(await U.confirm('Começar uma nova análise? Lances não salvos no caderno serão perdidos.', { ok: 'Nova análise' }))) return;
        A.startFen = Chess.START_FEN; A.moves = []; A.ply = 0; A.comments = {}; A.noteId = null; A.title = ''; A.ai.on = false;
        goto(0);
        if (tab !== 'lances') renderPanel();
      };
      $('[data-a="save"]', el).onclick = () => saveDialog();

      function saveDialog() {
        const existing = A.noteId ? Store.note(A.noteId) : null;
        const isGame = A.moves.length > 0;
        const m = U.modal({
          title: 'Salvar no caderno',
          body: `
            <label class="field"><span>Título</span><input class="input" data-f="title" value="${esc(A.title || (existing && existing.title) || '')}" placeholder="Ex.: Minha partida de domingo"></label>
            <label class="field"><span>O que salvar</span><div class="seg" data-f="type">
              <button data-v="game" class="${isGame ? 'on' : ''}" ${isGame ? '' : 'disabled'}>Partida inteira (${A.moves.length} lances)</button>
              <button data-v="position" class="${isGame ? '' : 'on'}">Só a posição atual</button></div></label>
            <label class="field"><span>Etiquetas (separadas por vírgula)</span><input class="input" data-f="tags" value="${esc(existing ? existing.tags.join(', ') : '')}" placeholder="abertura, erro, final de torre"></label>
            <label class="field"><span>Anotações</span><textarea class="input" data-f="notes" rows="4" placeholder="O que aprendi com esta posição?">${esc(existing ? existing.notes : '')}</textarea></label>
            ${existing ? `<label class="tag"><input type="checkbox" data-f="update" checked> Atualizar “${esc(existing.title)}” em vez de criar outro item</label>` : ''}`,
          actions: [
            { label: 'Cancelar' },
            {
              label: 'Salvar', kind: 'primary', icon: 'save', onClick: (b) => {
                const type = $('[data-f="type"] .on', b).dataset.v;
                const data = {
                  title: $('[data-f="title"]', b).value.trim() || (type === 'game' ? 'Partida sem título' : 'Posição sem título'),
                  tags: $('[data-f="tags"]', b).value.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
                  notes: $('[data-f="notes"]', b).value,
                  type,
                };
                if (type === 'game') {
                  const full = new Chess(A.startFen);
                  A.moves.forEach((mv) => full.move(mv));
                  Object.assign(data, { startFen: A.startFen, moves: A.moves.slice(), comments: Object.assign({}, A.comments), fen: full.fen() });
                } else Object.assign(data, { fen: game.fen(), startFen: null, moves: [], comments: {} });
                const upd = $('[data-f="update"]', b);
                let n;
                if (existing && upd && upd.checked) n = Store.updateNote(existing.id, data);
                else n = Store.addNote(data);
                A.noteId = n.id; A.title = n.title;
                persist();
                refreshBoard();
                const ach = Store.checkAchievements(); Store.save();
                App.announce({ unlocked: ach });
                U.toast('Salvo no caderno 📝', 'ok');
              },
            },
          ],
        });
        $$('[data-f="type"] button', m.body).forEach((x) => x.onclick = () => { if (x.disabled) return; $$('[data-f="type"] button', m.body).forEach((y) => y.classList.toggle('on', y === x)); });
      }

      const onKey = (e) => {
        if (e.target.matches('input, textarea, select')) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); goto(A.ply - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); goto(A.ply + 1); }
        if (e.key === 'Home') goto(0);
        if (e.key === 'End') goto(A.moves.length);
        if (e.key === 'f') { board.flip(); A.orientation = board.o.orientation; persist(); }
      };
      document.addEventListener('keydown', onKey);

      refreshBoard();
      renderPanel();
      return () => { destroyed = true; if (reviewRun) reviewRun.cancel.stop = true; document.removeEventListener('keydown', onKey); A.ai.on = false; board.destroy(); };
    },
  };
})();
