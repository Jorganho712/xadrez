/* Trilha do Xadrez — Personalização (tabuleiro, peças, aparência, estudo, dados) */
(function () {
  'use strict';
  const { $, $$, esc, icon } = U;
  const ACCENTS = [
    ['ouro', '#d4af61'], ['champanhe', '#e6d3a3'], ['jade', '#6fcf97'], ['cobre', '#d58c5c'], ['rosa', '#e0879f'], ['azul', '#86aedb'],
  ];
  const PREVIEW_FEN = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5';

  App.views.settings = {
    render(el) {
      const s = Store.get().settings;
      let preview;

      el.innerHTML = `
        <div class="page-head"><div><h1>Personalizar</h1><p class="muted">Deixe o tabuleiro e o app com a sua cara. As mudanças são aplicadas na hora.</p></div></div>
        <div class="set-grid">
          <div>
            <div class="card"><h3>${icon('board')} Tema do tabuleiro</h3>
              <div class="theme-grid" data-g="board">${Pieces.BOARD_THEMES.map((t) => `
                <button class="theme-opt ${s.boardTheme === t.id ? 'on' : ''}" data-v="${t.id}">
                  <div class="sw">${Array.from({ length: 16 }, (_, i) => `<i style="background:${(Math.floor(i / 4) + i) % 2 ? t.dark : t.light}"></i>`).join('')}</div>${esc(t.name)}</button>`).join('')}
              </div></div>

            <div class="card"><h3>♞ Estilo das peças</h3>
              <div class="theme-grid" data-g="pieces">${Pieces.PIECE_SETS.map((p) => `
                <button class="theme-opt ${s.pieceSet === p.id ? 'on' : ''}" data-v="${p.id}">
                  <div class="pc-prev" data-pieces="${p.id}" style="background:${themeOf(s.boardTheme).light}">${['K', 'n', 'Q'].map((c) => Pieces.pieceSVG(c, p.id)).join('')}</div>${esc(p.name)}</button>`).join('')}
              </div></div>

            <div class="card"><h3>${icon('eye')} Tabuleiro</h3>
              ${toggle('coords', 'Coordenadas', 'Mostrar letras e números nas bordas.')}
              ${toggle('legalHints', 'Lances possíveis', 'Pontos indicando para onde a peça pode ir.')}
              ${toggle('lastMove', 'Destacar último lance', 'Realça as casas de origem e destino.')}
              ${toggle('animations', 'Animações', 'Peças deslizam ao se mover.')}
              ${toggle('sound', 'Sons', 'Efeitos sonoros de lances, acertos e erros.')}
            </div>

            <div class="card"><h3>${icon('palette')} Aparência do app</h3>
              <label class="field"><span>Tema</span><div class="seg" data-g="appTheme">
                ${[['jade', 'Esmeralda'], ['dark', 'Grafite'], ['light', 'Marfim'], ['auto', 'Sistema']].map(([v, l]) => `<button data-v="${v}" class="${s.appTheme === v ? 'on' : ''}">${l}</button>`).join('')}</div></label>
              <label class="field"><span>Cor de destaque</span><div class="swatches" data-g="accent">
                ${ACCENTS.map(([id, c]) => `<button class="swatch ${s.accent === id ? 'on' : ''}" data-v="${id}" title="${id}" style="background:${c}"></button>`).join('')}</div></label>
            </div>

            <div class="card"><h3>${icon('target')} Estudo</h3>
              <label class="field"><span>Meta diária de XP</span><div class="seg" data-g="dailyGoal">
                ${[[10, 'Leve · 10'], [20, 'Regular · 20'], [30, 'Séria · 30'], [50, 'Intensa · 50']].map(([v, l]) => `<button data-v="${v}" class="${s.dailyGoal === v ? 'on' : ''}">${l}</button>`).join('')}</div></label>
              ${toggle('freeMode', 'Modo livre', 'Desbloqueia todos os níveis e lições (para quem já tem experiência).')}
              ${toggle('infiniteHearts', 'Vidas ilimitadas', 'Errar não custa vidas — estudo sem pressão.')}
            </div>

            <div class="card"><h3>${icon('save')} Seus dados</h3>
              <p class="muted small">Tudo fica salvo neste navegador (localStorage), ${window.Accounts && Accounts.current() ? `na conta <b>${esc(Accounts.current().name)}</b>` : 'no modo convidado (crie uma conta no Perfil para separar o seu progresso)'}. Faça backups para não perder seu progresso e seu caderno.</p>
              <div class="row">
                <button class="btn ghost sm" data-d="backup">${icon('download')}<span>Baixar backup</span></button>
                <button class="btn ghost sm" data-d="restore">${icon('upload')}<span>Restaurar backup</span></button>
                <button class="btn danger sm" data-d="reset">${icon('trash')}<span>Apagar progresso</span></button>
              </div>
            </div>
          </div>

          <div class="preview-col"><div class="card"><h3>Pré-visualização</h3>
            <div class="board-el"></div>
            <p class="muted small" style="margin:10px 0 0">Experimente mover as peças. Botão direito desenha setas.</p>
            <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-p="reset">${icon('reset')}<span>Reiniciar</span></button></div>
          </div></div>
        </div>`;

      const game = new Chess(PREVIEW_FEN);
      preview = new Board($('.board-el', el), { game });
      const refresh = () => {
        App.applyTheme();
        preview.render();
        $$('.pc-prev', el).forEach((p) => { p.style.background = themeOf(Store.get().settings.boardTheme).light; });
      };

      const bindGroup = (g, key, cast = (v) => v) => {
        $$(`[data-g="${g}"] [data-v]`, el).forEach((b) => b.onclick = () => {
          Store.setting(key, cast(b.dataset.v));
          $$(`[data-g="${g}"] [data-v]`, el).forEach((x) => x.classList.toggle('on', x === b));
          Sound.play('click');
          refresh();
        });
      };
      bindGroup('board', 'boardTheme');
      bindGroup('pieces', 'pieceSet');
      bindGroup('appTheme', 'appTheme');
      bindGroup('accent', 'accent');
      bindGroup('dailyGoal', 'dailyGoal', Number);
      $$('[data-s]', el).forEach((c) => c.onchange = () => { Store.setting(c.dataset.s, c.checked); refresh(); });
      $('[data-p="reset"]', el).onclick = () => { game.load(PREVIEW_FEN); preview.setLastMove(null); preview.render(); };

      $('[data-d="backup"]', el).onclick = () => U.download(`trilha-xadrez-backup-${Store.dayKey()}.json`, Store.exportAll());
      $('[data-d="restore"]', el).onclick = async () => {
        const f = await U.pickFile('.json');
        if (!f) return;
        try {
          Store.importAll(f.text);
          App.applyTheme();
          U.toast('Backup restaurado!', 'ok');
          App.views.settings.render(el);
        } catch (e) { U.toast(e.message, 'bad', 3500); }
      };
      $('[data-d="reset"]', el).onclick = async () => {
        if (await U.confirm('Apagar **todo o progresso** (XP, lições, conquistas, sequência)? Seu caderno e suas preferências serão mantidos. Esta ação não pode ser desfeita.', { ok: 'Apagar progresso', danger: true, title: 'Apagar progresso' })) {
          Store.resetProgress();
          U.toast('Progresso apagado.', 'info');
        }
      };
      return () => preview.destroy();
    },
  };

  function themeOf(id) { return Pieces.BOARD_THEMES.find((t) => t.id === id) || Pieces.BOARD_THEMES[0]; }
  function toggle(key, title, desc) {
    const v = Store.get().settings[key];
    return `<label class="switch"><span><b>${esc(title)}</b><small>${esc(desc)}</small></span><input type="checkbox" data-s="${key}" ${v ? 'checked' : ''}></label>`;
  }
})();
