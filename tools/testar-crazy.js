#!/usr/bin/env node
/* Testa as regras personalizadas do motor (Modo Crazy) fora do navegador.
   Uso: node tools/testar-crazy.js
   1) o caminho personalizado, com as regras comuns, tem que dar EXATAMENTE os mesmos lances do xadrez comum (perft);
   2) casos montados à mão (bispo reto, peão que anda como torre, xeque à distância, roque, promoção…);
   3) partidas aleatórias com regras aleatórias, conferindo ataques e legalidade por dois caminhos independentes;
   4) a IA joga com as regras personalizadas. */
'use strict';
const path = require('path');
const Chess = require(path.join(__dirname, '..', 'js', 'chess.js'));
globalThis.Chess = Chess;
const AI = require(path.join(__dirname, '..', 'js', 'ai.js'));

let ok = 0, bad = 0;
const check = (cond, msg) => { if (cond) ok++; else { bad++; console.log('  ✗ FALHOU:', msg); } };
const same = (a, b, msg) => check(JSON.stringify(a) === JSON.stringify(b), `${msg} (esperado ${JSON.stringify(b)}, veio ${JSON.stringify(a)})`);

/* ---------- Ferramentas ---------- */
function perft(g, d) {
  if (d === 0) return 1;
  const ms = g._legal();
  if (d === 1) return ms.length;
  let n = 0;
  for (const m of ms) { g._make(m); n += perft(g, d - 1); g._unmake(); }
  return n;
}
const std = () => Chess.standardRules();
/** Regras comuns com ajustes: tweak({ w: { b: ['b','r'] } }). */
function rules(tweak = {}) {
  const r = std();
  for (const col of Object.keys(tweak)) Object.assign(r[col], tweak[col]);
  return r;
}
const make = (fen, spec, force) => new Chess(fen).setRules(spec, force);
const dests = (g, sq) => [...new Set(g.moves({ square: sq, verbose: true }).map((m) => m.to))].sort();
const count = (g, sq) => g.moves({ square: sq, verbose: true }).length;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ataque calculado pela GERAÇÃO de lances (independente de _attackedX): alguém de `by` captura a peça da casa idx? */
function bruteAttacked(g, idx, by) {
  const t = new Chess(g.fen());
  t.rules = g.rules; t.rulesSpec = g.rulesSpec;
  t.turnColor = by; t.ep = -1;
  return t._pseudo().some((m) => m.to === idx && m.captured);
}

