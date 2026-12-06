#!/usr/bin/env node
/* =====================================================================
   Trilha do Xadrez — Validador de lições
   Uso:  node tools/validar-licoes.js          (verificação completa)
         node tools/validar-licoes.js --rapido (sem motor/solucionador)

   Verifica: FEN/lances válidos, soluções legais, mates realmente mates,
   alternativas de mate não previstas e (táticas) se o motor concorda.
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', 'js');
const load = (f) => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
['chess.js', 'ai.js', 'curriculum.js', 'data/iniciante.js', 'data/intermediario.js', 'data/avancado.js', 'data/mestre.js', 'data/analise.js'].forEach(load);

const Chess = globalThis.Chess, AI = globalThis.TrilhaAI, Curriculum = globalThis.Curriculum;
const fast = process.argv.includes('--rapido');
let errors = 0, warns = 0, steps = 0;
const err = (where, msg) => { errors++; console.log(`  ✖ ${where}: ${msg}`); };
const warn = (where, msg) => { warns++; console.log(`  ⚠ ${where}: ${msg}`); };

function mateIn(g, n) {
  for (const m of g._legal()) {
    g._make(m);
    let ok;
    const replies = g._legal();
    if (!replies.length) ok = g.inCheck();
    else if (n === 1) ok = false;
    else {
      ok = true;
      for (const r of replies) {
        g._make(r);
        const sub = mateIn(g, n - 1);
        g._unmake();
        if (!sub) { ok = false; break; }
      }
    }
    g._unmake();
    if (ok) return true;
  }
  return false;
}
function matingFirstMoves(g, n) {
  const out = [];
  const legal = g._legal();
  for (const m of legal) {
    const san = g._san(m, legal);
    g._make(m);
    const replies = g._legal();
    let ok;
    if (!replies.length) ok = g.inCheck();
    else if (n === 1) ok = false;
    else {
      ok = true;
      for (const r of replies) { g._make(r); const s = mateIn(g, n - 1); g._unmake(); if (!s) { ok = false; break; } }
    }
    g._unmake();
    if (ok) out.push(san);
  }
  return out;
}
const strip = (s) => s.replace(/[+#?!]+$/, '');

for (const lv of Curriculum.levels) {
  console.log(`\n■ ${lv.name}`);
  for (const mod of lv.modules) {
    for (const lesson of mod.lessons) {
      lesson.steps.forEach((s, i) => {
        steps++;
        const where = `${lesson.id} passo ${i + 1} (${s.type})`;
        let fen;
        try { fen = Curriculum.fenOf(s); } catch (e) { return err(where, e.message); }
        const g = new Chess();
        if (!g.load(fen)) return err(where, 'FEN inválida: ' + fen);
        (s.arrows || []).forEach((a) => { if (!/^[a-h][1-8][a-h][1-8](:\w+)?$/.test(a)) err(where, 'seta inválida ' + a); });
        (s.highlight || []).forEach((h) => { if (!Chess.isSquare(h)) err(where, 'casa inválida ' + h); });
        if (!s.text) warn(where, 'sem texto');

        if (s.type === 'quiz') {
          if (!Array.isArray(s.options) || s.answer == null || s.answer < 0 || s.answer >= s.options.length) err(where, 'resposta fora do intervalo');
          return;
        }
        if (s.type === 'info') return;

        const v = g.validatePosition();
        if (v) return err(where, 'posição ilegal: ' + v);

        if (s.type === 'play') {
          if (!['mate', 'promote'].includes(s.goal)) err(where, 'goal inválido');
          if (!s.maxMoves) err(where, 'maxMoves ausente');
          if (g.isGameOver()) err(where, 'partida já terminada');
          return;
        }

        // type === 'move'
        const user = s.userColor || g.turn();
        if (!Array.isArray(s.solution) || !s.solution.length) return err(where, 'sem solução');
        const startFen = g.fen();
        let userMoves = 0, lastWasUser = false;
        for (let k = 0; k < s.solution.length; k++) {
          const item = s.solution[k];
          const alts = Array.isArray(item) ? item : [item];
          const isUser = g.turn() === user;
          for (const a of alts) {
            const t = new Chess(g.fen());
            const mv = t.move(a);
            if (!mv) { err(where, `lance ilegal "${a}" no índice ${k} (${g.fen()})`); return; }
            if (strip(mv.san) !== strip(a)) warn(where, `SAN "${a}" normalizado para "${mv.san}"`);
            if (k === s.solution.length - 1 && isUser && s.goal === 'mate' && !t.isCheckmate()) err(where, `"${a}" não dá mate`);
            if (k === s.solution.length - 1 && isUser && s.goal === 'check' && !t.inCheck()) err(where, `"${a}" não dá xeque`);
          }
          g.move(alts[0]);
          if (isUser) userMoves++;
          lastWasUser = isUser;
        }
        if (!lastWasUser) warn(where, 'a solução termina com lance do adversário');

        if (fast) return;
        const g0 = new Chess(startFen);
        if (g0.turn() !== user) g0.move(Array.isArray(s.solution[0]) ? s.solution[0][0] : s.solution[0]);
        const firstIdx = new Chess(startFen).turn() !== user ? 1 : 0;
        const accepted = (Array.isArray(s.solution[firstIdx]) ? s.solution[firstIdx] : [s.solution[firstIdx]]).map(strip);

        if (s.goal === 'mate' && userMoves <= 3 && !s.trap) {
          if (userMoves <= 2) {
            const found = matingFirstMoves(g0, userMoves).map(strip);
            if (!found.length) err(where, `nenhum mate forçado em ${userMoves} encontrado`);
            const extra = found.filter((m) => !accepted.includes(m));
            if (extra.length && userMoves > 1) warn(where, `outros lances também forçam mate em ${userMoves}: ${extra.join(', ')}`);
            const missing = accepted.filter((m) => !found.includes(m));
            if (missing.length) err(where, `a solução não força mate em ${userMoves}: ${missing.join(', ')}`);
          } else {
            const t = new Chess(g0.fen());
            t.move(accepted[0]);
            let forced = true;
            for (const r of t._legal()) { t._make(r); if (!mateIn(t, userMoves - 1)) forced = false; t._unmake(); if (!forced) break; }
            if (!forced) warn(where, `${accepted[0]} não força mate em ${userMoves} contra todas as defesas`);
          }
        } else if (mod.id === 'taticas' && !s.guided && !s.goal && !s.skipEngine) {
          const r = AI.bestMove(g0, 4);
          if (r && !accepted.includes(strip(r.san))) warn(where, `motor prefere ${r.san} (${r.score}cp); solução: ${accepted.join('/')}`);
        }
      });
    }
  }
}

console.log(`\n${steps} passos verificados · ${errors} erro(s) · ${warns} aviso(s)`);
process.exit(errors ? 1 : 0);
