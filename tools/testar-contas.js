#!/usr/bin/env node
/* Testa o sistema de contas (js/accounts.js + js/store.js) fora do navegador.
   Uso: node tools/testar-contas.js */
'use strict';
const path = require('path');

/* ---------- Ambiente falso de navegador ---------- */
function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    keys: () => [...m.keys()],
    raw: m,
  };
}
Object.defineProperty(globalThis, 'localStorage', { value: fakeStorage(), configurable: true, writable: true });
globalThis.window = globalThis;
globalThis.U = { toast() {}, uid: () => Math.random().toString(36).slice(2) };
require(path.join(__dirname, '..', 'js', 'store.js'));
const Accounts = require(path.join(__dirname, '..', 'js', 'accounts.js'));
const Store = globalThis.Store;

/* ---------- Mini framework ---------- */
let ok = 0, bad = 0;
const check = (cond, msg) => { if (cond) ok++; else { bad++; console.log('  ✗ FALHOU:', msg); } };
async function rejects(fn, code, msg) {
  try { await fn(); check(false, msg + ' (devia falhar)'); } catch (e) { check(e.code === code, `${msg} (esperado ${code}, veio ${e.code}: ${e.message})`); }
}
const reset = () => { localStorage.raw.clear(); Store.setKey(Store.GUEST_KEY); Store.load(); Accounts.init(); };