(async () => {
  console.log('Regras personalizadas (Modo Crazy)');

  /* =========== 1) Equivalência com o xadrez comum =========== */
  const POS = [
    ['inicial', Chess.START_FEN, [20, 400, 8902, 197281]],
    ['Kiwipete (roques, en passant, cravadas)', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
    ['final com en passant', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
    ['promoções e xeques', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
    ['promoção com captura', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
  ];
  for (const [name, fen, exp] of POS) {
    const a = new Chess(fen);
    const b = new Chess(fen).setRules(std(), true); // força o caminho personalizado com as regras comuns
    check(b.rules !== null && a.rules === null, `${name}: caminhos distintos (comum × personalizado)`);
    const ra = exp.map((_, i) => perft(a, i + 1));
    const rb = exp.map((_, i) => perft(b, i + 1));
    same(ra, exp, `${name}: motor comum bate com o perft conhecido`);
    same(rb, exp, `${name}: caminho personalizado (regras comuns) dá os mesmos lances`);
  }
  check(make(Chess.START_FEN, std()).rules === null, 'regras comuns usam o caminho original (rápido)');
  check(make(Chess.START_FEN, rules({ w: { b: ['b', 'r'] } })).rules !== null, 'regras diferentes ativam o caminho personalizado');

  /* =========== 2) Casos montados à mão =========== */
  // Sem reis, todos os lances pseudo-legais valem: dá para contar casas.
  const solo = (ch, sq) => { // tabuleiro vazio com uma peça só
    const rank = 8 - Number(sq[1]), file = 'abcdefgh'.indexOf(sq[0]);
    const rows = Array.from({ length: 8 }, (_, r) => (r === rank ? (file ? String(file) : '') + ch + (7 - file ? String(7 - file) : '') : '8'));
    return `${rows.join('/')} ${ch === ch.toUpperCase() ? 'w' : 'b'} - - 0 1`;
  };
  const bishop = (l) => make(solo('B', 'd4'), rules({ w: { b: l } }));
  check(count(bishop(['b']), 'd4') === 13, 'bispo comum em d4: 13 casas');
  check(count(bishop(['b', 'r']), 'd4') === 27, 'bispo que também anda reto (exemplo do pedido): 27 casas');
  check(count(bishop(['r']), 'd4') === 14, 'bispo que só anda reto: 14 casas');
  check(dests(bishop(['r']), 'd4').includes('d8') && !dests(bishop(['r']), 'd4').includes('e5'), 'bispo reto chega em d8 e não em e5');
  check(count(bishop([]), 'd4') === 0, 'peça sem nenhum movimento marcado fica parada');
  check(count(make(solo('R', 'd4'), rules({ w: { r: ['n'] } })), 'd4') === 8, 'torre que anda como cavalo: 8 casas');
  check(count(make(solo('N', 'd4'), rules({ w: { n: ['k'] } })), 'd4') === 8, 'cavalo que anda como rei: 8 casas');
  check(count(make(solo('N', 'd4'), rules({ w: { n: ['n', 'q'] } })), 'd4') === 35, 'cavalo-dama: 8 + 27 casas');
  check(count(make(solo('K', 'd4'), rules({ w: { k: ['q'] } })), 'd4') === 27, 'rei que anda como dama: 27 casas');
  check(count(make(solo('Q', 'd4'), rules({ w: { q: ['b', 'n'] } })), 'd4') === 21, 'dama que anda como bispo e cavalo: 13 + 8');
  check(count(make(solo('b', 'd5'), rules({ b: { b: ['b', 'r'] } })), 'd5') === 27, 'o mesmo vale para as pretas');
  check(count(make(solo('B', 'd4'), rules({ b: { b: ['b', 'r'] } })), 'd4') === 13, 'regras das pretas não mexem nas brancas');

  // Padrão de peão em peça que não é peão
  same(dests(make('8/8/8/8/8/8/3R4/8 w - - 0 1', rules({ w: { r: ['p'] } })), 'd2'), ['d3', 'd4'], 'torre que anda como peão: passo simples e duplo na casa inicial');
  same(dests(make('8/8/8/8/3R4/8/8/8 w - - 0 1', rules({ w: { r: ['p'] } })), 'd4'), ['d5'], 'fora da casa inicial só dá um passo');
  same(dests(make('8/8/8/8/8/2p1p3/3R4/8 w - - 0 1', rules({ w: { r: ['p'] } })), 'd2'), ['c3', 'd3', 'd4', 'e3'], 'andando como peão ela captura na diagonal à frente');
  same(dests(make('8/8/8/8/8/3p4/3R4/8 w - - 0 1', rules({ w: { r: ['p'] } })), 'd2'), [], 'e o peão à frente bloqueia o passo');
  const rp = make('8/8/8/8/8/8/3R4/8 w - - 0 1', rules({ w: { r: ['p'] } }));
  const dbl = rp.moves({ verbose: true }).find((m) => m.to === 'd4');
  check(dbl && dbl.flags === 'n', 'passo duplo de peça que não é peão não cria en passant');

  // Peões verdadeiros com outros poderes
  const pawnRook = make('8/8/8/4P3/8/8/8/8 w - - 0 1', rules({ w: { p: ['r'] } }));
  check(count(pawnRook, 'e5') === 17, 'peão que anda como torre: 13 casas + 4 promoções ao chegar em e8');
  check(pawnRook.moves({ square: 'e5', verbose: true }).filter((m) => m.to === 'e8').every((m) => m.promotion), 'peão promove ao chegar na última fileira por qualquer caminho');
  check(count(make('8/8/8/4R3/8/8/8/8 w - - 0 1', rules({ b: { q: ['q', 'n'] } })), 'e5') === 14, 'torre comum chegando em e8 não promove (só peões promovem)');
  same(dests(make('8/4P3/8/8/8/8/8/8 w - - 0 1', rules({ w: { p: ['k'] } })), 'e7'), ['d6', 'd7', 'd8', 'e6', 'e8', 'f6', 'f7', 'f8'], 'peão que só anda como rei');
  const pawnKing = make('8/4P3/8/8/8/8/8/8 w - - 0 1', rules({ w: { p: ['k'] } }));
  check(pawnKing.moves({ square: 'e7', verbose: true }).filter((m) => m.to[1] === '8').length === 12, 'e promove em d8, e8 e f8 (3 casas × 4 peças)');

  // Xeque à distância e cravadas
  const f1 = '4k3/8/8/4b3/8/8/8/4K3 w - - 0 1';
  check(!make(f1, std()).inCheck('w'), 'bispo comum em e5 não dá xeque em e1');
  const chk = make(f1, rules({ b: { b: ['b', 'r'] } }));
  check(chk.inCheck('w'), 'bispo que anda reto dá xeque pela coluna');
  same(dests(chk, 'e1'), ['d1', 'd2', 'f1', 'f2'], 'o rei foge da coluna (e2 também é atacada)');
  check(chk.moves().every((m) => !/^Ke2/.test(m)), 'o rei não pode ir para e2');
  const PIN = '4r3/8/8/8/8/8/4B3/4K3 w - - 0 1';
  check(count(make(PIN, std()), 'e2') === 0, 'bispo cravado pela torre não pode sair da coluna');
  same(dests(make(PIN, rules({ w: { b: ['b', 'r'] } })), 'e2'), ['e3', 'e4', 'e5', 'e6', 'e7', 'e8'], 'cravado, o bispo que anda reto ainda pode andar pela coluna (e capturar a torre)');
  // Dama preta ataca por cavalo: cavalo com poderes de dama dando xeque de longe
  const nq = make('4k3/8/8/8/8/8/8/n3K3 w - - 0 1', rules({ b: { n: ['n', 'r'] } }));
  check(nq.inCheck('w'), 'cavalo que anda como torre dá xeque pela primeira fileira');

  // Roque
  const CAS = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
  check(make(CAS, std(), true).moves().filter((m) => m.startsWith('O-O')).length === 2, 'roque das brancas continua valendo no caminho personalizado');
  check(make(CAS, rules({ w: { k: ['k', 'q'] } })).moves().filter((m) => m.startsWith('O-O')).length === 2, 'rei com poderes extras (mantém o passo de rei) ainda roca');
  check(make(CAS, rules({ w: { k: ['n'] } })).moves().filter((m) => m.startsWith('O-O')).length === 0, 'rei que não anda mais como rei não pode rocar');
  check(make('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1', std(), true).moves().filter((m) => m.startsWith('O-O')).length === 2, 'roque das pretas também');
  // torre inimiga que anda como bispo ataca f1: não pode rocar curto
  check(make('4k3/8/8/8/8/8/6r1/R3K2R w KQ - 0 1', rules({ b: { r: ['r', 'b'] } })).moves().filter((m) => m === 'O-O').length === 0, 'não se rocá passando por casa atacada (por um jeito de andar personalizado)');

  // Rei que também desliza como torre: o roque vale no lugar do lance simples para a mesma casa (um único lance, sem duplicata)
  const kr = make(CAS, rules({ w: { k: ['k', 'r'] } }));
  const toG1 = kr.moves({ square: 'e1', verbose: true }).filter((m) => m.to === 'g1');
  check(toG1.length === 1 && toG1[0].flags === 'k', 'e1→g1 com rei-torre: só o roque (sem lance duplicado)');
  const krBlocked = make('r3k2r/8/8/8/8/8/8/R3K2R w Qkq - 0 1', rules({ w: { k: ['k', 'r'] } }));
  const toG1b = krBlocked.moves({ square: 'e1', verbose: true }).filter((m) => m.to === 'g1');
  check(toG1b.length === 1 && toG1b[0].flags === 'n', 'sem direito ao roque curto, o rei-torre simplesmente desliza até g1');
  const krMoved = kr.move({ from: 'e1', to: 'g1' });
  check(krMoved && krMoved.flags === 'k' && kr.get('f1') && kr.get('f1').type === 'r', 'jogar e1→g1 faz o roque completo (a torre vai para f1)');

  // En passant continua funcionando
  const EP = 'rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3';
  const epm = make(EP, std(), true).moves({ square: 'd4', verbose: true }).find((m) => m.to === 'e3');
  check(epm && epm.flags === 'e' && epm.captured === 'p', 'en passant no caminho personalizado');
  const epN = make(EP, rules({ b: { p: ['k'] } })).moves({ square: 'd4', verbose: true }).find((m) => m.to === 'e3');
  check(epN && epN.flags === 'n', 'peão que não anda mais como peão não captura en passant (só vai à casa)');

  // Notação
  const two = make('8/8/8/8/P7/8/4P3/8 w - - 0 1', rules({ w: { p: ['p', 'r'] } }));
  const sans = two.moves();
  check(sans.includes('a4e4') && sans.includes('e2e4'), 'dois peões que chegam à mesma casa recebem notação com a casa de origem');
  const viaSan = two.move('a4e4');
  check(viaSan && viaSan.from === 'a4' && viaSan.to === 'e4', 'e essa notação pode ser usada para jogar o lance');

  // Xeque-mate com bispo reto
  const mate = make('6k1/5ppp/8/8/8/8/8/B3K3 w - - 0 1', rules({ w: { b: ['b', 'r'] } }));
  const mm = mate.move('Ba8');
  check(mm && mm.san === 'Ba8#' && mate.isCheckmate(), 'mate de corredor dado por um bispo que anda reto');
  check(mate.status().result === '1-0', 'resultado 1-0');

  // Material insuficiente
  check(make('4k3/8/8/8/8/8/8/4K3 w - - 0 1', rules({ w: { q: ['q'], b: ['r'] } })).isInsufficientMaterial(), 'só reis comuns: empate por material');
  check(!make('4k3/8/8/8/8/8/8/4K3 w - - 0 1', rules({ w: { k: ['k', 'q'] } })).isInsufficientMaterial(), 'rei com poderes extras: ainda dá para mate');
  check(!make('4k3/8/8/8/8/8/8/3NK3 w - - 0 1', rules({ b: { q: ['q', 'n'] } })).isInsufficientMaterial(), 'com regras personalizadas um cavalo não é mais "material insuficiente"');
  check(new Chess('4k3/8/8/8/8/8/8/3NK3 w - - 0 1').isInsufficientMaterial(), 'no xadrez comum um cavalo continua sendo material insuficiente');

  // Limpeza de matrizes
  const cl = Chess.cleanRules({ w: { b: ['r', 'b', 'x', 'r'], k: 'oi' }, b: null });
  same(cl.w.b, ['b', 'r'], 'matriz: ordem fixa, sem repetições e sem padrões inválidos');
  same(cl.w.k, ['k'], 'matriz: valor que não é lista volta ao padrão');
  same(cl.b.q, ['q'], 'matriz: lado ausente vira o padrão');
  check(Chess.isStandardRules(null) && Chess.isStandardRules({}) && !Chess.isStandardRules(rules({ w: { b: ['b', 'r'] } })), 'isStandardRules');

  /* =========== 3) Partidas aleatórias, regras aleatórias =========== */
  const rnd = mulberry32(20260612);
  let positions = 0, moves = 0, mismatches = 0, illegalKept = 0, roundTrip = 0;
  const PT = Chess.PIECE_TYPES;
  const randomRules = () => {
    const r = std();
    for (const col of ['w', 'b']) {
      for (const t of PT) {
        const own = rnd() < 0.8 ? [t] : [];
        const extra = PT.filter(() => rnd() < 0.18);
        r[col][t] = Array.from(new Set([...own, ...extra]));
      }
    }
    return r;
  };
  for (let game = 0; game < 120; game++) {
    const g = new Chess().setRules(randomRules(), true);
    for (let ply = 0; ply < 36; ply++) {
      const legal = g._legal();
      positions++;
      // 3a) ataques: casa do rei conferida por dois caminhos
      for (const col of ['w', 'b']) {
        const k = g.kingIndex(col);
        if (k < 0) continue;
        const by = col === 'w' ? 'b' : 'w';
        if (g.attacked(k, by) !== bruteAttacked(g, k, by)) mismatches++;
      }
      if (!legal.length) break;
      if (new Set(legal.map((m) => `${m.from}-${m.to}-${m.promotion || ''}`)).size !== legal.length) { mismatches++; if (mismatches < 6) console.log('   lances duplicados em', g.fen()); }
      // 3b) todo lance legal deixa o próprio rei fora de ataque (conferido pela geração, não por _attackedX)
      const us = g.turnColor, them = us === 'w' ? 'b' : 'w';
      for (const m of legal) {
        const before = g.fen();
        g._make(m);
        const k = g.kingIndex(us);
        if (k >= 0 && bruteAttacked(g, k, them)) illegalKept++;
        g._unmake();
        if (g.fen() !== before) mismatches++;
        moves++;
      }
      // 3c) cada lance legal pode ser reproduzido pela sua notação (SAN/UCI)
      for (const v of g.moves({ verbose: true }).slice(0, 6)) {
        const t = new Chess(g.fen()); t.rules = g.rules; t.rulesSpec = g.rulesSpec;
        const r = t.move(v.san);
        if (r && r.from === v.from && r.to === v.to && (r.promotion || null) === (v.promotion || null)) roundTrip++;
        else { mismatches++; if (mismatches < 6) console.log('   notação não reproduz:', v.san, g.fen()); }
      }
      g._make(legal[Math.floor(rnd() * legal.length)]);
    }
  }
  check(positions > 1500, `partidas aleatórias geraram posições suficientes (${positions})`);
  check(mismatches === 0, `ataques, desfazer lance e notação consistentes em ${positions} posições / ${moves} lances (${mismatches} divergências)`);
  check(illegalKept === 0, `nenhum lance "legal" deixou o próprio rei em xeque (${illegalKept})`);
  check(roundTrip > 5000, `notação SAN/UCI reproduz os lances (${roundTrip})`);

  /* =========== 4) A IA joga com as regras personalizadas =========== */
  // Bispo que anda reto captura a dama pela coluna; sem o poder extra a dama estaria a salvo.
  const hang = make('4k3/8/8/3q4/8/8/8/3BK3 w - - 0 1', rules({ w: { b: ['b', 'r'] } }));
  const pick = AI.bestMove(hang, 2);
  check(pick && pick.to === 'd5', `a IA enxerga o poder extra e captura a dama pendurada (jogou ${pick && pick.from + pick.to})`);
  const legalOk = (g, best) => !!best && g.moves({ verbose: true }).some((m) => m.from === best.from && m.to === best.to);
  check(legalOk(hang, pick), 'o lance da IA é legal nas regras personalizadas');
  // Em várias posições aleatórias o lance da IA sempre é legal
  let aiBad = 0, aiN = 0;
  for (let game = 0; game < 12; game++) {
    const g = new Chess().setRules(randomRules(), true);
    for (let ply = 0; ply < 10 && !g.isGameOver(); ply++) {
      const best = AI.bestMove(g, { depth: 2, time: 120, noise: 0 });
      aiN++;
      if (!legalOk(g, best)) aiBad++;
      const mv = best ? g.move({ from: best.from, to: best.to, promotion: best.promotion }) : null;
      if (!mv) break;
    }
  }
  check(aiN > 40 && aiBad === 0, `a IA só joga lances legais em partidas com regras aleatórias (${aiN} lances, ${aiBad} ilegais)`);
  // A busca não deixa regras "vazarem" para o xadrez comum
  const plain = new Chess();
  const p1 = AI.bestMove(plain, 1);
  check(plain.rules === null && p1 && legalOk(plain, p1), 'depois da busca personalizada, o xadrez comum segue normal');

  /* =========== 5) Rascunho do Bot teleguiado =========== */
  // A tela planeja os lances do bot numa cópia da posição em que a vez volta sempre para ele (turnColor forçado).
  // Lá o rei adversário pode ficar em xeque e ser "capturado"; a tela recusa isso com undo(), que tem que devolver a posição intacta.
  for (const [label, spec, force] of [['comum', null, false], ['crazy', rules({ b: { q: ['q', 'n'] } }), true]]) {
    const g = make('4k3/8/8/4q3/8/8/8/4K2R w - - 0 1', spec, force);
    g.turnColor = 'b'; g.ep = -1;
    const before = g.fen(), n0 = g.moves().length;
    const r = g.move('Qxe1');
    check(r && r.captured === 'k', `(${label}) o rascunho enxerga a captura do rei`);
    g.undo();
    same(g.fen(), before, `(${label}) undo() desfaz a captura do rei`);
    same(g.moves().length, n0, `(${label}) mesmos lances depois do undo`);
    const a = g.move('Kd7');
    g.turnColor = 'b'; g.ep = -1;
    const b = g.move('Kc7');
    check(a && b && a.color === 'b' && b.color === 'b', `(${label}) o bot joga dois lances seguidos no rascunho`);
  }

  console.log(bad ? `\n${ok} ok · ${bad} FALHA(S)` : `\n${ok} verificações · tudo certo`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
