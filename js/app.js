/* =====================================================================
   Trilha do Xadrez — Aplicativo (roteador, barra superior, temas)
   ===================================================================== */
(function (global) {
  'use strict';
  const { $, $$, esc, icon } = U;

  const App = {
    views: {},
    state: { level: null },
    cleanup: null,

    start() {
      if (global.Accounts) Accounts.init(); // escolhe de onde vem o progresso (conta ou convidado) antes de carregar
      Store.load();
      Board.getPrefs = () => Store.get().settings;
      this.applyTheme();
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.applyTheme());
      Store.on(() => this.renderTopbar());
      if (global.Accounts) Accounts.on(() => this.onAccountChange());
      window.addEventListener('hashchange', () => this.route());
      setInterval(() => this.renderTopbar(), 30000);
      const bar = $('.topbar');
      const onScroll = () => bar && bar.classList.toggle('scrolled', window.scrollY > 10);
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('load', onScroll);
      onScroll();
      this.renderTopbar();
      this.route();
    },

    /** Entrou, saiu, criou ou excluiu uma conta: recarrega aparência e tela com o progresso certo. */
    onAccountChange() {
      this.applyTheme();
      this.renderTopbar();
      if (/^#\/licao\//.test(location.hash)) location.hash = '#/'; // sai da lição em andamento
      else this.route();
    },

    applyTheme() {
      const s = Store.get().settings;
      // Temas: jade (Esmeralda, padrão), dark (Grafite), light (Marfim), auto (Esmeralda/Marfim conforme o sistema)
      let theme = s.appTheme;
      if (theme === 'auto') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'jade' : 'light';
      if (!['jade', 'dark', 'light'].includes(theme)) theme = 'jade';
      document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.accent = s.accent;
      document.documentElement.dataset.pieces = s.pieceSet;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = { jade: '#0b1710', dark: '#0d0e0e', light: '#f3eee2' }[theme];
    },

    go(hash) { if (location.hash === hash) this.route(); else location.hash = hash; },

    route() {
      const h = location.hash.replace(/^#\/?/, '');
      const [name, ...rest] = h.split('/');
      const map = { '': 'learn', licao: 'lesson', treino: 'practice', tabuleiro: 'analysis', caderno: 'notebook', perfil: 'profile', personalizar: 'settings', guia: 'guide', crazy: 'crazy' };
      const viewName = map[name] || 'learn';
      const view = this.views[viewName];
      if (this.cleanup) { try { this.cleanup(); } catch (e) { console.error(e); } this.cleanup = null; }
      const navFor = { lesson: 'learn', crazy: 'practice' }[viewName] || viewName; // lição fica em Aprender; Crazy fica em Treinar
      $$('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === navFor));
      const el = $('#view');
      el.innerHTML = '';
      el.className = 'view';
      void el.offsetWidth;
      window.scrollTo(0, 0);
      const titles = { learn: 'Aprender', lesson: 'Lição', practice: 'Treinar', analysis: 'Tabuleiro', notebook: 'Caderno', profile: 'Perfil', settings: 'Personalizar', guide: 'Guia de Análise', crazy: 'Modo Crazy' };
      document.title = `${titles[viewName]} · Trilha do Xadrez`;
      try {
        const c = view.render(el, rest.map(decodeURIComponent));
        if (typeof c === 'function') this.cleanup = c;
      } catch (e) {
        console.error(e);
        el.innerHTML = `<div class="empty"><div class="big">😵</div><p>Algo deu errado ao abrir esta tela.</p><code>${esc(e.message)}</code></div>`;
      }
    },

    renderTopbar() {
      const bar = $('#topbar-stats');
      if (!bar) return;
      const hearts = Store.hearts();
      const streak = Store.streak();
      const xp = Store.get().profile.xp;
      const next = hearts.count < Store.HEART_MAX && !hearts.infinite ? ` · próxima vida em ${Math.ceil(hearts.next / 60000)} min` : '';
      bar.innerHTML = `
        <span class="stat-chip flame ${streak ? '' : 'off'}" title="Sequência de dias estudando">${icon('flame')}${streak}</span>
        <span class="stat-chip xp" title="Experiência total">${icon('bolt')}${xp}</span>
        <span class="stat-chip heart" title="Vidas${next}">${icon('heart')}${hearts.infinite ? '∞' : hearts.count}</span>${global.AccountsUI ? AccountsUI.chipHTML() : ''}`;
    },

    /* ---------- Regras de desbloqueio ---------- */
    levelStats(lv) {
      const ls = Curriculum.lessonsOfLevel(lv);
      const done = ls.filter((l) => Store.isDone(l.id)).length;
      return { done, total: ls.length, pct: ls.length ? done / ls.length : 0 };
    },
    levelUnlocked(idx) {
      if (idx <= 0 || Store.get().settings.freeMode) return true;
      return this.levelStats(Curriculum.levels[idx - 1]).pct >= 0.6;
    },
    lessonUnlocked(lesson) {
      if (Store.get().settings.freeMode) return true;
      if (!this.levelUnlocked(Curriculum.levelIndex(lesson.levelId))) return false;
      const mod = Curriculum.module(lesson.levelId, lesson.moduleId);
      const k = mod.lessons.indexOf(lesson);
      return k === 0 || Store.isDone(mod.lessons[k - 1].id);
    },
    defaultLevel() {
      for (let i = 0; i < Curriculum.levels.length; i++) {
        const lv = Curriculum.levels[i];
        if (this.levelUnlocked(i) && this.levelStats(lv).pct < 1) return lv.id;
      }
      return Curriculum.levels[0].id;
    },

    /** Abre um item do caderno (ou FEN/lances) no tabuleiro de análise. */
    openInBoard({ startFen, moves = [], ply, comments = {}, noteId = null, title = '' }) {
      Store.get().analysis = {
        startFen: startFen || Chess.START_FEN, moves, ply: ply == null ? moves.length : ply,
        comments, noteId, title, orientation: null,
      };
      Store.save();
      this.go('#/tabuleiro');
    },

    /** Notifica conquistas recém-desbloqueadas. */
    announce(result) {
      if (!result) return;
      if (result.goalHit) setTimeout(() => U.toast('🎯 Meta diária atingida!', 'gold', 3200), 300);
      (result.unlocked || []).forEach((a, i) => setTimeout(() => U.toast(`${a.icon} Conquista: ${a.name}`, 'gold', 3400), 800 + i * 900));
    },
  };

  global.App = App;
  document.addEventListener('DOMContentLoaded', () => App.start());
})(window);
