/* Trilha do Xadrez — Tela "Aprender": destaque do nível + trilha de lições */
(function () {
  'use strict';
  const { $, $$, esc, icon, md } = U;

  const TIPS = [
    'Antes de cada lance, pergunte: **o que meu adversário está ameaçando?**',
    'Procure lances forçantes na ordem: **xeques, capturas e ameaças**.',
    'No final, o **rei vira uma peça de ataque**: centralize-o!',
    'Torres pertencem às **colunas abertas** e à 7ª fileira.',
    'Um cavalo na borda é triste: **cavalos gostam do centro**.',
    'Não troque peças sem motivo quando você tem **mais espaço**.',
    'Peões passados devem **avançar**.',
    'Anote suas partidas no **Caderno** e revise os erros com calma.',
  ];
  const OFFSETS = [0, 52, 78, 52, 0, -52, -78, -52];

  // Identidade visual de cada nível no destaque (na ordem dos níveis do currículo).
  const HERO = [
    { piece: 'p', sub: '& Primeiros Passos', tag: 'Primeiros Lances, Grandes Ideias', ghost: 'Peão · Primeiros Passos ·' },
    { piece: 'r', sub: '& Táticas Afiadas', tag: 'Pense em Linhas, Jogue com Força', ghost: 'Torre · Táticas Afiadas ·' },
    { piece: 'q', sub: '& Cálculo Profundo', tag: 'Calcule Fundo, Ataque com Calma', ghost: 'Dama · Cálculo Profundo ·' },
    { piece: 'k', sub: '& Arte da Maestria', tag: 'Pensado Devagar, Jogado com Precisão', ghost: 'Rei · Arte da Maestria ·' },
  ];
  // Peças flutuantes decorativas: posição (%), largura (px), rotação, desfoque, material.
  const FLOATS = [
    { k: 'p', m: 'ebony', x: 50, y: 9, s: 30, r: -28, b: 0, t: 8 },
    { k: 'p', m: 'ivory', x: 93, y: 13, s: 38, r: 22, b: 0, t: 10 },
    { k: 'r', m: 'ebony', x: 96.5, y: 33, s: 28, r: 34, b: 1.6, t: 11 },
    { k: 'p', m: 'ivory', x: 1, y: 31, s: 42, r: -32, b: 2.2, t: 9 },
    { k: 'k', m: 'ebony', x: 34, y: 33, s: 26, r: 16, b: 0, t: 12 },
    { k: 'q', m: 'ivory', x: 63, y: 36, s: 24, r: -18, b: 1, t: 10 },
    { k: 'p', m: 'ebony', x: -1.5, y: 50, s: 30, r: 40, b: 3, t: 13 },
  ];

  App.views.learn = {
    render(el) {
      const levels = Curriculum.levels;
      const levelId = App.state.level && Curriculum.level(App.state.level) ? App.state.level : App.defaultLevel();
      const lvIdx = Curriculum.levelIndex(levelId);
      const lv = levels[lvIdx];
      const stats = App.levelStats(lv);
      const locked = !App.levelUnlocked(lvIdx);
      const H = HERO[lvIdx] || HERO[HERO.length - 1];
      const settings = Store.get().settings;

      /* ---------- Destaque ---------- */
      const thumbs = levels.map((l, i) => {
        const un = App.levelUnlocked(i);
        const h = HERO[i] || HERO[HERO.length - 1];
        return `<button class="thumb ${l.id === levelId ? 'on' : ''} ${un ? '' : 'locked'}" data-lv="${l.id}" title="Nível ${esc(l.name)}${un ? '' : ' (bloqueado)'}" aria-label="Nível ${esc(l.name)}">
          ${HeroPieces.svg(h.piece)}${un ? '' : `<span class="lk">${icon('lock')}</span>`}</button>`;
      }).join('');
      const names = levels.map((l) => `<span class="${l.id === levelId ? 'on' : ''}">${esc(l.name)}</span>`).join('');
      const floats = FLOATS.map((f, i) => `<div class="float" style="left:${f.x}%;top:${f.y}%;--s:${f.s}px;--r:${f.r}deg;--b:${f.b}px;--t:${f.t}s;--d:-${i * 1.3}s">${HeroPieces.svg(f.k, { material: f.m })}</div>`).join('');
      const modCount = lv.modules.length;
      const exCount = Curriculum.lessonsOfLevel(lv).reduce((n, l) => n + l.steps.filter((s) => s.type !== 'info').length, 0);

      const hero = `
        <section class="hero" aria-label="Nível ${esc(lv.name)}">
          <div class="hero-ghost" aria-hidden="true"><div class="ghost-track"><span>${esc(H.ghost)}</span><span>${esc(H.ghost)}</span><span>${esc(H.ghost)}</span><span>${esc(H.ghost)}</span></div></div>
          <div class="hero-floats" aria-hidden="true">${floats}</div>
          <div class="hero-left">
            <span class="hero-kicker">Nível ${lvIdx + 1} de ${levels.length}</span>
            <h1 class="hero-title">${esc(lv.name)}</h1>
            <div class="hero-sub">${esc(H.sub)}</div>
            <div class="hero-meta">
              <span><b>${stats.total}</b>lições</span>
              <span><b>${modCount}</b>módulos</span>
              <span><b>${exCount}</b>exercícios</span>
            </div>
          </div>
          <div class="hero-piece"><div class="hero-halo"></div>${HeroPieces.svg(H.piece, { shadow: true })}</div>
          <div class="hero-right">
            <h2 class="hero-tag">${esc(H.tag)}</h2>
            <p>${esc(lv.desc)}</p>
            <div class="hero-prog"><div class="progress thin"><i style="width:${Math.round(stats.pct * 100)}%"></i></div><span>${stats.done}/${stats.total}</span></div>
            ${locked
              ? `<p class="hero-lock">Conclua 60% do nível anterior para liberar — ou ative o <a href="#/personalizar">modo livre</a>.</p>`
              : `<button class="btn primary" data-act="continue">${stats.pct >= 1 ? 'Revisar a trilha' : stats.done ? 'Continuar a trilha' : 'Começar a trilha'}</button>`}
            <div class="hero-thumbs">${thumbs}</div>
            <div class="thumb-names">${names}</div>
          </div>
          <button class="hero-scroll" data-act="scroll">Explore a trilha</button>
          <div class="hero-corner">
            <a href="#/treino" title="Treinar">${icon('target')}</a>
            <a href="#/caderno" title="Caderno">${icon('book')}</a>
          </div>
        </section>`;

      /* ---------- Trilha ---------- */
      let firstCurrentMarked = false;
      const units = lv.modules.map((mod, mi) => {
        const doneCount = mod.lessons.filter((l) => Store.isDone(l.id)).length;
        const nodes = mod.lessons.map((lesson, k) => {
          const done = Store.isDone(lesson.id);
          const unlocked = App.lessonUnlocked(lesson);
          const current = unlocked && !done && (k === 0 || Store.isDone(mod.lessons[k - 1].id) || settings.freeMode)
            && !mod.lessons.slice(0, k).some((p) => !Store.isDone(p.id) && App.lessonUnlocked(p));
          const st = Store.lessonState(lesson.id);
          const stars = done ? '★'.repeat(st.stars || 1) : '';
          let bubble = '';
          if (current && !firstCurrentMarked) { bubble = `<div class="start-bubble">${stats.done ? 'Continuar' : 'Começar'}</div>`; firstCurrentMarked = true; }
          const off = OFFSETS[(k + mi * 2) % OFFSETS.length];
          return `<div class="node-wrap" style="transform: translateX(${off}px)">
            ${bubble}
            <button class="node ${done ? 'done' : ''} ${unlocked ? '' : 'locked'} ${current ? 'current' : ''}" data-id="${lesson.id}" aria-label="${esc(lesson.title)}">
              ${unlocked ? (done ? '✓' : lesson.icon || '★') : icon('lock')}${stars ? `<span class="stars">${stars}</span>` : ''}
            </button>
            <div class="node-label">${esc(lesson.title)}</div>
          </div>`;
        }).join('');
        return `<section class="unit" style="--mc:${mod.color}">
          <div class="unit-head"><div class="uh-l"><span class="uh-ic">${mod.icon}</span><div><h3><small>Unidade ${mi + 1}</small>${esc(mod.name)}</h3><p>${esc(mod.desc)}</p></div></div>
          <span class="count">${doneCount}/${mod.lessons.length}</span></div>
          <div class="path">${nodes}</div>
        </section>`;
      }).join('');

      el.innerHTML = `
        ${hero}
        <div class="trail-head" id="trilha">
          <div><span class="eyebrow">A trilha</span><h2>Nível <em>${esc(lv.name)}</em></h2></div>
          <p>${stats.done} de ${stats.total} lições concluídas · ${lv.xp || 10} XP por lição</p>
        </div>
        <div class="learn-grid">
          <div>${units}</div>
          <aside class="side-col">${sideColumn()}</aside>
        </div>`;

      /* ---------- Interações ---------- */
      const pieceBox = $('.hero-piece', el);
      $$('.thumb', el).forEach((b) => b.onclick = () => {
        if (b.dataset.lv === levelId) return;
        Sound.play('click');
        pieceBox.classList.add('leaving');
        setTimeout(() => {
          App.state.level = b.dataset.lv;
          const y = window.scrollY;
          App.views.learn.render(el);
          window.scrollTo(0, y);
        }, 230);
      });

      let pop = null;
      const closePop = () => { if (pop) { pop.remove(); pop = null; } };
      $$('.node', el).forEach((n) => n.addEventListener('click', (e) => {
        e.stopPropagation();
        const had = pop && pop.dataset.id === n.dataset.id;
        closePop();
        if (had) return;
        const lesson = Curriculum.lesson(n.dataset.id);
        const unlocked = App.lessonUnlocked(lesson);
        const done = Store.isDone(lesson.id);
        const nEx = lesson.steps.filter((s) => s.type !== 'info').length;
        pop = U.el(`<div class="lesson-pop ${unlocked ? '' : 'locked'}" data-id="${lesson.id}">
          <h4>${esc(lesson.title)}</h4>
          <p>${esc(lesson.desc || '')}<br><small>${lesson.steps.length} etapas · ${nEx} exercícios · +${lesson.xp} XP</small></p>
          ${unlocked ? `<button class="btn">${done ? 'Revisar (+XP)' : 'Começar'}</button>` : '<p><strong>🔒 Complete a lição anterior para desbloquear.</strong></p>'}
        </div>`);
        n.parentElement.appendChild(pop);
        const btn = pop.querySelector('.btn');
        if (btn) btn.onclick = () => App.go('#/licao/' + lesson.id);
      }));
      const onDoc = () => closePop();
      document.addEventListener('click', onDoc);

      const toTrail = () => {
        const cur = $('.node.current', el) || $('#trilha', el);
        cur.scrollIntoView({ behavior: 'smooth', block: cur.id ? 'start' : 'center' });
      };
      const cont = $('[data-act="continue"]', el);
      if (cont) cont.onclick = toTrail;
      $('[data-act="scroll"]', el).onclick = () => $('#trilha', el).scrollIntoView({ behavior: 'smooth' });
      $$('[data-go]', el).forEach((b) => b.onclick = () => App.go(b.dataset.go));
      return () => document.removeEventListener('click', onDoc);
    },
  };

  function sideColumn() {
    const d = Store.get();
    const goal = d.settings.dailyGoal, today = Store.xpToday();
    const pct = Math.min(100, Math.round((today / goal) * 100));
    const streak = Store.streak();
    const hearts = Store.hearts();
    const mist = d.mistakes.length;
    const achs = Store.ACHIEVEMENTS.filter((a) => !d.achievements[a.id]).slice(0, 3);
    const tip = TIPS[new Date().getDate() % TIPS.length];
    return `
      <div class="card side-card"><div class="goal-ring" style="--p:${pct}"><span>${pct}%</span></div>
        <div><h3 style="margin:0">Meta diária</h3><p class="muted small" style="margin:0">${today} / ${goal} XP hoje</p>
        ${pct >= 100 ? '<p class="small" style="margin:4px 0 0;color:var(--ok);font-weight:600">Meta cumprida! 🎉</p>' : ''}</div></div>
      <div class="card side-card"><div class="big-em">🔥</div>
        <div><h3 style="margin:0">${streak} ${streak === 1 ? 'dia' : 'dias'} seguidos</h3><p class="muted small" style="margin:0">Recorde: ${d.profile.bestStreak} · estude hoje para manter a chama!</p></div></div>
      <div class="card side-card"><div class="big-em">❤️</div>
        <div><h3 style="margin:0">${hearts.infinite ? 'Vidas ilimitadas' : `${hearts.count} de ${Store.HEART_MAX} vidas`}</h3>
        <p class="muted small" style="margin:0">${hearts.infinite ? 'Modo relaxado ativado.' : hearts.count < Store.HEART_MAX ? `Próxima em ${Math.ceil(hearts.next / 60000)} min — ou ganhe treinando.` : 'Erros custam vidas. Treine para recuperá-las.'}</p></div></div>
      <div class="card"><h3>${icon('target')} Treino rápido</h3><p class="muted small">Exercícios aleatórios dos níveis liberados. Cada sessão concluída devolve uma vida.</p>
        <button class="btn primary block" data-go="#/treino">Treinar agora</button>
        ${mist ? `<button class="btn ghost block" style="margin-top:10px" data-go="#/treino/sessao/erros">Revisar ${mist} erro${mist > 1 ? 's' : ''}</button>` : ''}</div>
      <div class="card"><h3>${icon('trophy')} Próximas conquistas</h3><div class="mini-list">
        ${achs.map((a) => `<div class="mini-ach lock"><span class="em">${a.icon}</span><div><b>${esc(a.name)}</b><br><small class="muted">${esc(a.desc)}</small></div></div>`).join('') || '<p class="muted small">Você desbloqueou tudo! 👑</p>'}
        </div></div>
      <div class="card tip"><h3>${icon('bulb')} Dica do dia</h3><p class="small" style="margin:0">${md(tip)}</p></div>`;
  }
})();
