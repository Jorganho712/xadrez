/* Trilha do Xadrez — Perfil (estatísticas, progresso e conquistas) */
(function () {
  'use strict';
  const { $, $$, esc, icon } = U;
  const AVATARS = ['♞', '♛', '♜', '♝', '♚', '♟', '🦉', '🦊', '🐉', '🦁', '🐼', '🚀'];

  App.views.profile = {
    render(el) {
      const d = Store.get(), p = d.profile;
      const done = Object.values(d.progress).filter((x) => x.done).length;
      const total = Curriculum.allLessons().length;
      const acc = p.correct + p.wrong ? Math.round((p.correct / (p.correct + p.wrong)) * 100) : 0;
      const perfect = Object.values(d.progress).filter((x) => x.stars === 3).length;

      // Últimos 7 dias de XP
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const dt = new Date(); dt.setDate(dt.getDate() - i);
        const k = Store.dayKey(dt);
        days.push({ k, xp: p.xpByDay[k] || 0, label: dt.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), today: i === 0 });
      }
      const max = Math.max(d.settings.dailyGoal, ...days.map((x) => x.xp));

      el.innerHTML = `
        <div class="page-head"><div class="row" style="gap:16px">
            <button class="brand" data-a="avatar" title="Trocar avatar" style="border:0;background:none;cursor:pointer;padding:0"><span class="logo" style="width:64px;height:64px;font-size:2.2rem;border-radius:20px">${esc(p.avatar)}</span></button>
            <div><h1 data-a="name" title="Clique para editar" style="cursor:pointer">${esc(p.name)} ${icon('edit', 'muted')}</h1>
            <p class="muted">Estudando desde ${U.fmtDate(p.created)} · ${done} de ${total} lições</p></div></div></div>

        ${window.AccountsUI ? AccountsUI.profileCard() : ''}

        <div class="stats-grid">
          ${tile('🔥', Store.streak(), 'dias seguidos')}
          ${tile('🏅', p.bestStreak, 'melhor sequência')}
          ${tile('⚡', p.xp, 'XP total')}
          ${tile('📚', done, 'lições concluídas')}
          ${tile('💎', perfect, 'lições perfeitas')}
          ${tile('🎯', acc + '%', 'precisão')}
          ${tile('🧩', d.practice.solved, 'exercícios no treino')}
          ${tile('📝', d.notebook.length, 'itens no caderno')}
        </div>

        <div class="card" style="margin-top:18px"><h3>${icon('bolt')} XP nos últimos 7 dias</h3>
          <div class="bars">${days.map((x) => `<div class="bar ${x.today ? 'today' : ''}"><span>${x.xp || ''}</span><i style="height:${Math.round((x.xp / max) * 100)}%"></i><small>${x.label}</small></div>`).join('')}</div>
          <p class="muted small" style="margin:8px 0 0">Meta diária: ${d.settings.dailyGoal} XP (altere em Personalizar).</p></div>

        <div class="card"><h3>${icon('learn')} Progresso por nível</h3><div class="lv-progress">
          ${Curriculum.levels.map((lv) => {
            const st = App.levelStats(lv);
            return `<div class="lv-row"><h4><span>${lv.emoji} ${esc(lv.name)}</span><span class="muted small">${st.done}/${st.total}</span></h4>
              <div class="progress thin"><i style="width:${Math.round(st.pct * 100)}%;background:${lv.color}"></i></div>
              <div class="mod-rows" style="margin-top:8px">${lv.modules.map((m) => {
                const dn = m.lessons.filter((l) => Store.isDone(l.id)).length;
                return `<div class="mod-row">${m.icon} ${esc(m.name)} · ${dn}/${m.lessons.length}<div class="progress thin"><i style="width:${Math.round((dn / m.lessons.length) * 100)}%;background:${m.color}"></i></div></div>`;
              }).join('')}</div></div>`;
          }).join('')}
        </div></div>

        <div class="card"><h3>${icon('trophy')} Conquistas · ${Object.keys(d.achievements).length}/${Store.ACHIEVEMENTS.length}</h3>
          <div class="ach-grid">${Store.ACHIEVEMENTS.map((a) => {
            const got = d.achievements[a.id];
            return `<div class="ach ${got ? '' : 'lock'}"><span class="em">${a.icon}</span><div><b>${esc(a.name)}</b><small>${esc(a.desc)}${got ? `<br>✔ ${U.fmtDate(got)}` : ''}</small></div></div>`;
          }).join('')}</div></div>`;

      $('[data-a="name"]', el).onclick = async () => {
        const v = await U.prompt('Como quer ser chamado?', p.name, { title: 'Seu nome' });
        if (v && v.trim()) { p.name = v.trim().slice(0, 40); Store.save(); App.views.profile.render(el); }
      };
      $('[data-a="avatar"]', el).onclick = () => {
        const m = U.modal({
          title: 'Escolha seu avatar',
          body: `<div class="palette" style="grid-template-columns:repeat(6,1fr)">${AVATARS.map((a) => `<button data-av="${a}" class="${a === p.avatar ? 'on' : ''}" style="font-size:1.8rem">${a}</button>`).join('')}</div>`,
        });
        $$('[data-av]', m.body).forEach((b) => b.onclick = () => { p.avatar = b.dataset.av; Store.save(); m.close(); App.views.profile.render(el); });
      };
    },
  };

  function tile(em, value, label) {
    return `<div class="card stat-tile"><span class="em">${em}</span><div><b>${esc(value)}</b><small>${esc(label)}</small></div></div>`;
  }
})();
