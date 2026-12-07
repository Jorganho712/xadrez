/* =====================================================================
   Trilha do Xadrez — Telas de conta (entrar, criar conta, minha conta)
   A lógica fica em accounts.js; aqui só há a interface.
   Todo nome de conta é escapado (U.esc) antes de ir para o HTML.
   ===================================================================== */
(function (global) {
  'use strict';
  const { $, $$, esc, icon } = U;
  let seq = 0;

  /* ---------- Peças de formulário ---------- */
  function field({ name, label, type = 'text', auto = '', max = 128 }) {
    const id = `acct-f${++seq}`;
    const input = `<input class="input" id="${id}" name="${name}" type="${type}" autocomplete="${auto}" maxlength="${max}" autocapitalize="off" spellcheck="false" required>`;
    const control = type === 'password'
      ? `<div class="pw">${input}<button type="button" class="pw-toggle" data-pw="${id}" aria-label="Mostrar senha" title="Mostrar senha">${icon('eye')}</button></div>`
      : input;
    return `<div class="acct-field"><label for="${id}">${esc(label)}</label>${control}</div>`;
  }

  /** Liga o botão de mostrar/ocultar senha, o cancelar e o envio (com "Aguarde…" e erro na tela). */
  function wireForm(m, onSubmit) {
    const form = $('form', m.body);
    $$('[data-pw]', form).forEach((b) => {
      b.onclick = () => {
        const input = $('#' + b.dataset.pw, form);
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        b.classList.toggle('on', show);
        b.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
        b.title = show ? 'Ocultar senha' : 'Mostrar senha';
        input.focus();
      };
    });
    const cancel = $('[data-a="cancel"]', form);
    if (cancel) cancel.onclick = () => m.close();
    const err = $('.acct-err', form), btn = $('[type="submit"]', form), label = $('span', btn);
    const showError = (msg) => { err.textContent = msg || ''; err.hidden = !msg; };
    form.addEventListener('input', () => { if (!err.hidden) showError(''); }); // some com o erro assim que a pessoa corrige
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (btn.disabled) return;
      showError('');
      const values = Object.fromEntries(new FormData(form).entries());
      const prev = label.textContent;
      btn.disabled = true;
      label.textContent = 'Aguarde…';
      try { await onSubmit(values, form); }
      catch (ex) {
        showError(ex && ex.message ? ex.message : 'Algo deu errado. Tente de novo.');
        btn.disabled = false;
        label.textContent = prev;
        const pw = $('input[type="password"]', form);
        if (pw) { pw.select(); pw.focus(); }
      }
    });
    return { form, showError };
  }

  /** Modal de formulário simples. Resolve com o retorno de onSubmit, ou null se for fechado. */
  function formModal({ title, intro = '', fields, submit = 'Confirmar', danger = false, onSubmit }) {
    return new Promise((resolve) => {
      let settled = false;
      const m = U.modal({
        title,
        body: `<form class="acct-form" novalidate>${intro ? `<p class="acct-intro">${intro}</p>` : ''}${fields.map(field).join('')}
          <p class="acct-err" role="alert" hidden></p>
          <div class="acct-actions"><button type="button" class="btn ghost" data-a="cancel"><span>Cancelar</span></button>
          <button type="submit" class="btn ${danger ? 'danger' : 'primary'}"><span>${esc(submit)}</span></button></div></form>`,
        onClose: () => { if (!settled) resolve(null); },
      });
      wireForm(m, async (values) => {
        const r = await onSubmit(values);
        settled = true;
        resolve(r === undefined ? true : r);
        m.close();
      });
    });
  }

  const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'conta';

  /* ---------- Entrar / Criar conta ---------- */
  function openAuth(mode = 'login') {
    if (!Accounts.supported()) {
      U.modal({ title: 'Contas indisponíveis', body: `<p>Este navegador não permite criar contas aqui. Abra o site por <b>https://</b> (ou <b>localhost</b>) em um navegador atual.</p>`, actions: [{ label: 'Entendi', kind: 'primary' }] });
      return;
    }
    const known = Accounts.list();
    const carryOk = Store.hasProgress();
    const m = U.modal({
      title: 'Sua conta',
      body: `
        <div class="seg acct-tabs" role="tablist">
          <button type="button" role="tab" data-t="login">Entrar</button>
          <button type="button" role="tab" data-t="signup">Criar conta</button>
        </div>
        <form class="acct-form" novalidate>
          ${field({ name: 'username', label: 'Nome', auto: 'username', max: Accounts.NAME_MAX })}
          <div class="acct-known" hidden>${known.map((a) => `<button type="button" class="tag" data-name="${esc(a.name)}">${icon('user')}${esc(a.name)}</button>`).join('')}</div>
          ${field({ name: 'password', label: 'Senha', type: 'password', auto: 'current-password' })}
          <label class="acct-carry" hidden><input type="checkbox" name="carry" checked><span>Levar o progresso atual deste navegador para a conta</span></label>
          <p class="acct-err" role="alert" hidden></p>
          <p class="acct-note"></p>
          <div class="acct-actions"><button type="button" class="btn ghost" data-a="cancel"><span>Cancelar</span></button>
          <button type="submit" class="btn primary"><span></span></button></div>
          <button type="button" class="acct-link" data-a="import">Tenho um arquivo de conta</button>
        </form>`,
    });
    let current = mode;
    const { form, showError } = wireForm(m, async (v) => {
      const acc = current === 'login'
        ? await Accounts.login(v.username, v.password)
        : await Accounts.create(v.username, v.password, { carry: carryOk && v.carry === 'on' });
      m.close();
      U.toast(current === 'login' ? `Olá de novo, ${acc.name}!` : `Conta criada. Olá, ${acc.name}! Seu progresso agora fica salvo nela.`, 'ok', 3400);
    });
    const user = $('[name="username"]', form), pass = $('[name="password"]', form);
    const setMode = (md, focus = true) => {
      current = md;
      $$('.acct-tabs [data-t]', m.body).forEach((b) => { const on = b.dataset.t === md; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      $('[type="submit"] span', form).textContent = md === 'login' ? 'Entrar' : 'Criar conta';
      pass.setAttribute('autocomplete', md === 'login' ? 'current-password' : 'new-password');
      $('.acct-carry', form).hidden = !(md === 'signup' && carryOk);
      $('.acct-known', form).hidden = !(md === 'login' && known.length);
      $('.acct-note', form).textContent = md === 'login'
        ? 'Sua conta fica salva neste aparelho. Nada é enviado pela internet.'
        : 'Só nome e senha. A conta fica salva neste aparelho e nada é enviado pela internet. Não dá para recuperar a senha: anote-a ou baixe o arquivo da conta depois.';
      showError('');
      if (focus) user.focus();
    };
    $$('.acct-tabs [data-t]', m.body).forEach((b) => b.onclick = () => setMode(b.dataset.t));
    $$('.acct-known [data-name]', form).forEach((b) => b.onclick = () => { user.value = b.dataset.name; pass.focus(); });
    $('[data-a="import"]', form).onclick = () => { m.close(); importFlow(); };
    setMode(mode === 'signup' ? 'signup' : 'login', false);
  }

  /* ---------- Importar arquivo de conta ---------- */
  async function importFlow() {
    const f = await U.pickFile('.json,application/json');
    if (!f) return;
    let head;
    try { head = Accounts.peekFile(f.text); } catch (e) { U.toast(e.message, 'bad', 3500); return; }
    const done = await formModal({
      title: 'Importar conta',
      intro: `Arquivo da conta <b>${esc(head.name)}</b>. Digite a senha dela para abrir.`,
      fields: [{ name: 'password', label: 'Senha da conta', type: 'password', auto: 'current-password' }],
      submit: 'Importar',
      onSubmit: async ({ password }) => {
        try { return await Accounts.importFile(f.text, password); }
        catch (e) {
          if (e.code !== 'EXISTS') throw e;
          const yes = await U.confirm(`Já existe uma conta **${head.name}** neste aparelho. Substituir o progresso dela pelo do arquivo?`, { ok: 'Substituir', danger: true, title: 'Conta já existe' });
          if (!yes) throw new Error('Importação cancelada. Nada foi alterado.');
          return Accounts.importFile(f.text, password, { replace: true });
        }
      },
    });
    if (done && done.name) U.toast(`Conta ${done.name} importada. Olá!`, 'ok', 3400);
  }

  /* ---------- Minha conta ---------- */
  function openMe() {
    const acc = Accounts.current();
    if (!acc) { openAuth('login'); return; }
    const d = Store.get(), p = d.profile;
    const done = Object.values(d.progress).filter((x) => x.done).length;
    const m = U.modal({
      title: 'Minha conta',
      body: `
        <div class="acct-me">
          <div class="acct-me-head"><span class="acct-av lg">${esc(p.avatar || '♞')}</span><div><b>${esc(acc.name)}</b><small>Conta criada em ${U.fmtDate(acc.created)}</small></div></div>
          <p class="acct-saved">${icon('check')}<span>Seu progresso é salvo automaticamente neste aparelho.</span></p>
          <div class="acct-mini"><span>⚡ ${esc(p.xp)} XP</span><span>📚 ${done} lições</span><span>📝 ${d.notebook.length} no caderno</span></div>
          <div class="acct-list">
            <button type="button" class="btn ghost" data-a="export">${icon('download')}<span>Baixar arquivo da conta</span></button>
            <button type="button" class="btn ghost" data-a="pw">${icon('lock')}<span>Trocar senha</span></button>
            <button type="button" class="btn ghost" data-a="logout">${icon('x')}<span>Sair</span></button>
            <button type="button" class="btn danger" data-a="delete">${icon('trash')}<span>Excluir conta</span></button>
          </div>
          <p class="acct-note">Para usar a conta em outro aparelho: baixe o arquivo aqui e, no outro aparelho, use <b>Entrar → Tenho um arquivo de conta</b>. Se esquecer a senha, não há como recuperá-la.</p>
        </div>`,
    });
    $('[data-a="logout"]', m.body).onclick = () => { Accounts.logout(); m.close(); U.toast('Você saiu da conta. O progresso continua salvo nela.', 'info', 3200); };
    $('[data-a="export"]', m.body).onclick = async () => {
      m.close();
      const ok = await formModal({
        title: 'Baixar arquivo da conta',
        intro: 'O arquivo é protegido pela senha da conta: só abre com ela. Digite a senha para continuar.',
        fields: [{ name: 'password', label: 'Senha da conta', type: 'password', auto: 'current-password' }],
        submit: 'Baixar',
        onSubmit: async ({ password }) => { U.download(`trilha-conta-${slug(acc.name)}.json`, await Accounts.exportFile(password)); },
      });
      if (ok) U.toast('Arquivo da conta baixado. Guarde-o em um lugar seguro.', 'ok', 3400);
    };
    $('[data-a="pw"]', m.body).onclick = async () => {
      m.close();
      const ok = await formModal({
        title: 'Trocar senha',
        fields: [
          { name: 'old', label: 'Senha atual', type: 'password', auto: 'current-password' },
          { name: 'next', label: 'Senha nova', type: 'password', auto: 'new-password' },
        ],
        submit: 'Trocar senha',
        onSubmit: ({ old, next }) => Accounts.changePassword(old, next),
      });
      if (ok) U.toast('Senha trocada. Arquivos de conta antigos continuam com a senha antiga.', 'ok', 4200);
    };
    $('[data-a="delete"]', m.body).onclick = async () => {
      m.close();
      const ok = await formModal({
        title: 'Excluir conta',
        intro: `Isso apaga a conta <b>${esc(acc.name)}</b> e <b>todo o progresso dela deste aparelho</b>. Não dá para desfazer. Baixe o arquivo da conta antes, se quiser guardar uma cópia.`,
        fields: [{ name: 'password', label: 'Digite a senha para confirmar', type: 'password', auto: 'current-password' }],
        submit: 'Excluir conta', danger: true,
        onSubmit: ({ password }) => Accounts.remove(password),
      });
      if (ok) U.toast('Conta excluída.', 'info', 3000);
    };
  }

  /* ---------- Peças usadas em outras telas ---------- */
  function chipHTML() {
    const acc = Accounts.current();
    if (!acc && !Accounts.supported()) return '';
    if (!acc) return `<button type="button" class="acct-chip out" data-acct="chip" title="Entrar ou criar conta" aria-label="Entrar ou criar conta">${icon('user')}<span class="acct-label">Entrar</span></button>`;
    return `<button type="button" class="acct-chip" data-acct="chip" title="Minha conta: ${esc(acc.name)}" aria-label="Minha conta: ${esc(acc.name)}"><span class="acct-av">${esc(Store.get().profile.avatar || '♞')}</span><span class="acct-label">${esc(acc.name)}</span></button>`;
  }

  function profileCard() {
    const acc = Accounts.current();
    if (!acc && !Accounts.supported()) return '';
    if (acc) {
      return `<div class="card acct-card"><span class="acct-card-ic">${icon('check')}</span>
        <div><b>Conectado como ${esc(acc.name)}</b><p class="muted small">Seu progresso, seu caderno e seus temas ficam salvos nesta conta, neste aparelho.</p></div>
        <div class="row"><button type="button" class="btn ghost sm" data-acct="menu">${icon('user')}<span>Minha conta</span></button></div></div>`;
    }
    return `<div class="card acct-card"><span class="acct-card-ic">${icon('user')}</span>
      <div><b>Você está como convidado</b><p class="muted small">Crie uma conta só com nome e senha para guardar seu progresso, seu caderno e seus temas separados dos de outras pessoas.</p></div>
      <div class="row"><button type="button" class="btn primary sm" data-acct="signup"><span>Criar conta</span></button><button type="button" class="btn ghost sm" data-acct="login"><span>Entrar</span></button></div></div>`;
  }

  // Um único ouvinte para todo botão com data-acct (barra superior, perfil…)
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-acct]');
    if (!b) return;
    const a = b.dataset.acct;
    if (a === 'chip') { if (Accounts.current()) openMe(); else openAuth('login'); }
    else if (a === 'menu') openMe();
    else if (a === 'login' || a === 'signup') openAuth(a);
  });

  global.AccountsUI = { openAuth, openMe, importFlow, chipHTML, profileCard };
})(window);
