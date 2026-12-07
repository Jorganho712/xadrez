/* =====================================================================
   Trilha do Xadrez — Contas (só nome e senha)

   COMO FUNCIONA
   - O site é estático (GitHub Pages): não existe servidor. As contas ficam
     no localStorage DESTE navegador, e nada é enviado pela internet.
   - Cada conta tem o próprio progresso, caderno e temas (uma "gaveta" do
     localStorage). Sem conta, o progresso fica no modo "convidado".
   - A senha NUNCA é guardada: só um hash PBKDF2-SHA256 com sal aleatório.
   - Para levar a conta a outro aparelho: "arquivo da conta", criptografado
     com AES-GCM usando uma chave derivada da senha.

   LIMITE HONESTO: como os dados ficam no navegador, a senha separa os
   perfis e evita mexidas acidentais, mas não protege contra quem tem acesso
   ao aparelho (DevTools). Não há "esqueci a senha": sem servidor, não há
   como recuperá-la.
   ===================================================================== */
(function (global) {
  'use strict';

  const REG_KEY = 'trilha-xadrez:contas:v1';   // { v, list: [conta], session: id | null }
  const DATA_PREFIX = 'trilha-xadrez:conta:';  // + id → estado da conta (mesmo formato do Store)
  const ITER = 210000;                         // iterações do PBKDF2
  const MIN_ITER = 50000, MAX_ITER = 1000000;  // limites aceitos ao importar um arquivo
  const NAME_MIN = 3, NAME_MAX = 20, PW_MIN = 4, PW_MAX = 128;
  const NAME_RE = /^[\p{L}\p{N}](?:[\p{L}\p{N} ._-]*[\p{L}\p{N}])?$/u;
  const MSG_UNSUPPORTED = 'Este navegador não permite criar contas aqui. Abra o site por https:// (ou localhost) em um navegador atual.';

  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const listeners = new Set();
  let activeId = null;     // conta em uso nesta aba (null = convidado)
  let started = false;

  const fail = (code, message) => Object.assign(new Error(message), { code });

  /* ---------- Cripto ---------- */
  const supported = () => !!(global.crypto && global.crypto.subtle && global.crypto.getRandomValues && global.TextEncoder);
  const rand = (n) => global.crypto.getRandomValues(new Uint8Array(n));
  const toHex = (a) => Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
  function toB64(buf) {
    const a = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function fromB64(s) {
    const bin = atob(s);
    const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  }
  /** Comparação sem atalho: não revela em que posição o hash difere. */
  function same(a, b) {
    if (a.length !== b.length) return false;
    let d = 0;
    for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
  }
  const baseKey = (pw) => global.crypto.subtle.importKey('raw', enc.encode(String(pw == null ? '' : pw).normalize('NFKC')), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
  async function hashPw(pw, salt, iter) {
    const bits = await global.crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, await baseKey(pw), 256);
    return toB64(bits);
  }
  async function aesKey(pw, salt, iter) {
    return global.crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, await baseKey(pw), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  /* ---------- Nome e senha ---------- */
  const normName = (raw) => String(raw == null ? '' : raw).normalize('NFKC').replace(/\s+/g, ' ').trim();
  function checkName(raw) {
    const name = normName(raw);
    if (!name) return { ok: false, error: 'Digite um nome.' };
    if (name.length < NAME_MIN || name.length > NAME_MAX) return { ok: false, error: `O nome precisa ter de ${NAME_MIN} a ${NAME_MAX} caracteres.` };
    if (!NAME_RE.test(name)) return { ok: false, error: 'Use só letras, números, espaço, ponto, hífen ou sublinhado, começando e terminando com letra ou número.' };
    return { ok: true, name, key: name.toLowerCase() };
  }
  function checkPassword(pw) {
    if (typeof pw !== 'string' || pw.length < PW_MIN) return `A senha precisa ter pelo menos ${PW_MIN} caracteres.`;
    if (pw.length > PW_MAX) return `A senha pode ter no máximo ${PW_MAX} caracteres.`;
    return null;
  }

  /* ---------- Registro das contas ---------- */
  const dataKey = (id) => DATA_PREFIX + id;
  const isRec = (a) => a && typeof a === 'object' && ['id', 'name', 'key', 'salt', 'hash'].every((k) => typeof a[k] === 'string') && Number.isFinite(a.iter);
  function readReg() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(REG_KEY) || 'null');
      if (raw && raw.v === 1 && Array.isArray(raw.list)) return { v: 1, list: raw.list.filter(isRec), session: typeof raw.session === 'string' ? raw.session : null };
    } catch (e) { /* registro corrompido: começa vazio */ }
    return { v: 1, list: [], session: null };
  }
  function writeReg(reg) {
    try { global.localStorage.setItem(REG_KEY, JSON.stringify(reg)); }
    catch (e) { throw fail('STORAGE', 'Não foi possível salvar a conta (armazenamento do navegador cheio ou bloqueado).'); }
  }
  const pub = (a) => (a ? { id: a.id, name: a.name, key: a.key, created: a.created, last: a.last } : null);
  const record = (id) => readReg().list.find((a) => a.id === id) || null;
  function requireCurrent() {
    const acc = activeId && record(activeId);
    if (!acc) throw fail('NO_SESSION', 'Você não está em nenhuma conta.');
    return acc;
  }
  const verify = async (acc, pw) => same(await hashPw(pw, fromB64(acc.salt), acc.iter), acc.hash);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function emit() { listeners.forEach((fn) => { try { fn(current()); } catch (e) { console.error(e); } }); }
  /** Passa a usar o progresso de uma conta (ou do convidado, se acc for null). */
  function activate(acc) {
    activeId = acc ? acc.id : null;
    global.Store.useKey(acc ? dataKey(acc.id) : global.Store.GUEST_KEY);
  }
  /** Garante que a conta tenha dados salvos (se a gaveta sumiu, recomeça do zero com o nome dela). */
  function ensureData(acc) {
    if (global.Store.peek(dataKey(acc.id))) return;
    global.Store.poke(dataKey(acc.id), global.Store.fresh({ profile: { name: acc.name } }));
  }

  /* ---------- API ---------- */
  function init() {
    const reg = readReg();
    const acc = reg.session ? reg.list.find((a) => a.id === reg.session) : null;
    if (reg.session && !acc) { reg.session = null; try { writeReg(reg); } catch (e) { /* segue como convidado */ } }
    activeId = acc ? acc.id : null;
    if (acc) { try { ensureData(acc); } catch (e) { /* segue */ } }
    global.Store.setKey(acc ? dataKey(acc.id) : global.Store.GUEST_KEY);
    if (!started && typeof global.addEventListener === 'function') {
      started = true;
      // Login/logout em outra aba: recarrega esta para não misturar progresso de contas diferentes.
      global.addEventListener('storage', (e) => {
        if (e.key !== REG_KEY) return;
        const s = readReg().session;
        if ((s || null) !== (activeId || null) && typeof global.location !== 'undefined') global.location.reload();
      });
    }
  }
  function current() { return activeId ? pub(record(activeId)) : null; }
  const list = () => readReg().list.map(pub);
  const on = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

  /** Cria a conta e já entra nela. opts.carry: leva o progresso atual (convidado) para a conta. */
  async function create(rawName, password, opts = {}) {
    if (!supported()) throw fail('UNSUPPORTED', MSG_UNSUPPORTED);
    const n = checkName(rawName);
    if (!n.ok) throw fail('INVALID', n.error);
    const pe = checkPassword(password);
    if (pe) throw fail('INVALID', pe);
    const taken = () => fail('EXISTS', 'Esse nome já está em uso neste aparelho. Escolha outro ou entre na conta.');
    if (readReg().list.some((a) => a.key === n.key)) throw taken();
    const salt = rand(16);
    const hash = await hashPw(password, salt, ITER);
    const reg = readReg(); // relê: outra aba pode ter criado a mesma conta enquanto calculávamos
    if (reg.list.some((a) => a.key === n.key)) throw taken();
    const acc = { id: toHex(rand(8)), name: n.name, key: n.key, iter: ITER, salt: toB64(salt), hash, created: Date.now(), last: Date.now() };
    const cur = global.Store.get();
    const st = opts.carry ? clone(cur) : global.Store.fresh({ settings: clone(cur.settings) });
    if (!opts.carry || !st.profile.name || st.profile.name === 'Estudante') st.profile.name = n.name;
    try { global.Store.poke(dataKey(acc.id), st); }
    catch (e) { throw fail('STORAGE', 'Não foi possível salvar a conta (armazenamento do navegador cheio ou bloqueado).'); }
    reg.list.push(acc);
    reg.session = acc.id;
    writeReg(reg);
    activate(acc);
    emit();
    return pub(acc);
  }

  async function login(rawName, password) {
    if (!supported()) throw fail('UNSUPPORTED', MSG_UNSUPPORTED);
    const bad = () => fail('BAD', 'Nome ou senha incorretos.');
    const n = checkName(rawName);
    const found = n.ok ? readReg().list.find((a) => a.key === n.key) : null;
    if (!found) { await hashPw(password, rand(16), ITER); throw bad(); } // mesmo tempo de espera, exista a conta ou não
    if (!(await verify(found, password))) throw bad();
    const reg = readReg();
    const acc = reg.list.find((a) => a.id === found.id);
    if (!acc) throw bad();
    acc.last = Date.now();
    reg.session = acc.id;
    writeReg(reg);
    ensureData(acc);
    activate(acc);
    emit();
    return pub(acc);
  }

  function logout() {
    const reg = readReg();
    reg.session = null;
    writeReg(reg);
    activate(null);
    emit();
  }

  async function changePassword(oldPw, newPw) {
    const acc = requireCurrent();
    if (!(await verify(acc, oldPw))) throw fail('BAD', 'A senha atual está incorreta.');
    const pe = checkPassword(newPw);
    if (pe) throw fail('INVALID', pe);
    const salt = rand(16);
    const hash = await hashPw(newPw, salt, ITER);
    const reg = readReg();
    const a = reg.list.find((x) => x.id === acc.id);
    if (!a) throw fail('NO_SESSION', 'Conta não encontrada.');
    Object.assign(a, { salt: toB64(salt), hash, iter: ITER });
    writeReg(reg);
  }

  /** Exclui a conta atual e o progresso dela deste aparelho. */
  async function remove(password) {
    const acc = requireCurrent();
    if (!(await verify(acc, password))) throw fail('BAD', 'Senha incorreta.');
    const reg = readReg();
    reg.list = reg.list.filter((a) => a.id !== acc.id);
    reg.session = null;
    writeReg(reg);
    global.Store.drop(dataKey(acc.id));
    activate(null);
    emit();
  }

  /* ---------- Arquivo da conta (para levar a outro aparelho) ---------- */
  async function exportFile(password) {
    if (!supported()) throw fail('UNSUPPORTED', MSG_UNSUPPORTED);
    const acc = requireCurrent();
    if (!(await verify(acc, password))) throw fail('BAD', 'Senha incorreta.');
    const salt = rand(16), iv = rand(12);
    const key = await aesKey(password, salt, ITER);
    const plain = enc.encode(JSON.stringify({ name: acc.name, created: acc.created, state: global.Store.get() }));
    const ct = await global.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
    return JSON.stringify({ app: 'trilha-xadrez', kind: 'account', v: 1, name: acc.name, iter: ITER, salt: toB64(salt), iv: toB64(iv), data: toB64(ct) });
  }

  /** Lê o cabeçalho do arquivo (sem a senha). Retorna { name } ou lança 'INVALID'. */
  function peekFile(text) {
    const bad = () => fail('INVALID', 'Este arquivo não é uma conta da Trilha do Xadrez.');
    let f;
    try { f = JSON.parse(text); } catch (e) { throw bad(); }
    if (!f || f.app !== 'trilha-xadrez' || f.kind !== 'account' || f.v !== 1) throw bad();
    if (!Number.isInteger(f.iter) || f.iter < MIN_ITER || f.iter > MAX_ITER) throw bad();
    if (!['name', 'salt', 'iv', 'data'].every((k) => typeof f[k] === 'string' && f[k])) throw bad();
    const n = checkName(f.name);
    if (!n.ok) throw bad();
    try { fromB64(f.salt); fromB64(f.iv); fromB64(f.data); } catch (e) { throw bad(); }
    return { name: n.name, key: n.key, file: f };
  }

  /** Cria (ou, com opts.replace, substitui) a conta do arquivo neste aparelho e entra nela. */
  async function importFile(text, password, opts = {}) {
    if (!supported()) throw fail('UNSUPPORTED', MSG_UNSUPPORTED);
    const { name, key, file } = peekFile(text);
    let obj;
    try {
      const k = await aesKey(password, fromB64(file.salt), file.iter);
      obj = JSON.parse(dec.decode(await global.crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(file.iv) }, k, fromB64(file.data))));
    } catch (e) { throw fail('BAD', 'Senha incorreta ou arquivo danificado.'); }
    if (!obj || typeof obj.state !== 'object' || !obj.state || !obj.state.profile) throw fail('INVALID', 'O arquivo não tem um progresso válido.');
    const existing = readReg().list.find((a) => a.key === key);
    if (existing && !opts.replace) throw fail('EXISTS', `Já existe uma conta “${existing.name}” neste aparelho.`);
    const salt = rand(16);
    const hash = await hashPw(password, salt, ITER);
    const reg = readReg();
    let acc = reg.list.find((a) => a.key === key);
    if (acc) Object.assign(acc, { salt: toB64(salt), hash, iter: ITER, last: Date.now() });
    else {
      acc = { id: toHex(rand(8)), name, key, iter: ITER, salt: toB64(salt), hash, created: Number.isFinite(obj.created) ? obj.created : Date.now(), last: Date.now() };
      reg.list.push(acc);
    }
    try { global.Store.poke(dataKey(acc.id), obj.state); }
    catch (e) { throw fail('STORAGE', 'Não foi possível salvar a conta (armazenamento do navegador cheio ou bloqueado).'); }
    reg.session = acc.id;
    writeReg(reg);
    activate(acc);
    emit();
    return pub(acc);
  }

  const Accounts = {
    supported, init, current, list, on, checkName, checkPassword, create, login, logout, changePassword, remove,
    exportFile, peekFile, importFile, NAME_MAX, PW_MIN, REG_KEY,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Accounts;
  global.Accounts = Accounts;
})(typeof window !== 'undefined' ? window : globalThis);