(async () => {
  console.log('Contas');

  /* --- validação --- */
  check(Accounts.checkName('Ana').ok, 'nome de 3 letras vale');
  check(Accounts.checkName('  Maria   da Silva ').name === 'Maria da Silva', 'espaços sobrando são limpos');
  check(Accounts.checkName('João_2').ok, 'acentos, número e sublinhado valem');
  check(!Accounts.checkName('ab').ok, 'nome curto demais');
  check(!Accounts.checkName('a'.repeat(21)).ok, 'nome longo demais');
  check(!Accounts.checkName('_ana').ok, 'não pode começar com símbolo');
  check(!Accounts.checkName('ana<script>').ok, 'sem caracteres perigosos');
  check(!Accounts.checkName('').ok, 'nome vazio');
  check(Accounts.checkPassword('abc') !== null, 'senha curta demais');
  check(Accounts.checkPassword('abcd') === null, 'senha de 4 vale');
  check(Accounts.checkPassword('x'.repeat(129)) !== null, 'senha longa demais');
  check(Accounts.supported(), 'WebCrypto disponível no Node');

  /* --- convidado → criar conta levando o progresso --- */
  reset();
  Store.addXP(40);
  Store.completeLesson('iniciante-fundamentos-1', { mistakes: 0 });
  Store.save();
  check(Store.get().profile.xp === 40, 'convidado tem 40 XP');
  let acc = await Accounts.create('Maria', 'senha123', { carry: true });
  check(acc.name === 'Maria' && Accounts.current().name === 'Maria', 'conta criada e ativa');
  check(Store.get().profile.xp === 40 && Store.isDone('iniciante-fundamentos-1'), 'progresso do convidado foi levado');
  check(Store.get().profile.name === 'Maria', 'nome do perfil virou o nome da conta');
  const reg = localStorage.getItem(Accounts.REG_KEY);
  check(!reg.includes('senha123'), 'a senha NÃO aparece em texto puro no registro');
  check(Store.key() !== Store.GUEST_KEY, 'Store passou a usar a gaveta da conta');
  Store.addXP(10);
  check(JSON.parse(localStorage.getItem(Store.key())).profile.xp === 50, 'progresso novo é salvo na gaveta da conta');
  check(JSON.parse(localStorage.getItem(Store.GUEST_KEY)).profile.xp === 40, 'o convidado NÃO foi alterado');

  /* --- sair e entrar --- */
  Accounts.logout();
  check(Accounts.current() === null && Store.key() === Store.GUEST_KEY, 'logout volta ao convidado');
  check(Store.get().profile.xp === 40, 'convidado continua com 40 XP');
  await rejects(() => Accounts.login('Maria', 'errada'), 'BAD', 'senha errada');
  await rejects(() => Accounts.login('Fulano', 'senha123'), 'BAD', 'conta inexistente');
  check(Accounts.current() === null, 'login falho não abre sessão');
  acc = await Accounts.login('  maria ', 'senha123');
  check(acc.name === 'Maria', 'login ignora maiúsculas e espaços do nome');
  check(Store.get().profile.xp === 50, 'progresso da conta voltou (50 XP)');

  /* --- reabrir o site (sessão lembrada) --- */
  Store.setKey(Store.GUEST_KEY); Accounts.init(); Store.load();
  check(Accounts.current() && Accounts.current().name === 'Maria' && Store.get().profile.xp === 50, 'sessão persiste ao reabrir');

  /* --- nome repetido, conta nova sem levar progresso --- */
  Accounts.logout();
  await rejects(() => Accounts.create('MARIA', 'outra-senha'), 'EXISTS', 'nome repetido (sem diferenciar maiúsculas)');
  await rejects(() => Accounts.create('Jo', 'abcd'), 'INVALID', 'nome inválido');
  await rejects(() => Accounts.create('Joana', 'abc'), 'INVALID', 'senha inválida');
  Store.setting('appTheme', 'light');
  await Accounts.create('Joana', 'abcd', { carry: false });
  check(Store.get().profile.xp === 0 && !Store.isDone('iniciante-fundamentos-1'), 'conta nova sem carry começa do zero');
  check(Store.get().settings.appTheme === 'light', 'conta nova herda o tema escolhido');
  check(Accounts.list().length === 2, 'duas contas neste aparelho');

  /* --- trocar senha --- */
  await rejects(() => Accounts.changePassword('errada', 'nova1234'), 'BAD', 'trocar senha com a atual errada');
  await rejects(() => Accounts.changePassword('abcd', 'xy'), 'INVALID', 'nova senha curta');
  await Accounts.changePassword('abcd', 'nova1234');
  Accounts.logout();
  await rejects(() => Accounts.login('Joana', 'abcd'), 'BAD', 'senha antiga deixou de valer');
  await Accounts.login('Joana', 'nova1234');
  check(Accounts.current().name === 'Joana', 'senha nova vale');

  /* --- arquivo da conta: exportar e importar em outro "aparelho" --- */
  await Accounts.login('Maria', 'senha123');
  Store.addXP(5); // 55
  await rejects(() => Accounts.exportFile('errada'), 'BAD', 'exportar com senha errada');
  const file = await Accounts.exportFile('senha123');
  check(!file.includes('senha123') && !file.includes('"xp"'), 'o arquivo é criptografado (sem senha nem progresso legível)');
  check(Accounts.peekFile(file).name === 'Maria', 'dá para ler o nome sem a senha');

  localStorage.raw.clear(); Store.setKey(Store.GUEST_KEY); Store.load(); Accounts.init(); // aparelho novo
  check(Accounts.list().length === 0, 'aparelho novo está vazio');
  await rejects(() => Accounts.importFile(file, 'errada'), 'BAD', 'importar com senha errada');
  const tampered = JSON.parse(file); tampered.data = tampered.data.slice(0, -8) + 'AAAAAAAA';
  await rejects(() => Accounts.importFile(JSON.stringify(tampered), 'senha123'), 'BAD', 'arquivo adulterado é recusado');
  await rejects(() => Accounts.importFile('{"oi":1}', 'senha123'), 'INVALID', 'arquivo que não é conta');
  await rejects(() => Accounts.importFile(JSON.stringify({ ...JSON.parse(file), iter: 5e9 }), 'senha123'), 'INVALID', 'iterações absurdas são recusadas');
  const imp = await Accounts.importFile(file, 'senha123');
  check(imp.name === 'Maria' && Store.get().profile.xp === 55, 'conta importada com o progresso (55 XP)');
  Accounts.logout();
  check((await Accounts.login('Maria', 'senha123')).name === 'Maria', 'login depois de importar funciona');
  await rejects(() => Accounts.importFile(file, 'senha123'), 'EXISTS', 'importar conta que já existe pede confirmação');
  Store.addXP(100);
  await Accounts.importFile(file, 'senha123', { replace: true });
  check(Store.get().profile.xp === 55, 'substituir volta ao progresso do arquivo');

  /* --- excluir conta --- */
  await rejects(() => Accounts.remove('errada'), 'BAD', 'excluir com senha errada');
  const dk = Store.key();
  await Accounts.remove('senha123');
  check(Accounts.current() === null && Store.key() === Store.GUEST_KEY, 'excluir volta ao convidado');
  check(localStorage.getItem(dk) === null, 'o progresso da conta foi apagado');
  check(Accounts.list().length === 0, 'a conta saiu da lista');
  await rejects(() => Accounts.login('Maria', 'senha123'), 'BAD', 'conta excluída não entra mais');

  /* --- registro corrompido --- */
  localStorage.setItem(Accounts.REG_KEY, '{lixo');
  Accounts.init();
  check(Accounts.list().length === 0 && Accounts.current() === null, 'registro corrompido vira convidado sem quebrar');

  console.log(bad ? `\n${ok} ok · ${bad} FALHA(S)` : `\n${ok} verificações · tudo certo`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
