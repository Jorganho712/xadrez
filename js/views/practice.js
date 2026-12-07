/* Trilha do Xadrez — Tela "Treinar" (sessões aleatórias e revisão) */
(function () {
  'use strict';
  const { $$, esc, icon } = U;

  const KINDS = {
    misto: { emoji: '🎲', name: 'Treino misto', desc: 'Exercícios variados de todos os módulos liberados.', n: 8 },
    taticas: { emoji: '⚡', name: 'Táticas', desc: 'Garfos, cravadas, espetos, sacrifícios…', n: 8, modules: ['taticas'] },
    mates: { emoji: '♚', name: 'Só mates', desc: 'Encontre o xeque-mate.', n: 8, filter: (x) => x.step.goal === 'mate' },
    aberturas: { emoji: '📖', name: 'Aberturas', desc: 'Repita as linhas que você estudou.', n: 5, modules: ['aberturas'] },
    finais: { emoji: '🏁', name: 'Finais práticos', desc: 'Converta finais contra o computador.', n: 3, modules: ['finais'], withPlay: true, filter: (x) => x.step.type === 'play' },
    erros: { emoji: '🔁', name: 'Revisar erros', desc: 'Os exercícios em que você errou.', n: 10 },
  };

  function unlockedLevels() {
    return Curriculum.levels.filter((lv, i) => App.levelUnlocked(i)).map((l) => l.id);
  }

  function buildSession(kind) {
    const k = KINDS[kind];
    if (!k) return null;
    let pool;
    if (kind === 'erros') {
      pool = Store.get().mistakes.map((m) => {
        const l = Curriculum.lesson(m.lessonId);
        return l && l.steps[m.step] ? { lesson: l, index: m.step, step: l.steps[m.step] } : null;
      }).filter(Boolean);
    } else {
      pool = Curriculum.exercises({ levels: unlockedLevels(), modules: k.modules, withPlay: k.withPlay });
      if (k.filter) pool = pool.filter(k.filter);
      // Prioriza o que já foi estudado; completa com o restante
      const studied = pool.filter((x) => Store.isDone(x.lesson.id));
      pool = studied.length >= k.n ? studied : studied.concat(U.shuffle(pool.filter((x) => !Store.isDone(x.lesson.id))));
    }
    const chosen = (kind === 'erros' ? pool : U.shuffle(pool)).slice(0, k.n);
    if (!chosen.length) return null;
    return {
      id: 'treino-' + kind, title: k.name, xp: 0, practice: true,
      steps: chosen.map((x) => Object.assign({}, x.step, {
        guided: false, _src: { lessonId: x.lesson.id, step: x.index },
        text: x.step.text + (x.lesson ? `\n*(${x.lesson.title})*` : ''),
      })),
    };
  }

  App.views.practice = {
    render(el, params) {
      if (params[0] === 'sessao') {
        const lesson = buildSession(params[1] || 'misto');
        if (!lesson) {
          el.innerHTML = `<div class="empty"><div class="big">🧘</div><h2>Nada para treinar aqui ainda</h2>
            <p>${params[1] === 'erros' ? 'Você não tem erros para revisar. Ótimo trabalho!' : 'Conclua algumas lições para liberar exercícios.'}</p>
            <a class="btn primary" href="#/treino">Voltar</a></div>`;
          return;
        }
        const p = new LessonPlayer(el, lesson, { practice: true, onExit: () => App.go('#/treino') });
        return () => p.destroy();
      }

      const d = Store.get();
      const h = Store.hearts();
      el.innerHTML = `
        <div class="page-head"><div><h1>Treinar</h1><p class="muted">Sessões rápidas para fixar o que você aprendeu. Treinar não gasta vidas — e cada sessão concluída devolve uma ❤️.</p></div>
          <div class="row"><span class="stat-chip">🧩 ${d.practice.solved} resolvidos</span><span class="stat-chip heart">${icon('heart')}${h.infinite ? '∞' : h.count}</span></div></div>
        <div class="grid-cards">
          ${Object.entries(KINDS).map(([id, k]) => {
            const extra = id === 'erros' ? ` (${d.mistakes.length})` : '';
            return `<div class="card feature-card" data-kind="${id}"><div class="em">${k.emoji}</div><h3>${esc(k.name)}${extra}</h3><p>${esc(k.desc)}</p><div class="go">Começar →</div></div>`;
          }).join('')}
          <div class="card feature-card" data-go="#/tabuleiro"><div class="em">🤖</div><h3>Partida livre</h3><p>Jogue contra o computador (4 níveis) no tabuleiro de análise.</p><div class="go">Abrir tabuleiro →</div></div>
          <div class="card feature-card" data-href="#/crazy"><div class="em">🤪</div><h3>Modo Crazy</h3><p>Escolha como cada peça anda: bispo reto, cavalo-dama, peão louco… todas as peças, todos os movimentos.</p><div class="go">Abrir o Modo Crazy →</div></div>
          <div class="card feature-card" data-href="#/crazy/bot"><div class="em">🎮</div><h3>Bot teleguiado</h3><p>Você escolhe os próximos lances do bot: na hora, no tabuleiro, ou numa fila planejada.</p><div class="go">Controlar o bot →</div></div>
        </div>`;
      $$('[data-kind]', el).forEach((c) => c.onclick = () => App.go('#/treino/sessao/' + c.dataset.kind));
      $$('[data-go]', el).forEach((c) => c.onclick = () => { App.state.boardTab = 'ia'; App.go(c.dataset.go); });
      $$('[data-href]', el).forEach((c) => c.onclick = () => App.go(c.dataset.href));
    },
  };
})();
