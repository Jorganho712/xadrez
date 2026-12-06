/* =====================================================================
   Trilha do Xadrez — Estrutura do currículo
   Os conteúdos ficam em js/data/*.js e são registrados com addLevel().

   FORMATO DE UMA LIÇÃO
   { title, icon, desc, steps: [ ...passos ] }

   TIPOS DE PASSO
   info  { type:'info', title?, text, fen?|moves?, arrows?, highlight?, orientation? }
   quiz  { type:'quiz', text, options:[...], answer: índice, explain?, fen?|moves?, arrows?, highlight? }
   move  { type:'move', text, fen?|moves?, solution:[...SAN], goal?:'mate'|'check',
           userColor?:'w'|'b', guided?:bool, explain? }
         - solution alterna lance do aluno / resposta do adversário.
         - um item pode ser uma lista de alternativas aceitas: [['e4','d4']]
         - se userColor não for o lado que joga, o 1º lance é do adversário.
         - goal:'mate' aceita qualquer lance que dê mate no último lance do aluno.
   play  { type:'play', text, fen, goal:'mate'|'promote', maxMoves, aiLevel?, explain? }
         - o aluno joga contra o computador até cumprir o objetivo.

   Setas: 'e2e4' ou 'e2e4:red' (cores: green, blue, red, gold).
   ===================================================================== */
(function (global) {
  'use strict';

  const MODULES = {
    fundamentos: { name: 'Fundamentos', icon: '♟️', color: 'var(--c-fundamentos)', desc: 'Como as peças se movem e as regras essenciais.' },
    taticas: { name: 'Táticas', icon: '⚡', color: 'var(--c-taticas)', desc: 'Golpes que ganham material ou dão mate.' },
    aberturas: { name: 'Aberturas', icon: '📖', color: 'var(--c-aberturas)', desc: 'Princípios e linhas principais para começar bem.' },
    finais: { name: 'Finais', icon: '🏁', color: 'var(--c-finais)', desc: 'Técnica para converter vantagens e salvar posições.' },
    estrategia: { name: 'Estratégia', icon: '🧠', color: 'var(--c-estrategia)', desc: 'Planos, estruturas e avaliação de posições.' },
    analise: { name: 'Análise', icon: '📊', color: 'var(--c-analise)', desc: 'Como o Chess.com classifica lances, calcula precisão e ratings.' },
  };

  const Curriculum = {
    MODULES,
    levels: [],
    _lessons: new Map(),

    addLevel(level) {
      level.modules.forEach((mod) => this._prepModule(level, mod));
      this.levels.push(level);
    },
    /** Acrescenta um módulo (unidade) a um nível já registrado. */
    addModule(levelId, mod) {
      const level = this.level(levelId);
      if (!level) throw new Error('Nível desconhecido: ' + levelId);
      this._prepModule(level, mod);
      level.modules.push(mod);
    },
    _prepModule(level, mod) {
      const meta = MODULES[mod.id] || {};
      mod.name = mod.name || meta.name;
      mod.icon = mod.icon || meta.icon;
      mod.color = mod.color || meta.color;
      mod.desc = mod.desc || meta.desc;
      mod.lessons.forEach((l, k) => {
        l.id = l.id || `${level.id}-${mod.id}-${k + 1}`;
        l.levelId = level.id;
        l.moduleId = mod.id;
        l.xp = l.xp || level.xp || 10;
        this._lessons.set(l.id, l);
      });
    },
    level(id) { return this.levels.find((l) => l.id === id) || null; },
    levelIndex(id) { return this.levels.findIndex((l) => l.id === id); },
    lesson(id) { return this._lessons.get(id) || null; },
    allLessons() { return [...this._lessons.values()]; },
    lessonsOfLevel(lv) { return lv.modules.flatMap((m) => m.lessons); },
    module(levelId, moduleId) {
      const lv = this.level(levelId);
      return lv ? lv.modules.find((m) => m.id === moduleId) : null;
    },
    /** FEN inicial de um passo (aceita fen + moves). */
    fenOf(step) {
      if (step.moves) return Chess.fenAfter(step.moves, step.fen);
      return step.fen || Chess.START_FEN;
    },
    /** Todos os exercícios de lance (para o modo treino). */
    exercises(filter = {}) {
      const out = [];
      for (const lv of this.levels) {
        if (filter.levels && !filter.levels.includes(lv.id)) continue;
        for (const m of lv.modules) {
          if (filter.modules && !filter.modules.includes(m.id)) continue;
          for (const l of m.lessons) {
            l.steps.forEach((s, i) => {
              if ((s.type === 'move' && !s.guided) || (filter.withPlay && s.type === 'play')) {
                out.push({ lesson: l, level: lv, module: m, index: i, step: s });
              }
            });
          }
        }
      }
      return out;
    },
  };

  global.Curriculum = Curriculum;
})(typeof window !== 'undefined' ? window : globalThis);
