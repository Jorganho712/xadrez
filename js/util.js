/* =====================================================================
   Trilha do Xadrez — Utilitários (DOM, ícones, modais, avisos, sons)
   ===================================================================== */
(function (global) {
  'use strict';

  const U = {};
  U.$ = (s, r = document) => r.querySelector(s);
  U.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** Markdown mínimo: **negrito**, *itálico*, `código`, quebras de linha. */
  U.md = (s) => U.esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
  U.el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  U.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  U.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  U.fmtDate = (ts) => new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  U.fmtTime = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  U.debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  U.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); U.toast('Copiado para a área de transferência', 'ok'); }
    catch (e) { U.prompt('Copie o texto abaixo:', text, { readonly: true }); }
  };
  U.download = (filename, text, type = 'application/json') => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  U.pickFile = (accept) => new Promise((res) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept || '';
    i.onchange = () => {
      const f = i.files[0];
      if (!f) return res(null);
      const r = new FileReader();
      r.onload = () => res({ name: f.name, text: r.result });
      r.readAsText(f);
    };
    i.click();
  });

  /* ---------- Ícones (traço, 24x24) ---------- */
  const P = {
    learn: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    board: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/><path d="M9 7h6M9 10.5h4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.3 0 2-1 1.6-2.1-.4-1.2.4-2.4 1.7-2.4H18a3 3 0 0 0 3-3c0-5.6-4-10.5-9-10.5z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
    flame: '<path d="M12 22c4 0 7-2.7 7-6.6 0-3.3-2.2-5.6-3.6-7.3-.5 1.7-1.5 2.8-2.6 3.2.3-3.2-1-6.6-4.3-9.3.3 3.6-1.9 5.6-3.4 7.6A8 8 0 0 0 5 15.4C5 19.3 8 22 12 22z"/>',
    bolt: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>',
    heart: '<path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.8 4.5 7.3 4.5c2 0 3.5 1.1 4.7 2.7 1.2-1.6 2.7-2.7 4.7-2.7 3.5 0 5.7 3.3 4.5 6.7-1.7 4.7-9.2 9.3-9.2 9.3z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>',
    first: '<path d="m18 5-7 7 7 7M7 5v14"/>', last: '<path d="m6 5 7 7-7 7M17 5v14"/>',
    flip: '<path d="M7 4v14l-3-3M17 20V6l3 3"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    download: '<path d="M12 4v11m-5-5 5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V5m-5 5 5-5 5 5M4 20h16"/>',
    star: '<path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 17l-5.6 3 1.3-6.2L3 9.5l6.3-.7z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><rect x="9.5" y="9.5" width="5" height="5"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
    filter: '<path d="M4 5h16l-6 8v6l-4 2v-8z"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.4"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  };
  U.icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

  /* ---------- Avisos (toasts) ---------- */
  U.toast = (msg, type = 'info', ms = 2600) => {
    let root = document.getElementById('toasts');
    if (!root) { root = document.createElement('div'); root.id = 'toasts'; document.body.appendChild(root); }
    const t = U.el(`<div class="toast t-${type}">${U.esc(msg)}</div>`);
    root.appendChild(t);
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, ms);
  };

  /* ---------- Modais ---------- */
  U.modal = ({ title = '', body = '', actions = [], wide = false, onClose } = {}) => {
    const root = document.getElementById('modal-root') || document.body;
    const wrap = U.el(`<div class="modal-wrap"><div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${U.esc(title)}</h3><button class="icon-btn m-close" aria-label="Fechar">${U.icon('x')}</button></div>
      <div class="modal-body"></div><div class="modal-actions"></div></div></div>`);
    const bodyEl = wrap.querySelector('.modal-body');
    if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.appendChild(body);
    const close = (v) => {
      wrap.classList.remove('in');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => wrap.remove(), 200);
      if (onClose) onClose(v);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    const act = wrap.querySelector('.modal-actions');
    actions.forEach((a) => {
      const b = U.el(`<button class="btn ${a.kind || 'ghost'}">${a.icon ? U.icon(a.icon) : ''}<span>${U.esc(a.label)}</span></button>`);
      b.onclick = () => { const r = a.onClick ? a.onClick(bodyEl) : undefined; if (r !== false) close(a.value); };
      act.appendChild(b);
    });
    if (!actions.length) act.remove();
    wrap.querySelector('.m-close').onclick = () => close();
    wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });
    root.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('in'));
    const first = bodyEl.querySelector('input, textarea, select');
    if (first) setTimeout(() => first.focus(), 60);
    return { el: wrap, body: bodyEl, close };
  };

  U.confirm = (msg, { ok = 'Confirmar', danger = false, title = 'Confirmar' } = {}) => new Promise((res) => {
    let answered = false;
    U.modal({
      title, body: `<p>${U.md(msg)}</p>`,
      actions: [
        { label: 'Cancelar', kind: 'ghost', onClick: () => { answered = true; res(false); } },
        { label: ok, kind: danger ? 'danger' : 'primary', onClick: () => { answered = true; res(true); } },
      ],
      onClose: () => { if (!answered) res(false); },
    });
  });

  U.prompt = (label, value = '', { multiline = false, readonly = false, title = '', placeholder = '' } = {}) => new Promise((res) => {
    let answered = false;
    const field = multiline || readonly
      ? `<textarea class="input mono" rows="6" ${readonly ? 'readonly' : ''} placeholder="${U.esc(placeholder)}">${U.esc(value)}</textarea>`
      : `<input class="input" value="${U.esc(value)}" placeholder="${U.esc(placeholder)}">`;
    const m = U.modal({
      title: title || label, body: `${title ? `<p class="muted">${U.esc(label)}</p>` : ''}${field}`,
      actions: readonly ? [{ label: 'Fechar', kind: 'primary' }] : [
        { label: 'Cancelar', onClick: () => { answered = true; res(null); } },
        { label: 'OK', kind: 'primary', onClick: (b) => { answered = true; res(b.querySelector('input,textarea').value); } },
      ],
      onClose: () => { if (!answered) res(null); },
    });
    const f = m.body.querySelector('input,textarea');
    if (readonly) setTimeout(() => f.select(), 80);
    if (!multiline && !readonly) f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { answered = true; res(f.value); m.close(); } });
  });

  /* ---------- Confete ---------- */
  U.confetti = (n = 80) => {
    const root = document.createElement('div');
    root.className = 'confetti';
    const colors = ['#d4af61', '#f4dc9a', '#7fbf95', '#eef0e8', '#d98a5f', '#7ea7c4'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + 'vw';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = Math.random() * 0.6 + 's';
      s.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
      s.style.transform = `rotate(${Math.random() * 360}deg)`;
      root.appendChild(s);
    }
    document.body.appendChild(root);
    setTimeout(() => root.remove(), 3800);
  };

  global.U = U;

  /* ---------- Sons (Web Audio, sem arquivos) ---------- */
  const Sound = {
    enabled: () => !global.Store || Store.get().settings.sound,
    ctx: null,
    tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
      try {
        this.ctx = this.ctx || new (global.AudioContext || global.webkitAudioContext)();
        const t = this.ctx.currentTime + when;
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        o.connect(g).connect(this.ctx.destination);
        o.start(t); o.stop(t + dur + 0.02);
      } catch (e) { /* sem áudio */ }
    },
    play(kind) {
      if (!this.enabled()) return;
      if (kind && typeof kind === 'object') {
        kind = kind.san && /[+#]/.test(kind.san) ? 'check' : kind.captured ? 'capture' : 'move';
      }
      switch (kind) {
        case 'move': this.tone(420, 0.07, 'triangle', 0.16); break;
        case 'capture': this.tone(260, 0.09, 'square', 0.07); this.tone(180, 0.08, 'triangle', 0.12, 0.03); break;
        case 'check': this.tone(740, 0.1, 'triangle', 0.13); this.tone(980, 0.12, 'triangle', 0.1, 0.07); break;
        case 'correct': this.tone(660, 0.09, 'sine', 0.14); this.tone(990, 0.16, 'sine', 0.12, 0.08); break;
        case 'wrong': this.tone(200, 0.22, 'sawtooth', 0.06); this.tone(150, 0.25, 'sine', 0.1, 0.05); break;
        case 'complete': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.12, i * 0.1)); break;
        case 'click': this.tone(900, 0.03, 'sine', 0.05); break;
        default: break;
      }
    },
  };
  global.Sound = Sound;
})(window);
