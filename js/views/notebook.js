/* Trilha do Xadrez — Caderno pessoal (posições e partidas anotadas) */
(function () {
  'use strict';
  const { $, $$, esc, icon, md } = U;

  const state = { filter: 'todos', q: '', tag: null, sort: 'recentes' };

  App.views.notebook = {
    render(el) {
      el.innerHTML = `
        <div class="page-head"><div><h1>Caderno</h1><p class="muted">Seu caderno de estudos: posições, partidas, comentários e etiquetas — tudo salvo neste navegador.</p></div>
          <div class="row">
            <button class="btn ghost" data-a="import">${icon('upload')}<span>Importar</span></button>
            <button class="btn ghost" data-a="export">${icon('download')}<span>Exportar</span></button>
            <button class="btn primary" data-a="new">${icon('plus')}<span>Novo item</span></button>
          </div></div>
        <div class="nb-toolbar">
          <div class="nb-search">${icon('search')}<input class="input" data-a="q" placeholder="Buscar por título, anotação ou etiqueta…" value="${esc(state.q)}"></div>
          <div class="seg" data-a="filter">
            ${[['todos', 'Todos'], ['position', 'Posições'], ['game', 'Partidas'], ['fav', '★ Favoritos']].map(([v, l]) => `<button data-v="${v}" class="${state.filter === v ? 'on' : ''}">${l}</button>`).join('')}
          </div>
          <select class="input" data-a="sort" style="width:auto">
            <option value="recentes">Mais recentes</option><option value="antigos">Mais antigos</option><option value="titulo">Título (A–Z)</option>
          </select>
        </div>
        <div class="nb-tags" data-tags></div>
        <div class="nb-grid" data-grid></div>`;
      $('[data-a="sort"]', el).value = state.sort;

      const draw = () => {
        const tags = Store.allTags();
        $('[data-tags]', el).innerHTML = tags.length
          ? `<span class="muted small" style="align-self:center">${icon('tag')}</span>` + tags.map((t) => `<button class="tag ${state.tag === t ? 'on' : ''}" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')
          : '';
        $$('[data-tag]', el).forEach((b) => b.onclick = () => { state.tag = state.tag === b.dataset.tag ? null : b.dataset.tag; draw(); });

        const q = state.q.toLowerCase();
        let items = Store.notes().filter((n) => {
          if (state.filter === 'fav' && !n.favorite) return false;
          if ((state.filter === 'position' || state.filter === 'game') && n.type !== state.filter) return false;
          if (state.tag && !(n.tags || []).includes(state.tag)) return false;
          if (q && !(`${n.title} ${n.notes} ${(n.tags || []).join(' ')} ${Object.values(n.comments || {}).join(' ')}`.toLowerCase().includes(q))) return false;
          return true;
        });
        if (state.sort === 'antigos') items = items.slice().sort((a, b) => a.created - b.created);
        else if (state.sort === 'titulo') items = items.slice().sort((a, b) => a.title.localeCompare(b.title, 'pt'));
        else items = items.slice().sort((a, b) => b.updated - a.updated);

        const grid = $('[data-grid]', el);
        if (!Store.notes().length) {
          grid.innerHTML = `<div class="empty" style="grid-column:1/-1"><div class="big">📓</div><h2>Seu caderno está vazio</h2>
            <p>Salve posições das lições (ícone 💾 abaixo do tabuleiro), partidas do tabuleiro de análise, ou cole um PGN/FEN.</p>
            <div class="row" style="justify-content:center"><a class="btn primary" href="#/tabuleiro">Abrir tabuleiro</a><button class="btn ghost" data-a="new2">Colar FEN/PGN</button></div></div>`;
          const n2 = $('[data-a="new2"]', grid); if (n2) n2.onclick = newItem;
          return;
        }
        if (!items.length) { grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><div class="big">🔎</div><p>Nada encontrado com esses filtros.</p></div>'; return; }
        grid.innerHTML = items.map((n) => `
          <div class="card nb-card" data-id="${n.id}">
            <div class="mini" data-fen="${esc(n.fen)}"></div>
            <h4><span>${esc(n.title)}</span>${n.favorite ? '<span class="fav">★</span>' : ''}</h4>
            ${n.notes ? `<p class="preview">${esc(n.notes)}</p>` : ''}
            <div class="meta"><span class="badge ${n.type === 'game' ? 'game' : 'pos'}">${n.type === 'game' ? `Partida · ${n.moves.length} lances` : 'Posição'}</span><span>${U.fmtDate(n.updated)}</span></div>
            ${(n.tags || []).length ? `<div class="row" style="gap:4px">${n.tags.slice(0, 4).map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</div>` : ''}
          </div>`).join('');
        $$('.nb-card', grid).forEach((c) => {
          Board.mini($('.mini', c), $('.mini', c).dataset.fen);
          c.onclick = () => openDetail(c.dataset.id, draw);
        });
      };

      $('[data-a="q"]', el).oninput = U.debounce((e) => { state.q = e.target.value; draw(); }, 200);
      $$('[data-a="filter"] button', el).forEach((b) => b.onclick = () => {
        state.filter = b.dataset.v;
        $$('[data-a="filter"] button', el).forEach((x) => x.classList.toggle('on', x === b));
        draw();
      });
      $('[data-a="sort"]', el).onchange = (e) => { state.sort = e.target.value; draw(); };
      $('[data-a="new"]', el).onclick = newItem;
      $('[data-a="export"]', el).onclick = exportMenu;
      $('[data-a="import"]', el).onclick = async () => {
        const f = await U.pickFile('.json,.pgn,.txt');
        if (!f) return;
        try {
          if (/^\s*[[{]/.test(f.text)) {
            const obj = JSON.parse(f.text);
            const list = Array.isArray(obj) ? obj : obj.notebook || [];
            const n = Store.importNotebook(list);
            U.toast(`${n} item(ns) importado(s)`, 'ok');
          } else {
            const games = f.text.split(/\n\s*\n(?=\s*\[Event)/).filter((g) => g.trim());
            let n = 0;
            for (const g of games) { if (addFromText(g, '')) n++; }
            U.toast(`${n} partida(s) importada(s) do PGN`, n ? 'ok' : 'bad');
          }
          draw();
        } catch (e) { U.toast('Arquivo inválido: ' + e.message, 'bad', 3500); }
      };

      function newItem() {
        U.modal({
          title: 'Novo item no caderno',
          body: `<label class="field"><span>Título</span><input class="input" data-f="title" placeholder="Ex.: Final que perdi ontem"></label>
            <label class="field"><span>Cole uma FEN ou um PGN</span><textarea class="input mono" data-f="text" rows="7" placeholder="rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1\n\nou\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6"></textarea></label>
            <p class="muted small">Prefere montar no tabuleiro? Use o <a href="#/tabuleiro">tabuleiro de análise</a> (aba Editor) e clique em “Salvar no caderno”.</p>`,
          actions: [{ label: 'Cancelar' }, {
            label: 'Adicionar', kind: 'primary', onClick: (b) => {
              const ok = addFromText($('[data-f="text"]', b).value, $('[data-f="title"]', b).value.trim());
              if (!ok) { U.toast('Não reconheci a FEN/PGN. Confira o texto.', 'bad', 3200); return false; }
              draw();
              U.toast('Adicionado ao caderno 📝', 'ok');
              App.announce({ unlocked: Store.checkAchievements() });
              Store.save();
            },
          }],
        });
      }

      draw();
    },
  };

  /** Cria um item a partir de FEN ou PGN. Retorna o item ou null. */
  function addFromText(text, title) {
    text = (text || '').trim();
    if (!text) return null;
    const t = new Chess();
    const looksFen = /^[pnbrqkPNBRQK1-8]+(\/[pnbrqkPNBRQK1-8]+){7}(\s|$)/.test(text);
    if (looksFen) {
      if (!t.load(text) || t.validatePosition()) return null;
      return Store.addNote({ type: 'position', title: title || 'Posição importada', fen: t.fen() });
    }
    const r = t.loadPgn(text);
    if (!r.moves.length) return null;
    const moves = t.history();
    if (!moves.length) return null;
    const auto = [r.headers.White, r.headers.Black].filter((x) => x && x !== '?').join(' × ');
    return Store.addNote({
      type: 'game', title: title || auto || r.headers.Event || 'Partida importada', startFen: r.headers.FEN || Chess.START_FEN,
      moves, comments: r.comments || {}, fen: t.fen(),
      notes: [r.headers.Event, r.headers.Date, r.headers.Result].filter((x) => x && x !== '?' && x !== '*').join(' · '),
    });
  }

  function gamePgn(n) {
    const g = new Chess(n.startFen || Chess.START_FEN);
    n.moves.forEach((m) => g.move(m));
    const s = g.status();
    return g.pgn({ comments: n.comments || {}, headers: { Event: n.title, Result: s.over ? s.result : '*' } });
  }

  function exportMenu() {
    const notes = Store.notes();
    U.modal({
      title: 'Exportar caderno',
      body: `<p class="muted">Guarde uma cópia do seu caderno ou leve-o para outro dispositivo.</p>
        <div class="stack">
          <button class="btn ghost block" data-x="json">${icon('download')}<span>Caderno completo (.json)</span></button>
          <button class="btn ghost block" data-x="pgn" ${notes.some((n) => n.type === 'game') ? '' : 'disabled'}>${icon('download')}<span>Todas as partidas (.pgn)</span></button>
        </div>`,
    }).body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-x]');
      if (!b) return;
      if (b.dataset.x === 'json') U.download('caderno-xadrez.json', JSON.stringify(notes, null, 2));
      else U.download('partidas.pgn', notes.filter((n) => n.type === 'game').map(gamePgn).join('\n\n\n'), 'application/x-chess-pgn');
    });
  }

  function openDetail(id, redraw) {
    const n = Store.note(id);
    if (!n) return;
    let ply = n.type === 'game' ? n.moves.length : 0;
    const body = U.el(`<div class="nb-detail">
      <div>
        <div class="board-el"></div>
        ${n.type === 'game' ? `<div class="an-controls">
          <button class="icon-btn" data-n="first">${icon('first')}</button><button class="icon-btn" data-n="prev">${icon('left')}</button>
          <span class="stat-chip" data-n="pos"></span>
          <button class="icon-btn" data-n="next">${icon('right')}</button><button class="icon-btn" data-n="last">${icon('last')}</button>
        </div><p class="small" style="margin-top:10px"><b>Comentário do lance:</b></p><div class="cmt" data-n="cmt"></div>` : ''}
      </div>
      <div>
        <label class="field"><span>Título</span><input class="input" data-f="title" value="${esc(n.title)}"></label>
        <label class="field"><span>Etiquetas</span><input class="input" data-f="tags" value="${esc((n.tags || []).join(', '))}" placeholder="separe por vírgulas"></label>
        <label class="field"><span>Anotações (salvam automaticamente)</span><textarea class="input" data-f="notes" rows="8" placeholder="Planos, ideias, o que aprendi…">${esc(n.notes || '')}</textarea></label>
        <p class="muted small">Criado em ${U.fmtDate(n.created)} · editado em ${U.fmtDate(n.updated)}${n.source ? ' · origem: ' + esc(n.source) : ''}</p>
      </div></div>`);
    const game = new Chess(n.type === 'game' ? n.startFen : n.fen);
    const b = new Board($('.board-el', body), { game, interactive: false });
    const showPly = () => {
      game.load(n.startFen || n.fen);
      for (let i = 0; i < ply; i++) game.move(n.moves[i]);
      const lm = game.history({ verbose: true }).slice(-1)[0];
      b.setLastMove(lm ? lm.from : null, lm ? lm.to : null);
      b.render();
      const pos = $('[data-n="pos"]', body);
      if (pos) pos.textContent = ply ? `${ply}/${n.moves.length} · ${n.moves[ply - 1]}` : `0/${n.moves.length}`;
      const c = $('[data-n="cmt"]', body);
      if (c) c.innerHTML = n.comments && n.comments[ply] ? md(n.comments[ply]) : '<span class="muted">—</span>';
    };
    if (n.type === 'game') {
      const nav = { first: () => 0, prev: () => ply - 1, next: () => ply + 1, last: () => n.moves.length };
      Object.keys(nav).forEach((k) => { $(`[data-n="${k}"]`, body).onclick = () => { ply = Math.max(0, Math.min(n.moves.length, nav[k]())); showPly(); }; });
      showPly();
    }
    const save = U.debounce(() => {
      Store.updateNote(n.id, {
        title: $('[data-f="title"]', body).value.trim() || 'Sem título',
        tags: $('[data-f="tags"]', body).value.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
        notes: $('[data-f="notes"]', body).value,
      });
    }, 350);
    $$('[data-f]', body).forEach((f) => f.addEventListener('input', save));

    const m = U.modal({
      title: n.type === 'game' ? '♟ Partida' : '📍 Posição', wide: true, body,
      actions: [
        { label: n.favorite ? 'Desfavoritar' : 'Favoritar', icon: 'star', onClick: () => { Store.updateNote(n.id, { favorite: !n.favorite }); } },
        { label: 'Excluir', icon: 'trash', kind: 'ghost', onClick: () => { remove(); return false; } },
        { label: 'Copiar', icon: 'copy', onClick: () => { U.copy(n.type === 'game' ? gamePgn(n) : n.fen); return false; } },
        {
          label: 'Abrir no tabuleiro', kind: 'primary', icon: 'board', onClick: () => {
            const fresh = Store.note(n.id);
            if (fresh.type === 'game') App.openInBoard({ startFen: fresh.startFen, moves: fresh.moves, ply, comments: fresh.comments, noteId: fresh.id, title: fresh.title });
            else App.openInBoard({ startFen: fresh.fen, moves: [], noteId: fresh.id, title: fresh.title });
          },
        },
      ],
      onClose: () => { b.destroy(); redraw(); },
    });
    async function remove() {
      if (await U.confirm(`Excluir **${n.title}** do caderno? Esta ação não pode ser desfeita.`, { ok: 'Excluir', danger: true, title: 'Excluir item' })) {
        Store.deleteNote(n.id);
        m.close();
        U.toast('Item excluído', 'info');
      }
    }
  }
})();
