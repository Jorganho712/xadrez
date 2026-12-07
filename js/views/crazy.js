/* =====================================================================
   Trilha do Xadrez — Modo Crazy e Bot teleguiado
   • Modo Crazy: para cada peça você marca os jeitos de andar que ela tem
     (bispo que anda reto, cavalo-dama, peão louco…). Vale para as brancas, as pretas ou as duas.
   • Bot teleguiado: você escolhe os lances do bot, na hora (clicando nas peças dele)
     ou numa fila de próximos lances (planejada no tabuleiro ou digitada).
   ===================================================================== */
(function () {
  'use strict';
  const { $, $$, esc, icon } = U;

  const ORDER = Chess.PIECE_TYPES; // p n b r q k
  const NAME = Pieces.NAMES;
  const NAME_LC = { p: 'peão', n: 'cavalo', b: 'bispo', r: 'torre', q: 'dama', k: 'rei' };
  const opp = (c) => (c === 'w' ? 'b' : 'w');
  const colorName = (c) => (c === 'w' ? 'Brancas' : 'Pretas');
  const keyOf = (fen) => fen.split(' ').slice(0, 4).join(' ');
  const turnOf = (fen) => fen.split(' ')[1];
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const save = U.debounce(() => Store.save(), 250);

  /* ---------- Atalhos de regras (valem para o lado que está sendo editado) ---------- */
  const side = (over) => Object.assign(Chess.standardRules().w, over);
  function randomSide() {
    const s = Chess.standardRules().w;
    for (const t of ORDER) {
      const extra = ORDER.filter((x) => x !== t && Math.random() < 0.28).slice(0, 2);
      s[t] = Array.from(new Set([t, ...extra]));
    }
    return s;
  }
  const PRESETS = [
    { id: 'normal', name: 'Normal', hint: 'Xadrez de sempre', make: () => side({}) },
    { id: 'bispo', name: 'Bispo reto', hint: 'O bispo também anda reto, como a torre', make: () => side({ b: ['b', 'r'] }) },
    { id: 'cavalo', name: 'Cavalo-dama', hint: 'O cavalo também anda como a dama', make: () => side({ n: ['n', 'q'] }) },
    { id: 'peao', name: 'Peão louco', hint: 'O peão também anda como o rei', make: () => side({ p: ['p', 'k'] }) },
    { id: 'torre', name: 'Torre saltadora', hint: 'A torre também pula como o cavalo', make: () => side({ r: ['r', 'n'] }) },
    { id: 'rei', name: 'Rei poderoso', hint: 'O rei também anda como a dama', make: () => side({ k: ['k', 'q'] }) },
    { id: 'todos', name: 'Todos como dama', hint: 'Peão, cavalo, bispo e torre ganham o jeito da dama', make: () => side({ p: ['p', 'q'], n: ['n', 'q'], b: ['b', 'q'], r: ['r', 'q'] }) },
    { id: 'caos', name: 'Caos', hint: 'Sorteia poderes extras para cada peça', make: randomSide },
  ];

  /* ---------- Estado salvo (por conta) ---------- */
  const fresh = () => ({
    rules: Chess.standardRules(), same: true, edit: 'w', sel: 'b', color: 'w', level: 2, botMode: 'ia',
    queue: [], game: { fens: [Chess.START_FEN], sans: [], moves: [] },
  });

  function state() {
    const d = Store.get();
    const base = fresh();
    const c = d.crazy && typeof d.crazy === 'object' ? d.crazy : (d.crazy = base);
    for (const k of Object.keys(base)) if (c[k] === undefined || c[k] === null) c[k] = base[k];
    c.rules = Chess.cleanRules(c.rules);
    c.color = c.color === 'b' ? 'b' : 'w';
    c.botMode = c.botMode === 'eu' ? 'eu' : 'ia';
    c.level = TrilhaAI.LEVELS[c.level] ? Number(c.level) : 2;
    c.edit = c.edit === 'b' ? 'b' : 'w';
    c.sel = ORDER.includes(c.sel) ? c.sel : 'b';
    c.same = c.same !== false;
    c.queue = (Array.isArray(c.queue) ? c.queue : []).filter((q) => q && Chess.isSquare(q.from) && Chess.isSquare(q.to));
    const g = c.game;
    const okGame = g && Array.isArray(g.fens) && g.fens.length && Array.isArray(g.sans) && Array.isArray(g.moves) &&
      g.sans.length === g.fens.length - 1 && g.moves.length === g.fens.length - 1;
    if (!okGame) c.game = base.game;
    return c;
  }

  /* Tabuleiro de demonstração: a peça sozinha (o peão ganha dois alvos para mostrar as capturas) */
  function previewSetup(col, t) {
    if (t === 'p') {
      return col === 'w'
        ? { fen: '8/8/8/8/8/3p1p2/4P3/8 w - - 0 1', sq: 'e2' }
        : { fen: '8/4p3/3P1P2/8/8/8/8/8 b - - 0 1', sq: 'e7' };
    }
    const ch = col === 'w' ? t.toUpperCase() : t;
    return col === 'w'
      ? { fen: `8/8/8/8/3${ch}4/8/8/8 w - - 0 1`, sq: 'd4' }
      : { fen: `8/8/8/3${ch}4/8/8/8/8 b - - 0 1`, sq: 'd5' };
  }

  App.views.crazy = {
    render(el, params) {
      const st = state();
      let tab = params[0] === 'bot' ? 'bot' : 'regras';
      let game, board, prevBoard = null;
      let mode = 'human';          // human · bot-wait · bot-pick · plan · over
      let token = 0, thinking = false, destroyed = false;
      let plan = null;             // { g }: tabuleiro de rascunho para planejar os lances do bot
      const humanColor = () => st.color;
      const botColor = () => opp(st.color);
      const stale = (my) => destroyed || my !== token;

      el.innerHTML = `
        <div class="page-head"><div><h1>Modo Crazy</h1>
          <p class="muted">Dê superpoderes às peças e escolha você mesmo o que o bot joga.</p></div>
          <div class="row" data-badges></div></div>
        <div class="an-grid crz">
          <div class="an-board-col">
            <div class="an-status"><span data-status></span></div>
            <div class="board-el"></div>
            <div class="an-controls">
              <button class="icon-btn" data-a="flip" title="Girar o tabuleiro">${icon('flip')}</button>
              <button class="icon-btn" data-a="undo" title="Desfazer">${icon('undo')}</button>
              <button class="icon-btn" data-a="new" title="Nova partida">${icon('reset')}</button>
            </div>
            <p class="muted small crz-hint">As regras ao lado valem na hora, mesmo no meio da partida. Botão direito desenha setas.</p>
          </div>
          <div class="card">
            <div class="tabs">
              <button data-tab="regras">${icon('sparkle')}Regras Crazy</button>
              <button data-tab="bot">${icon('cpu')}Bot</button>
              <button data-tab="partida">${icon('book')}Partida</button>
            </div>
            <div data-panel></div>
          </div>
        </div>`;
      const panel = $('[data-panel]', el);

      /* ---------- Partida ---------- */
      function syncGame() {
        const fens = st.game.fens;
        game = new Chess(fens[fens.length - 1]);
        game.setRules(st.rules);
        game._keys = fens.map(keyOf); // para a repetição tripla enxergar a partida toda
        if (board) board.setGame(game);
      }
      syncGame();
      board = new Board($('.board-el', el), { game, orientation: st.color, movable: 'both', onMove: (mv, info) => userMove(mv, info) });

      function setMode(m) {
        mode = m;
        board.locked = !(m === 'human' || m === 'bot-pick' || m === 'plan');
        updateStatus();
      }

      function updateStatus() {
        let txt;
        if (plan) txt = `Planejando o bot (${colorName(botColor())}): mova uma peça dele — lance ${st.queue.length + 1} da fila.`;
        else if (mode === 'bot-pick') txt = `Vez do bot (${colorName(botColor())}): escolha o lance dele no tabuleiro.`;
        else if (mode === 'bot-wait') txt = thinking ? 'O bot está pensando…' : 'O bot vai jogar…';
        else txt = game.status().text + (mode === 'human' ? ' (você)' : '');
        $('[data-status]', el).textContent = txt;
      }

      function renderBadges() {
        const b = [];
        if (!Chess.isStandardRules(st.rules)) b.push(`<span class="stat-chip crz-on">🤪 Crazy ligado</span>`);
        if (st.botMode === 'eu') b.push(`<span class="stat-chip crz-on">🎮 Você escolhe o bot</span>`);
        if (st.queue.length) b.push(`<span class="stat-chip crz-on">📋 Fila: ${st.queue.length}</span>`);
        $('[data-badges]', el).innerHTML = b.join('');
      }

      function refresh(anim) {
        const lm = st.game.moves[st.game.moves.length - 1];
        board.setLastMove(lm ? lm.from : null, lm ? lm.to : null);
        board.setGame(plan ? plan.g : game);
        board.setArrows(plan ? st.queue.map((q) => [q.from, q.to, 'blue']) : []);
        board.render({ animate: anim });
        updateStatus();
        renderBadges();
        if (tab === 'partida') renderPartida();
        else if (tab === 'bot') renderBot();
      }

      function record(r) {
        st.game.fens.push(r.fen);
        st.game.sans.push(r.san);
        st.game.moves.push({ from: r.from, to: r.to, promotion: r.promotion || null, color: r.color });
        Sound.play(r);
        save();
      }

      function userMove(mv, info = {}) {
        if (destroyed) return;
        if (mode === 'plan') return planMove(mv, info);
        if (mode !== 'human' && mode !== 'bot-pick') return;
        const r = game.move(mv);
        if (!r) return;
        record(r);
        refresh(info.dragged ? null : r);
        nextTurn();
      }

      /** Decide quem joga agora; no começo (ou ao voltar à tela) não repete o aviso de fim de jogo. */
      function nextTurn(quiet) {
        if (destroyed) return;
        const s = game.status();
        if (s.over) return finish(s, quiet);
        if (game.turn() === humanColor()) { setMode('human'); return; }
        botTurn();
      }

      function finish(s, quiet) {
        setMode('over');
        refresh();
        if (quiet) return;
        const humanWon = s.result === (humanColor() === 'w' ? '1-0' : '0-1');
        U.toast(s.text, humanWon ? 'ok' : 'info', 3600);
        if (humanWon) U.confetti();
      }

      /* ---------- Vez do bot: fila → você escolhe → computador ---------- */
      async function botTurn(opts = {}) {
        const my = ++token;
        setMode('bot-wait');
        if (!opts.ai) {
          while (st.queue.length) { // 1) lances que você deixou programados
            const q = st.queue[0];
            const legal = game.moves({ verbose: true }).find((m) => m.from === q.from && m.to === q.to && (m.promotion || null) === (q.promotion || null));
            if (!legal) {
              st.queue.shift(); save();
              U.toast(`O lance ${q.san || q.from + q.to} da fila não vale mais nesta posição: pulei.`, 'info', 2800);
              continue;
            }
            renderBadges();
            if (tab === 'bot') renderBot();
            await sleep(520);
            if (stale(my)) return; // o lance continua na fila
            if (st.queue[0] !== q) return botTurn(); // você mexeu na fila enquanto o bot esperava
            st.queue.shift(); save();
            return applyBotMove({ from: q.from, to: q.to, promotion: q.promotion || undefined });
          }
          renderBadges();
          if (st.botMode === 'eu') { // 2) você escolhe na hora
            setMode('bot-pick');
            if (tab === 'bot') renderBot();
            return;
          }
        }
        thinking = true; // 3) o computador joga
        updateStatus();
        if (tab === 'bot') renderBot();
        const best = await TrilhaAI.think(game, st.level);
        thinking = false;
        if (stale(my)) return;
        if (!best) return nextTurn();
        applyBotMove({ from: best.from, to: best.to, promotion: best.promotion });
      }

      function applyBotMove(mv) {
        const r = game.move(mv);
        if (!r) return nextTurn();
        record(r);
        refresh(r);
        nextTurn();
      }

      function undo() {
        if (plan) return U.toast('Conclua o plano antes de desfazer lances.', 'info');
        token++; thinking = false;
        const g = st.game;
        if (g.fens.length <= 1) return;
        do { g.fens.pop(); g.sans.pop(); g.moves.pop(); }
        while (g.fens.length > 1 && turnOf(g.fens[g.fens.length - 1]) !== humanColor());
        syncGame(); save(); refresh(); nextTurn(true);
      }

      function newGame(color) {
        token++; thinking = false; plan = null; board.o.movable = 'both';
        if (color) st.color = color;
        st.game = { fens: [Chess.START_FEN], sans: [], moves: [] };
        syncGame();
        board.setOrientation(st.color);
        save(); refresh(); nextTurn(true);
      }

      /* ---------- Planejar os próximos lances do bot ---------- */
      const passTo = (g, c) => { g.turnColor = c; g.ep = -1; return g; };
      /** Lance no tabuleiro de rascunho. Recusa capturar o rei: lá o bot joga seguido e o seu rei pode ficar em xeque. */
      function scratchMove(g, mv, warn) {
        const r = g.move(mv);
        if (r && r.captured === 'k') {
          g.undo();
          if (warn) U.toast('Não dá para planejar a captura do rei: na partida de verdade você joga entre os lances do bot.', 'info', 3400);
          return null;
        }
        return r;
      }
      /** Posição de rascunho: a posição atual com a vez do bot, depois de aplicar (em ordem) os lances válidos da fila. */
      function simulateQueue() {
        const g = new Chess(game.fen()).setRules(st.rules);
        passTo(g, botColor());
        const items = [];
        for (const q of st.queue) {
          const r = scratchMove(g, { from: q.from, to: q.to, promotion: q.promotion || undefined });
          if (r) { items.push({ ok: true, san: r.san }); passTo(g, botColor()); }
          else items.push({ ok: false, san: q.san || q.from + q.to });
        }
        return { g, items };
      }

      function startPlan() {
        if (plan) return;
        if (game.status().over) return U.toast('A partida terminou. Comece outra para planejar o bot.', 'info');
        token++; thinking = false; // o bot espera enquanto você planeja
        plan = { g: simulateQueue().g };
        board.o.movable = botColor();
        board.selected = null;
        setMode('plan');
        refresh();
      }

      function planMove(mv, info) {
        const r = scratchMove(plan.g, mv, true);
        if (!r) return refresh();
        st.queue.push({ from: r.from, to: r.to, promotion: r.promotion || null, san: r.san });
        passTo(plan.g, botColor());
        Sound.play(r);
        save();
        refresh(info.dragged ? null : r);
      }

      function endPlan() {
        if (!plan) return;
        plan = null;
        board.o.movable = 'both';
        board.selected = null;
        refresh();
        nextTurn(true); // se já for a vez do bot, ele começa a jogar a fila
      }

      const rebuildPlan = () => { if (plan) plan.g = simulateQueue().g; };

      function addTyped(text) {
        const toks = String(text || '').replace(/\b\d+\.{1,3}\s*/g, ' ').split(/[\s,;]+/).filter(Boolean);
        if (!toks.length) return false;
        const g = plan ? plan.g : simulateQueue().g;
        let added = 0;
        for (const t of toks) {
          const r = scratchMove(g, t);
          if (!r) { U.toast(`Lance inválido para o bot: "${t}"${added ? ` (os ${added} anteriores foram adicionados)` : ''}.`, 'bad', 3600); break; }
          st.queue.push({ from: r.from, to: r.to, promotion: r.promotion || null, san: r.san });
          passTo(g, botColor());
          added++;
        }
        if (added) {
          save(); refresh();
          if (mode === 'bot-pick') nextTurn(true); // o bot estava esperando você: agora ele joga a fila
          // o painel foi redesenhado: no campo de texto sobra só o que não entrou
          const box = $('[data-p="qtext"]', panel);
          if (box) box.value = toks.slice(added).join(' ');
        }
        return added === toks.length;
      }

      /* ---------- Painel: Regras Crazy ---------- */
      function changeRules() {
        st.rules = Chess.cleanRules(st.rules);
        const wasBot = mode === 'bot-wait' || mode === 'bot-pick';
        if (wasBot) { token++; thinking = false; }
        game.setRules(st.rules);
        if (plan) plan.g.setRules(st.rules);
        rebuildPlan();
        save();
        refresh();
        if (tab === 'regras') { drawMatrix(); drawPreview(); }
        if (wasBot || (mode === 'over' && !game.status().over)) nextTurn(true);
      }

      let editSide = st.edit;
      const shownSide = () => (st.same ? 'w' : editSide);

      function renderRegras() {
        const pf = Store.get().settings.pieceSet;
        panel.innerHTML = `
          <p class="muted small">Cada linha é uma peça. Marque as colunas para dizer <b>como</b> ela pode andar: por exemplo, na linha do Bispo marque a Torre ♖ e ele passa a andar reto também. Dá para tirar o jeito original também.</p>
          <div class="row crz-top">
            <div class="seg ${st.same ? 'hidden' : ''}" data-p="side">
              <button data-v="w" class="${editSide === 'w' ? 'on' : ''}">Brancas${humanColor() === 'w' ? ' (você)' : ''}</button>
              <button data-v="b" class="${editSide === 'b' ? 'on' : ''}">Pretas${humanColor() === 'b' ? ' (você)' : ''}</button>
            </div>
            <label class="tag crz-same"><input type="checkbox" data-p="same" ${st.same ? 'checked' : ''}> Mesmas regras para os dois lados</label>
          </div>
          <div class="crz-rules" data-pieces="${esc(pf)}">
            <div class="crz-matrix" data-matrix></div>
            <div class="crz-prev"><div class="crz-prev-board"></div><p class="muted small" data-ptxt></p></div>
          </div>
          <div class="field"><span>Atalhos (valem para o lado mostrado)</span>
            <div class="row crz-presets">${PRESETS.map((p) => `<button class="tag" data-preset="${p.id}" title="${esc(p.hint)}">${esc(p.name)}</button>`).join('')}</div></div>`;
        prevBoard = new Board($('.crz-prev-board', panel), { game: new Chess(), interactive: false, drawable: false, coords: false });
        prevBoard.el.classList.add('cb-mini');
        drawMatrix();
        drawPreview();
        $$('[data-p="side"] button', panel).forEach((b) => b.onclick = () => { editSide = b.dataset.v; st.edit = editSide; save(); renderRegras(); });
        $('[data-p="same"]', panel).onchange = (e) => {
          st.same = e.target.checked;
          if (st.same) { st.rules.b = clone(st.rules[editSide]); st.rules.w = clone(st.rules[editSide]); U.toast('As duas cores agora usam as mesmas regras.', 'ok', 2200); }
          else editSide = 'w';
          st.edit = editSide;
          changeRules();
          renderRegras();
        };
        $$('[data-preset]', panel).forEach((b) => b.onclick = () => {
          const p = PRESETS.find((x) => x.id === b.dataset.preset);
          const made = p.make();
          for (const c of st.same ? ['w', 'b'] : [editSide]) st.rules[c] = clone(made);
          changeRules();
          U.toast(`${p.name}: ${p.hint}.`, 'ok', 2400);
        });
      }

      function drawMatrix() {
        const box = $('[data-matrix]', panel);
        if (!box) return;
        const pf = Store.get().settings.pieceSet;
        const col = shownSide();
        const R = st.rules[col];
        const ic = (t) => Pieces.pieceSVG(col === 'w' ? t.toUpperCase() : t, pf);
        const head = ORDER.map((x) => `<div class="hd" title="anda como ${NAME_LC[x]}">${ic(x)}</div>`).join('');
        const rows = ORDER.map((t) => `
          <button class="rowhd ${st.sel === t ? 'sel' : ''}" data-row="${t}" title="${NAME[t]}: ver os movimentos">${ic(t)}<span>${NAME[t]}</span></button>
          ${ORDER.map((x) => {
    const on = R[t].includes(x);
    return `<button class="crz-cell ${on ? 'on' : ''} ${x === t ? 'own' : ''}" data-t="${t}" data-x="${x}" aria-pressed="${on}" title="${NAME[t]} ${on ? 'anda' : 'não anda'} como ${NAME_LC[x]} (clique para ${on ? 'desligar' : 'ligar'})">${ic(x)}</button>`;
  }).join('')}`).join('');
        box.innerHTML = `<div class="corner">Peça ↓<br>anda como →</div>${head}${rows}`;
        $$('[data-row]', box).forEach((b) => b.onclick = () => { st.sel = b.dataset.row; save(); drawMatrix(); drawPreview(); });
        $$('.crz-cell', box).forEach((b) => b.onclick = () => toggle(b.dataset.t, b.dataset.x));
      }

      function toggle(t, x) {
        const sides = st.same ? ['w', 'b'] : [editSide];
        const on = !st.rules[sides[0]][t].includes(x);
        for (const c of sides) {
          const set = new Set(st.rules[c][t]);
          if (on) set.add(x); else set.delete(x);
          st.rules[c][t] = ORDER.filter((y) => set.has(y));
        }
        st.sel = t;
        changeRules();
      }

      function drawPreview() {
        if (!prevBoard) return;
        const col = shownSide(), t = st.sel;
        const { fen, sq } = previewSetup(col, t);
        const g = new Chess(fen).setRules(st.rules);
        const tg = new Set(g.moves({ square: sq, verbose: true }).map((m) => m.to));
        const marks = {};
        tg.forEach((s) => { marks[s] = 'good'; });
        marks[sq] = 'focus';
        prevBoard.setGame(g);
        prevBoard.setMarks(marks);
        const list = st.rules[col][t];
        const how = list.length ? list.map((x) => (x === t ? `como ${NAME_LC[x]} (normal)` : `como ${NAME_LC[x]}`)).join(' + ') : 'nenhum jeito (fica parada)';
        $('[data-ptxt]', panel).innerHTML = `<b>${NAME[t]}</b> ${st.same ? '' : `(${colorName(col).toLowerCase()}) `}anda ${esc(how)}. Daqui alcança <b>${tg.size}</b> ${tg.size === 1 ? 'casa' : 'casas'}.`;
      }

      /* ---------- Painel: Bot teleguiado ---------- */
      function renderBot() {
        if (tab !== 'bot') return;
        const prevInput = $('[data-p="qtext"]', panel);
        const keep = prevInput ? prevInput.value : '';
        const hadFocus = !!prevInput && document.activeElement === prevInput;
        const sim = simulateQueue();
        const manual = st.botMode === 'eu';
        const chips = sim.items.map((it, i) => `<span class="crz-chip ${it.ok ? '' : 'bad'}" title="${it.ok ? `Lance ${i + 1} da fila` : 'Não vale na posição atual: será pulado'}"><b>${i + 1}.</b> ${esc(it.san)}<button data-rm="${i}" aria-label="Remover o lance ${i + 1}">${icon('x')}</button></span>`).join('');
        panel.innerHTML = `
          <h3>${icon('cpu')} Bot teleguiado</h3>
          <p class="muted small">Você manda no bot: escolha os lances dele na hora, no tabuleiro, ou deixe uma fila de próximos lances prontos.</p>
          <label class="field"><span>Quem escolhe os lances do bot</span>
            <div class="seg" data-p="botmode"><button data-v="ia" class="${manual ? '' : 'on'}">Computador</button><button data-v="eu" class="${manual ? 'on' : ''}">Eu escolho</button></div></label>
          ${mode === 'bot-pick' ? `<div class="crz-banner">${icon('bulb')}<span>Vez do bot (${colorName(botColor())}): mova uma peça dele no tabuleiro.</span><button class="btn ghost sm" data-p="ai-once">Deixar o computador escolher</button></div>` : ''}
          <div class="field"><span>Fila de próximos lances do bot${st.queue.length ? ` (${st.queue.length})` : ''}</span>
            <div class="crz-queue">${chips || '<span class="muted small">Vazia: o bot joga conforme a opção acima.</span>'}</div></div>
          <div class="row">
            ${plan
    ? `<button class="btn primary sm" data-p="plan-done">${icon('check')}<span>Concluir plano</span></button><button class="btn ghost sm" data-p="plan-undo" ${st.queue.length ? '' : 'disabled'}>${icon('undo')}<span>Desfazer último</span></button>`
    : `<button class="btn primary sm" data-p="plan">${icon('edit')}<span>Planejar no tabuleiro</span></button>`}
            <button class="btn ghost sm" data-p="clear" ${st.queue.length ? '' : 'disabled'}>${icon('trash')}<span>Limpar fila</span></button>
          </div>
          <label class="field" style="margin-top:16px"><span>Ou digite os lances do bot (ex.: e5 Nc6 Bb4)</span>
            <div class="row" style="flex-wrap:nowrap"><input class="input mono" data-p="qtext" placeholder="e5 Nc6 Bb4" value="${esc(keep)}" autocomplete="off" spellcheck="false"><button class="btn ghost sm" data-p="qadd">${icon('plus')}<span>Adicionar</span></button></div></label>
          <p class="muted small">Como funciona: na vez do bot, ele joga o primeiro lance da fila. Se um lance não valer mais (a posição mudou), ele é pulado. Quando a fila acaba, o bot volta à opção escolhida acima. No planejamento, as suas peças ficam paradas enquanto você escolhe os lances do bot. A fila continua valendo numa nova partida; use “Limpar fila” para esvaziá-la.</p>`;
        $$('[data-p="botmode"] button', panel).forEach((b) => b.onclick = () => {
          st.botMode = b.dataset.v; save();
          const waiting = mode === 'bot-pick';
          renderBadges();
          if (waiting && st.botMode === 'ia') nextTurn(true); // estava esperando você: agora o computador joga
          else if (mode === 'human' || mode === 'bot-wait' || mode === 'bot-pick' || mode === 'plan' || mode === 'over') renderBot();
        });
        $$('[data-rm]', panel).forEach((b) => b.onclick = () => { st.queue.splice(Number(b.dataset.rm), 1); rebuildPlan(); save(); refresh(); });
        const on = (sel, fn) => { const n = $(sel, panel); if (n) n.onclick = fn; };
        on('[data-p="plan"]', startPlan);
        on('[data-p="plan-done"]', endPlan);
        on('[data-p="plan-undo"]', () => { st.queue.pop(); rebuildPlan(); save(); refresh(); });
        on('[data-p="clear"]', () => { st.queue = []; rebuildPlan(); save(); refresh(); });
        on('[data-p="ai-once"]', () => botTurn({ ai: true }));
        const input = $('[data-p="qtext"]', panel);
        const add = () => { addTyped(input.value); };
        on('[data-p="qadd"]', add);
        input.onkeydown = (e) => { if (e.key === 'Enter') add(); };
        if (hadFocus) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
      }

      /* ---------- Painel: Partida ---------- */
      function renderPartida() {
        if (tab !== 'partida') return;
        const sans = st.game.sans;
        let html = '';
        sans.forEach((s, i) => {
          if (i % 2 === 0) html += `<span class="num">${i / 2 + 1}.</span>`;
          html += `<span class="mv ${i === sans.length - 1 ? 'cur' : ''}">${esc(s)}</span>`;
        });
        if (sans.length % 2 === 1) html += '<span></span>';
        if (!sans.length) html = '<div class="empty-ml">Faça um lance para começar.</div>';
        panel.innerHTML = `
          <label class="field"><span>Você joga de</span>
            <div class="seg" data-p="color"><button data-v="w" class="${st.color === 'w' ? 'on' : ''}">Brancas</button><button data-v="b" class="${st.color === 'b' ? 'on' : ''}">Pretas</button></div></label>
          <label class="field"><span>Nível do computador</span>
            <div class="seg" data-p="level">${Object.entries(TrilhaAI.LEVELS).map(([k, v]) => `<button data-v="${k}" class="${Number(k) === st.level ? 'on' : ''}">${k} · ${v.name}</button>`).join('')}</div></label>
          <div class="movelist crz-moves">${html}</div>
          <div class="row" style="margin-top:12px">
            <button class="btn ghost sm" data-p="copy-fen">${icon('copy')}<span>Copiar FEN</span></button>
            <button class="btn ghost sm" data-p="copy-moves">${icon('copy')}<span>Copiar lances</span></button>
          </div>
          <p class="muted small" style="margin-top:12px">Com regras diferentes do xadrez comum a partida não vira PGN válido, por isso aqui só dá para copiar a posição e a lista de lances.</p>`;
        $$('[data-p="color"] button', panel).forEach((b) => b.onclick = async () => {
          if (b.dataset.v === st.color) return;
          if (st.game.sans.length && !(await U.confirm('Trocar de cor começa uma nova partida. Continuar?', { ok: 'Nova partida', title: 'Trocar de cor' }))) return;
          newGame(b.dataset.v);
        });
        $$('[data-p="level"] button', panel).forEach((b) => b.onclick = () => { st.level = Number(b.dataset.v); save(); renderPartida(); });
        $('[data-p="copy-fen"]', panel).onclick = () => U.copy(game.fen());
        $('[data-p="copy-moves"]', panel).onclick = () => U.copy(sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ` : '') + s).join(' '));
        const cur = $('.cur', panel);
        if (cur) cur.scrollIntoView({ block: 'nearest' });
      }

      /* ---------- Abas e controles ---------- */
      function setTab(t) {
        tab = t;
        $$('.tabs button', el).forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
        $('h1', el).textContent = tab === 'bot' ? 'Bot teleguiado' : 'Modo Crazy';
        if (prevBoard) { prevBoard.destroy(); prevBoard = null; }
        if (tab === 'regras') renderRegras();
        else if (tab === 'bot') renderBot();
        else renderPartida();
      }
      $$('.tabs button', el).forEach((b) => b.onclick = () => setTab(b.dataset.tab));
      $('[data-a="flip"]', el).onclick = () => board.flip();
      $('[data-a="undo"]', el).onclick = undo;
      $('[data-a="new"]', el).onclick = () => newGame();

      setTab(tab);
      refresh();
      nextTurn(true);

      return () => {
        destroyed = true; token++;
        board.destroy();
        if (prevBoard) prevBoard.destroy();
      };
    },
  };
})();
