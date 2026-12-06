/* =====================================================================
   Trilha do Xadrez — Armazenamento local (progresso, caderno, temas)
   Tudo fica no localStorage do navegador. Exportável em JSON.
   ===================================================================== */
(function (global) {
  'use strict';

  const KEY = 'trilha-xadrez:v1';
  const HEART_MAX = 5;
  const HEART_MS = 20 * 60 * 1000; // 1 vida a cada 20 minutos

  const defaults = () => ({
    version: 1,
    profile: {
      name: 'Estudante', avatar: '♞', xp: 0, streak: 0, bestStreak: 0, lastActive: null,
      xpByDay: {}, hearts: HEART_MAX, heartsTs: Date.now(), created: Date.now(),
      correct: 0, wrong: 0, aiWins: 0, studyMs: 0,
    },
    progress: {},      // lessonId -> { done, stars, best, times, ts }
    mistakes: [],      // [{ lessonId, step }] para revisão
    notebook: [],      // itens do caderno
    achievements: {},  // id -> timestamp
    practice: { solved: 0, sessions: 0 },
    analysis: null,    // último estado do tabuleiro de análise
    settings: {
      boardTheme: 'esmeralda', pieceSet: 'geo', coords: true, legalHints: true, lastMove: true,
      animations: true, sound: true, appTheme: 'jade', accent: 'ouro', dailyGoal: 30,
      freeMode: false, infiniteHearts: false, designV: 2,
    },
  });

  function merge(base, over) {
    if (!over || typeof over !== 'object' || Array.isArray(base)) return over === undefined ? base : over;
    const out = Array.isArray(base) ? [] : { ...base };
    for (const k of Object.keys(over)) {
      out[k] = base && typeof base[k] === 'object' && base[k] !== null && !Array.isArray(base[k])
        ? merge(base[k], over[k]) : over[k];
    }
    return out;
  }

  const listeners = new Set();
  let data;

  const Store = {
    HEART_MAX, HEART_MS,
    load() {
      try {
        const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
        // Migração para o visual 2 (verde e ouro): troca tema, destaque e tabuleiro antigos pelos novos padrões.
        if (raw.settings && raw.settings.designV !== 2) {
          Object.assign(raw.settings, { appTheme: 'jade', accent: 'ouro', boardTheme: 'esmeralda', designV: 2 });
        }
        data = merge(defaults(), raw);
      } catch (e) { data = defaults(); }
      return data;
    },
    get() { return data || this.load(); },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(data)); }
      catch (e) { U.toast('Não foi possível salvar (armazenamento cheio?)', 'bad'); }
      listeners.forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } });
    },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    setting(k, v) { data.settings[k] = v; this.save(); },

    /* ---------- Datas e sequência ---------- */
    dayKey(d = new Date()) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },
    yesterdayKey() { const d = new Date(); d.setDate(d.getDate() - 1); return this.dayKey(d); },
    streak() {
      const p = data.profile;
      return p.lastActive === this.dayKey() || p.lastActive === this.yesterdayKey() ? p.streak : 0;
    },
    xpToday() { return data.profile.xpByDay[this.dayKey()] || 0; },
    touchStreak() {
      const p = data.profile, today = this.dayKey();
      if (p.lastActive === today) return;
      p.streak = p.lastActive === this.yesterdayKey() ? p.streak + 1 : 1;
      p.lastActive = today;
      p.bestStreak = Math.max(p.bestStreak, p.streak);
    },
    addXP(n) {
      const p = data.profile, today = this.dayKey();
      const before = this.xpToday();
      p.xp += n;
      p.xpByDay[today] = before + n;
      this.touchStreak();
      const goalHit = before < data.settings.dailyGoal && before + n >= data.settings.dailyGoal;
      const unlocked = this.checkAchievements();
      this.save();
      return { goalHit, unlocked };
    },

    /* ---------- Vidas ---------- */
    hearts() {
      const p = data.profile;
      if (data.settings.infiniteHearts) return { count: HEART_MAX, next: 0, infinite: true };
      if (p.hearts < HEART_MAX) {
        const gained = Math.floor((Date.now() - p.heartsTs) / HEART_MS);
        if (gained > 0) {
          p.hearts = Math.min(HEART_MAX, p.hearts + gained);
          p.heartsTs += gained * HEART_MS;
          if (p.hearts === HEART_MAX) p.heartsTs = Date.now();
        }
      }
      return { count: p.hearts, next: p.hearts < HEART_MAX ? HEART_MS - (Date.now() - p.heartsTs) : 0 };
    },
    loseHeart() {
      if (data.settings.infiniteHearts) return HEART_MAX;
      this.hearts();
      const p = data.profile;
      if (p.hearts === HEART_MAX) p.heartsTs = Date.now();
      p.hearts = Math.max(0, p.hearts - 1);
      this.save();
      return p.hearts;
    },
    gainHeart(n = 1) {
      this.hearts();
      data.profile.hearts = Math.min(HEART_MAX, data.profile.hearts + n);
      if (data.profile.hearts === HEART_MAX) data.profile.heartsTs = Date.now();
      this.save();
    },

    /* ---------- Progresso ---------- */
    lessonState(id) { return data.progress[id] || null; },
    isDone(id) { return !!(data.progress[id] && data.progress[id].done); },
    completeLesson(id, { mistakes = 0, ms = 0 } = {}) {
      const prev = data.progress[id] || { times: 0, stars: 0, best: Infinity };
      const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
      data.progress[id] = {
        done: true, times: prev.times + 1, stars: Math.max(prev.stars || 0, stars),
        best: Math.min(prev.best == null ? Infinity : prev.best, mistakes), ts: Date.now(),
      };
      data.profile.studyMs += ms;
      data.mistakes = data.mistakes.filter((m) => !(m.lessonId === id && mistakes === 0));
      return stars;
    },
    recordMistake(lessonId, step) {
      if (!lessonId || lessonId.startsWith('treino')) return;
      if (!data.mistakes.some((m) => m.lessonId === lessonId && m.step === step)) {
        data.mistakes.push({ lessonId, step, ts: Date.now() });
        if (data.mistakes.length > 80) data.mistakes.shift();
      }
    },
    clearMistake(lessonId, step) {
      data.mistakes = data.mistakes.filter((m) => !(m.lessonId === lessonId && m.step === step));
    },

    /* ---------- Caderno ---------- */
    notes() { return data.notebook; },
    note(id) { return data.notebook.find((n) => n.id === id) || null; },
    addNote(item) {
      const n = Object.assign({
        id: U.uid(), type: 'position', title: 'Sem título', fen: Chess.START_FEN, startFen: null,
        moves: [], comments: {}, notes: '', tags: [], favorite: false, created: Date.now(), updated: Date.now(), source: '',
      }, item);
      data.notebook.unshift(n);
      this.checkAchievements();
      this.save();
      return n;
    },
    updateNote(id, patch) {
      const n = this.note(id);
      if (!n) return null;
      Object.assign(n, patch, { updated: Date.now() });
      this.save();
      return n;
    },
    deleteNote(id) {
      data.notebook = data.notebook.filter((n) => n.id !== id);
      this.save();
    },
    allTags() {
      const s = new Map();
      data.notebook.forEach((n) => (n.tags || []).forEach((t) => s.set(t, (s.get(t) || 0) + 1)));
      return [...s.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
    },

    /* ---------- Conquistas ---------- */
    checkAchievements() {
      const fresh = [];
      for (const a of ACHIEVEMENTS) {
        if (data.achievements[a.id]) continue;
        let ok = false;
        try { ok = a.test(data); } catch (e) { ok = false; }
        if (ok) { data.achievements[a.id] = Date.now(); fresh.push(a); }
      }
      return fresh;
    },

    /* ---------- Backup ---------- */
    exportAll() { return JSON.stringify(data, null, 2); },
    importAll(text) {
      const obj = JSON.parse(text);
      if (!obj || typeof obj !== 'object' || !obj.profile) throw new Error('Arquivo de backup inválido.');
      data = merge(defaults(), obj);
      this.save();
    },
    importNotebook(items) {
      let n = 0;
      for (const it of items) {
        if (!it || !it.fen) continue;
        data.notebook.push(Object.assign({}, it, { id: U.uid() }));
        n++;
      }
      this.save();
      return n;
    },
    resetProgress() {
      const keep = { notebook: data.notebook, settings: data.settings };
      data = merge(defaults(), keep);
      this.save();
    },
  };

  const doneCount = (d) => Object.values(d.progress).filter((p) => p.done).length;
  const levelDone = (id) => (d) => {
    const lv = global.Curriculum && Curriculum.level(id);
    if (!lv) return false;
    const ls = Curriculum.lessonsOfLevel(lv);
    return ls.length > 0 && ls.every((l) => d.progress[l.id] && d.progress[l.id].done);
  };

  const ACHIEVEMENTS = [
    { id: 'primeira', icon: '🎯', name: 'Primeiro passo', desc: 'Conclua sua primeira lição.', test: (d) => doneCount(d) >= 1 },
    { id: 'dez', icon: '📚', name: 'Estudante dedicado', desc: 'Conclua 10 lições.', test: (d) => doneCount(d) >= 10 },
    { id: 'vinte5', icon: '🎓', name: 'Erudito', desc: 'Conclua 25 lições.', test: (d) => doneCount(d) >= 25 },
    { id: 'perfeito', icon: '💎', name: 'Perfeccionista', desc: 'Conclua uma lição sem nenhum erro.', test: (d) => Object.values(d.progress).some((p) => p.stars === 3) },
    { id: 'chama3', icon: '🔥', name: 'Aquecendo', desc: 'Estude 3 dias seguidos.', test: (d) => d.profile.bestStreak >= 3 },
    { id: 'chama7', icon: '⚡', name: 'Imparável', desc: 'Estude 7 dias seguidos.', test: (d) => d.profile.bestStreak >= 7 },
    { id: 'xp100', icon: '⭐', name: 'Centena', desc: 'Acumule 100 XP.', test: (d) => d.profile.xp >= 100 },
    { id: 'xp500', icon: '🌟', name: 'Brilhante', desc: 'Acumule 500 XP.', test: (d) => d.profile.xp >= 500 },
    { id: 'xp1500', icon: '💫', name: 'Estrela da trilha', desc: 'Acumule 1500 XP.', test: (d) => d.profile.xp >= 1500 },
    { id: 'caderno1', icon: '📝', name: 'Anotador', desc: 'Salve um item no caderno.', test: (d) => d.notebook.length >= 1 },
    { id: 'caderno10', icon: '🗂️', name: 'Arquivista', desc: 'Tenha 10 itens no caderno.', test: (d) => d.notebook.length >= 10 },
    { id: 'treino10', icon: '🧩', name: 'Solucionador', desc: 'Resolva 10 exercícios no treino.', test: (d) => d.practice.solved >= 10 },
    { id: 'treino50', icon: '🧠', name: 'Mente tática', desc: 'Resolva 50 exercícios no treino.', test: (d) => d.practice.solved >= 50 },
    { id: 'vitoria', icon: '🏆', name: 'Vencedor', desc: 'Vença o computador no tabuleiro livre.', test: (d) => d.profile.aiWins >= 1 },
    { id: 'n-iniciante', icon: '🥉', name: 'Iniciante concluído', desc: 'Conclua todo o nível Iniciante.', test: levelDone('iniciante') },
    { id: 'n-intermediario', icon: '🥈', name: 'Intermediário concluído', desc: 'Conclua todo o nível Intermediário.', test: levelDone('intermediario') },
    { id: 'n-avancado', icon: '🥇', name: 'Avançado concluído', desc: 'Conclua todo o nível Avançado.', test: levelDone('avancado') },
    { id: 'n-mestre', icon: '👑', name: 'Mestre da trilha', desc: 'Conclua todo o nível Mestre.', test: levelDone('mestre') },
  ];
  Store.ACHIEVEMENTS = ACHIEVEMENTS;

  global.Store = Store;
})(window);
