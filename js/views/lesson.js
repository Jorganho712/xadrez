/* Trilha do Xadrez — Reprodutor de lições (estilo "uma etapa por vez") */
(function (global) {
  'use strict';
  const { $, $$, esc, icon, md } = U;
  const strip = (s) => String(s).replace(/[+#?!]+$/, '');
  const PRAISE = ['Excelente!', 'Muito bem!', 'Perfeito!', 'Mandou bem!', 'Isso aí!', 'Brilhante!', 'Correto!'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const parseArrows = (list) => (list || []).map((a) => { const [mv, color] = a.split(':'); return [mv.slice(0, 2), mv.slice(2, 4), color || 'main']; });

  class LessonPlayer {
    /**
     * @param {HTMLElement} el
     * @param {object} lesson  { id, title, steps, xp, practice? }
     * @param {object} opts    { onExit, practice }
     */
    constructor(el, lesson, opts = {}) {
      this.el = el;
      this.lesson = lesson;
      this.opts = opts;
      this.practice = !!opts.practice;
      this.queue = lesson.steps.map((step, idx) => ({ step, idx, retry: false, src: step._src || null }));
      this.total = this.queue.length;
      this.completed = 0;
      this.mistakes = 0;
      this.firstTry = { ok: 0, total: 0 };
      this.started = Date.now();
      this.destroyed = false;
      this._key = this.onKey.bind(this);
      document.addEventListener('keydown', this._key);
      this.build();
      if (!this.practice && Store.hearts().count <= 0) this.outOfHearts(true);
      else this.next();
    }

    destroy() {
      this.destroyed = true;
      document.removeEventListener('keydown', this._key);
      if (this.board) this.board.destroy();
    }

    build() {
      this.el.innerHTML = `<div class="lesson-screen">
        <div class="ls-top">
          <button class="icon-btn" data-act="exit" title="Sair">${icon('x')}</button>
          <div class="progress"><i style="width:0%"></i></div>
          <span class="stat-chip heart" data-hearts></span>
        </div>
        <div class="ls-body"><div class="ls-content"></div></div>
        <div class="ls-foot"><div class="ls-foot-inner"><div class="fb"></div><div class="fb-actions"></div></div></div>
      </div>`;
      this.root = $('.lesson-screen', this.el);
      this.content = $('.ls-content', this.root);
      this.foot = $('.ls-foot', this.root);
      $('[data-act="exit"]', this.root).onclick = () => this.exit();
      this.updateTop();
    }

    updateTop() {
      const pct = (this.completed / Math.max(1, this.total)) * 100;
      $('.ls-top .progress > i', this.root).style.width = pct + '%';
      const h = Store.hearts();
      const chip = $('[data-hearts]', this.root);
      chip.innerHTML = `${icon('heart')}${this.practice || h.infinite ? '∞' : h.count}`;
    }

    async exit() {
      if (this.finished) return this.opts.onExit && this.opts.onExit();
      const ok = await U.confirm('Sair agora? O progresso desta lição será perdido.', { ok: 'Sair', danger: true, title: 'Sair da lição' });
      if (ok && this.opts.onExit) this.opts.onExit();
    }

    onKey(e) {
      if (e.target.matches('input, textarea')) return;
      if (e.key === 'Enter') {
        const b = $('.fb-actions .btn.primary:not(:disabled), .fb-actions .btn.ok:not(:disabled), .fb-actions .btn.danger:not(:disabled)', this.root);
        if (b) { e.preventDefault(); b.click(); }
      } else if (/^[1-6]$/.test(e.key)) {
        const o = $$('.option', this.root)[Number(e.key) - 1];
        if (o && !o.disabled) o.click();
      }
    }

    /* ---------- Rodapé ---------- */
    setFoot(kind, { title = '', text = '', actions = [] } = {}) {
      this.foot.className = 'ls-foot' + (kind ? ' ' + kind : '');
      const fb = $('.fb', this.foot);
      if (kind === 'ok' || kind === 'bad') {
        fb.innerHTML = `<div class="fb-ic">${icon(kind === 'ok' ? 'check' : 'x')}</div><div><h3>${esc(title)}</h3>${text ? `<p>${md(text)}</p>` : ''}</div>`;
      } else {
        fb.innerHTML = text ? `<p class="muted" style="margin:0">${md(text)}</p>` : '';
      }
      const act = $('.fb-actions', this.foot);
      act.innerHTML = '';
      actions.forEach((a) => {
        const b = U.el(`<button class="btn ${a.kind || 'ghost'}" ${a.disabled ? 'disabled' : ''}>${a.icon ? icon(a.icon) : ''}<span>${esc(a.label)}</span></button>`);
        b.onclick = a.onClick;
        if (a.id) b.dataset.id = a.id;
        act.appendChild(b);
      });
    }

    /* ---------- Fluxo ---------- */
    next() {
      if (this.board) { this.board.destroy(); this.board = null; }
      const item = this.queue.shift();
      if (!item) return this.finish();
      this.item = item;
      this.erred = false;
      if (item.step.type !== 'info' && !item.retry) this.firstTry.total++;
      this.showStep(item);
    }

    advance() {
      this.completed++;
      this.updateTop();
      this.next();
    }

    registerMistake() {
      if (this.erred) return;
      this.erred = true;
      this.mistakes++;
      Store.get().profile.wrong++;
      const src = this.item.src || { lessonId: this.lesson.id, step: this.item.idx };
      Store.recordMistake(src.lessonId, src.step);
      if (!this.practice) {
        const left = Store.loseHeart();
        this.updateTop();
        if (left <= 0) setTimeout(() => this.outOfHearts(), 900);
      } else Store.save();
    }

    requeue() {
      if (this.item.retry || this.item.step.type === 'info' || this.item.step.type === 'play') return;
      this.queue.push(Object.assign({}, this.item, { retry: true }));
      this.total++;
    }

    success(text) {
      if (!this.erred && !this.item.retry) this.firstTry.ok++;
      if (!this.erred) Store.get().profile.correct++;
      if (!this.erred && this.item.src) Store.clearMistake(this.item.src.lessonId, this.item.src.step);
      if (this.erred) this.requeue();
      Store.save();
      Sound.play('correct');
      if (this.board) this.board.locked = true;
      this.setFoot('ok', {
        title: this.erred ? 'Resolvido!' : pick(PRAISE),
        text: text || this.item.step.explain || '',
        actions: [{ label: 'Continuar', kind: 'ok', onClick: () => this.advance() }],
      });
    }

    /* ---------- Etapas ---------- */
    showStep(item) {
      const s = item.step;
      const fen = Curriculum.fenOf(s);
      this.game = new Chess(fen);
      const hasBoard = s.type === 'move' || s.type === 'play' || !!(s.fen || s.moves || s.arrows || s.highlight);
      const userColor = s.userColor || this.game.turn();
      const orientation = s.orientation || (s.type === 'move' || s.type === 'play' ? userColor : 'w');

      const kinds = {
        info: '💡 Conceito', quiz: '❓ Pergunta',
        move: s.guided ? '📖 Aprenda a linha' : s.goal === 'mate' ? '♚ Xeque-mate' : '🧩 Exercício',
        play: '🤖 Contra o computador',
      };
      const turn = (s.type === 'move' || s.type === 'play')
        ? `<div class="turn-badge"><i class="${userColor}"></i>Você joga de ${userColor === 'w' ? 'brancas' : 'pretas'}</div>` : '';
      const title = s.type === 'info' ? (s.title || this.lesson.title) : s.text;
      const body = s.type === 'info' ? `<div class="ls-text">${md(s.text)}</div>` : '';

      this.content.innerHTML = `<div class="ls-grid ${hasBoard ? '' : 'no-board'}">
        ${hasBoard ? `<div class="ls-board-wrap"><div class="board-el"></div>
          <div class="ls-board-tools">
            <div class="row"><button class="icon-btn" data-t="flip" title="Girar tabuleiro">${icon('flip')}</button>
            <button class="icon-btn" data-t="save" title="Salvar posição no caderno">${icon('save')}</button></div>
            <div class="row" data-t="extra"></div>
          </div></div>` : ''}
        <div class="ls-panel">
          <div class="ls-kind">${kinds[s.type]}${item.retry ? ' · revisão' : ''}</div>
          <h2>${md(title)}</h2>
          ${turn}${body}
          <div data-slot></div>
        </div>
      </div>`;

      if (hasBoard) {
        this.board = new Board($('.board-el', this.content), {
          game: this.game, orientation, interactive: false, movable: userColor,
          onMove: (mv, info) => this.onUserMove(mv, info),
        });
        this.board.setArrows(parseArrows(s.arrows));
        const marks = {};
        (s.highlight || []).forEach((q) => { marks[q] = 'focus'; });
        this.board.setMarks(marks);
        $('[data-t="flip"]', this.content).onclick = () => this.board.flip();
        $('[data-t="save"]', this.content).onclick = () => {
          Store.addNote({
            type: 'position', title: `${this.lesson.title} — etapa ${item.idx + 1}`, fen: this.game.fen(),
            notes: (s.title ? s.title + '\n' : '') + (s.text || ''), tags: ['lição', Curriculum.MODULES[this.lesson.moduleId] ? Curriculum.MODULES[this.lesson.moduleId].name.toLowerCase() : 'treino'],
            source: this.lesson.title,
          });
          U.toast('Posição salva no caderno 📝', 'ok');
        };
      }

      if (s.type === 'info') this.setFoot('', { actions: [{ label: 'Continuar', kind: 'primary', onClick: () => this.advance() }] });
      else if (s.type === 'quiz') this.startQuiz(s);
      else if (s.type === 'move') this.startMove(s, userColor);
      else if (s.type === 'play') this.startPlay(s, userColor);
    }

    /* ----- Pergunta ----- */
    startQuiz(s) {
      const slot = $('[data-slot]', this.content);
      slot.innerHTML = `<div class="options">${s.options.map((o, i) =>
        `<button class="option" data-i="${i}"><span class="key">${i + 1}</span><span>${md(o)}</span></button>`).join('')}</div>`;
      let sel = null;
      const check = () => {
        const ok = sel === s.answer;
        $$('.option', slot).forEach((b, i) => {
          b.disabled = true;
          if (i === s.answer) b.classList.add('right');
          else if (i === sel) b.classList.add('wrong');
        });
        if (ok) this.success();
        else {
          this.registerMistake();
          this.requeue();
          Sound.play('wrong');
          this.setFoot('bad', {
            title: 'Resposta correta:', text: `**${s.options[s.answer]}**${s.explain ? '\n' + s.explain : ''}`,
            actions: [{ label: 'Continuar', kind: 'danger', onClick: () => this.advance() }],
          });
        }
      };
      const foot = () => this.setFoot('', { text: 'Escolha uma resposta (atalhos: 1–' + s.options.length + ').', actions: [{ label: 'Verificar', kind: 'primary', disabled: sel == null, onClick: check }] });
      $$('.option', slot).forEach((b) => b.onclick = () => {
        sel = Number(b.dataset.i);
        $$('.option', slot).forEach((x) => x.classList.toggle('sel', x === b));
        Sound.play('click');
        foot();
      });
      foot();
    }

    /* ----- Exercício de lance ----- */
    startMove(s, userColor) {
      this.sol = s.solution;
      this.ply = 0;
      this.userColor = userColor;
      const extra = $('[data-t="extra"]', this.content);
      extra.innerHTML = `<button class="btn ghost sm" data-t="hint">${icon('bulb')}<span>Dica</span></button>`;
      $('[data-t="hint"]', extra).onclick = () => this.hint();
      const nUser = this.sol.filter((_, k) => (k % 2 === 0) === (this.game.turn() === userColor)).length;
      if (s.goal === 'mate') $('.ls-kind', this.content).textContent = `♚ Mate em ${nUser}`;
      this.idleFoot();
      if (this.game.turn() !== userColor) {
        this.board.locked = true;
        this.board.setInteractive(true);
        setTimeout(() => this.playOpponent(), 700);
      } else this.awaitUser();
    }

    idleFoot() {
      const s = this.item.step;
      this.setFoot('', {
        text: s.guided ? 'Siga as setas no tabuleiro.' : 'Faça seu lance no tabuleiro (clique ou arraste).',
        actions: [{ label: 'Ver solução', kind: 'ghost', icon: 'eye', onClick: () => this.showSolution() }],
      });
    }

    expected() { const it = this.sol[this.ply]; return Array.isArray(it) ? it : [it]; }

    awaitUser() {
      if (this.destroyed) return;
      this.board.locked = false;
      this.board.setInteractive(true);
      if (this.item.step.guided) {
        const t = new Chess(this.game.fen());
        const m = t.move(this.expected()[0]);
        if (m) this.board.setArrows([[m.from, m.to, 'main']]);
      } else this.board.setArrows([]);
    }

    playOpponent() {
      if (this.destroyed || !this.board) return;
      const m = this.game.move(this.expected()[0]);
      this.ply++;
      if (m) { this.board.setLastMove(m.from, m.to); Sound.play(m); }
      this.board.marks = {};
      this.board.render({ animate: m });
      if (this.ply >= this.sol.length) return this.success();
      this.awaitUser();
    }

    onUserMove(mv, info = {}) {
      const s = this.item.step;
      if (s.type === 'play') return this.onPlayMove(mv, info);
      if (s.type !== 'move' || this.board.locked) return;
      const g = this.game;
      const prevLast = this.board.lastMove;
      const res = g.move(mv);
      if (!res) return;
      const last = this.ply === this.sol.length - 1;
      let ok = this.expected().map(strip).includes(strip(res.san));
      if (!ok && last && s.goal === 'mate' && g.isCheckmate()) ok = true;
      if (!ok && last && s.goal === 'check' && g.inCheck()) ok = true;
      this.board.setLastMove(res.from, res.to);
      this.board.setArrows([]);
      this.board.marks = {};
      if (ok) {
        Sound.play(res);
        this.board.render({ animate: info.dragged ? null : res });
        this.ply++;
        if (this.ply >= this.sol.length) return this.success();
        this.board.locked = true;
        setTimeout(() => this.playOpponent(), 550);
      } else {
        Sound.play('wrong');
        this.board.marks = { [res.to]: 'bad' };
        this.board.render({ animate: info.dragged ? null : res });
        this.board.locked = true;
        this.registerMistake();
        setTimeout(() => {
          if (this.destroyed || !this.board) return;
          g.undo();
          this.board.lastMove = prevLast;
          this.board.marks = {};
          this.board.render();
          this.board.locked = false;
          if (this.item.step.guided) this.awaitUser();
        }, 800);
        this.setFoot('bad', {
          title: 'Não é esse lance', text: 'Tente de novo — ou peça uma dica.',
          actions: [
            { label: 'Dica', kind: 'ghost', icon: 'bulb', onClick: () => this.hint() },
            { label: 'Ver solução', kind: 'ghost', icon: 'eye', onClick: () => this.showSolution() },
          ],
        });
      }
    }

    hint() {
      if (!this.board || this.board.locked) return;
      const t = new Chess(this.game.fen());
      const m = t.move(this.expected()[0]);
      if (!m) return;
      this.board.marks = { [m.from]: 'hint' };
      this.board.render();
      U.toast(`Dica: mova ${m.piece === 'p' ? 'o peão' : 'a peça'} destacada (${Pieces.NAMES[m.piece]}).`, 'info', 2000);
    }

    showSolution() {
      if (!this.board) return;
      this.registerMistake();
      this.requeue();
      this.board.locked = true;
      const s = this.item.step;
      const rest = [];
      const playNext = () => {
        if (this.destroyed || !this.board) return;
        if (this.ply >= this.sol.length) {
          return this.setFoot('bad', {
            title: 'Solução', text: `**${rest.join(' ')}**${s.explain ? '\n' + s.explain : ''}`,
            actions: [{ label: 'Continuar', kind: 'danger', onClick: () => this.advance() }],
          });
        }
        const m = this.game.move(this.expected()[0]);
        this.ply++;
        if (m) {
          rest.push(m.san);
          this.board.setLastMove(m.from, m.to);
          this.board.setArrows([[m.from, m.to, 'gold']]);
          this.board.marks = {};
          this.board.render({ animate: m });
          Sound.play(m);
        }
        setTimeout(playNext, 850);
      };
      this.setFoot('', { text: 'Mostrando a solução…' });
      playNext();
    }

    /* ----- Jogar contra o computador ----- */
    startPlay(s, userColor) {
      this.userColor = userColor;
      this.userMoves = 0;
      this.playStart = this.game.fen();
      this.board.setInteractive(true);
      this.board.locked = false;
      this.renderPlayInfo();
      this.setFoot('', {
        text: 'Jogue no tabuleiro. O computador responde automaticamente.',
        actions: [
          { label: 'Recomeçar', kind: 'ghost', icon: 'reset', onClick: () => this.resetPlay() },
          { label: 'Pular', kind: 'ghost', onClick: () => { this.registerMistake(); this.advance(); } },
        ],
      });
    }

    renderPlayInfo(thinking) {
      const s = this.item.step;
      const slot = $('[data-slot]', this.content);
      const goal = s.goal === 'mate' ? '♚ Dar xeque-mate' : '♛ Promover um peão';
      slot.innerHTML = `<div class="play-info">
        <span class="stat-chip">${goal}</span>
        <span class="stat-chip">${icon('clock')}Lances restantes: ${Math.max(0, s.maxMoves - this.userMoves)}</span>
        ${thinking ? '<span class="stat-chip"><span class="thinking"><i></i><i></i><i></i></span> pensando…</span>' : ''}
      </div>`;
    }

    resetPlay() {
      this.game.load(this.playStart);
      this.userMoves = 0;
      this.board.setLastMove(null);
      this.board.marks = {};
      this.board.locked = false;
      this.board.render();
      this.renderPlayInfo();
      this.startPlay(this.item.step, this.userColor);
    }

    playGoal(r) {
      const s = this.item.step, g = this.game;
      if (s.goal === 'mate') return g.isCheckmate();
      if (s.goal === 'promote' && r.promotion && r.color === this.userColor) {
        const opp = this.userColor === 'w' ? 'b' : 'w';
        return !g.isAttacked(r.to, opp) || g.isAttacked(r.to, this.userColor);
      }
      return false;
    }

    hasPawns(color) { return this.game.board.includes(color === 'w' ? 'P' : 'p'); }

    playFail(msg) {
      this.board.locked = true;
      this.registerMistake();
      Sound.play('wrong');
      this.setFoot('bad', {
        title: 'Não foi desta vez', text: msg,
        actions: [
          { label: 'Tentar de novo', kind: 'danger', icon: 'reset', onClick: () => this.resetPlay() },
          { label: 'Pular', kind: 'ghost', onClick: () => this.advance() },
        ],
      });
    }

    onPlayMove(mv, info) {
      if (this.board.locked) return;
      const s = this.item.step, g = this.game, item = this.item;
      const r = g.move(mv);
      if (!r) return;
      this.userMoves++;
      this.board.setLastMove(r.from, r.to);
      this.board.render({ animate: info.dragged ? null : r });
      Sound.play(r);
      if (this.playGoal(r)) return this.success(s.explain || (s.goal === 'mate' ? `Mate em ${this.userMoves} lances!` : 'Peão promovido com segurança!'));
      if (g.isGameOver()) return this.playFail(g.isStalemate() ? 'Afogamento! O rei adversário ficou sem lances e sem estar em xeque — é empate.' : g.status().text);
      if (s.goal === 'promote' && !this.hasPawns(this.userColor) && !r.promotion) return this.playFail('Você ficou sem peões.');
      if (this.userMoves >= s.maxMoves) return this.playFail('Acabaram os lances disponíveis. Tente um caminho mais direto.');
      this.board.locked = true;
      this.renderPlayInfo(true);
      TrilhaAI.think(g, s.aiLevel || 3).then((best) => {
        if (this.destroyed || this.item !== item || !best) return;
        const r2 = g.move(best);
        this.board.setLastMove(r2.from, r2.to);
        this.board.render({ animate: r2 });
        Sound.play(r2);
        this.renderPlayInfo();
        if (g.isGameOver()) return this.playFail(g.status().text);
        if (s.goal === 'promote' && !this.hasPawns(this.userColor)) return this.playFail('O peão foi capturado.');
        this.board.locked = false;
      });
    }

    /* ---------- Fim ---------- */
    finish() {
      this.finished = true;
      const ms = Date.now() - this.started;
      const acc = this.firstTry.total ? Math.round((this.firstTry.ok / this.firstTry.total) * 100) : 100;
      let xp;
      if (this.practice) {
        xp = Math.max(2, this.firstTry.ok * 2);
        const pr = Store.get().practice;
        pr.solved += this.firstTry.ok;
        pr.sessions++;
        Store.gainHeart(1);
      } else {
        xp = this.lesson.xp + (this.mistakes === 0 ? 5 : 0);
        Store.completeLesson(this.lesson.id, { mistakes: this.mistakes, ms });
      }
      Store.get().profile.studyMs += this.practice ? ms : 0;
      const res = Store.addXP(xp);
      Sound.play('complete');
      U.confetti();
      const stars = this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
      $('.ls-top .progress > i', this.root).style.width = '100%';
      this.content.innerHTML = `<div class="finish"><div>
        <div class="trophy">${this.practice ? '🧩' : '🏆'}</div>
        <h1>${this.practice ? 'Treino concluído!' : 'Lição concluída!'}</h1>
        <p class="muted">${esc(this.lesson.title)}${this.practice ? ' · +1 vida ❤️' : ''}</p>
        <div style="font-size:2rem;letter-spacing:4px;color:var(--gold)">${'★'.repeat(stars)}<span style="opacity:.25">${'★'.repeat(3 - stars)}</span></div>
        <div class="finish-stats">
          <div class="fstat" style="--c:var(--gold)"><b>XP ganho</b><span>⚡ ${xp}</span></div>
          <div class="fstat" style="--c:var(--ok)"><b>Precisão</b><span>🎯 ${acc}%</span></div>
          <div class="fstat" style="--c:var(--primary)"><b>Tempo</b><span>⏱ ${U.fmtTime(ms)}</span></div>
        </div>
      </div></div>`;
      this.setFoot('', {
        text: this.mistakes === 0 ? 'Sem erros! Bônus de perfeição aplicado. 💎' : 'Revise os erros no modo Treino quando quiser.',
        actions: [{ label: 'Continuar', kind: 'primary', onClick: () => this.opts.onExit && this.opts.onExit(true) }],
      });
      App.announce(res);
    }

    outOfHearts(atStart) {
      if (this.destroyed || this.finished) return;
      const h = Store.hearts();
      if (h.count > 0) return;
      this.board && (this.board.locked = true);
      U.modal({
        title: 'Sem vidas 💔',
        body: `<p>${atStart ? 'Você está sem vidas no momento.' : 'Suas vidas acabaram nesta lição.'}</p>
          <p class="muted">Ganhe uma vida a cada sessão de <strong>Treino</strong> concluída, ou espere: uma vida volta a cada 20 minutos (próxima em ${Math.ceil(h.next / 60000)} min).</p>
          <p class="muted small">Prefere estudar sem pressão? Ative <em>Vidas ilimitadas</em> em Personalizar.</p>`,
        actions: [
          { label: 'Sair', kind: 'ghost', value: 'sair', onClick: () => this.opts.onExit && this.opts.onExit() },
          { label: 'Ir para o treino', kind: 'primary', value: 'treino', onClick: () => App.go('#/treino') },
        ],
        onClose: (v) => { if (v === undefined && Store.hearts().count <= 0 && !this.destroyed) this.opts.onExit && this.opts.onExit(); },
      });
    }
  }

  global.LessonPlayer = LessonPlayer;

  App.views.lesson = {
    render(el, [id]) {
      const lesson = Curriculum.lesson(id);
      if (!lesson) { el.innerHTML = '<div class="empty"><div class="big">🤔</div><p>Lição não encontrada.</p><a href="#/">Voltar</a></div>'; return; }
      if (!App.lessonUnlocked(lesson)) { U.toast('Esta lição ainda está bloqueada.', 'bad'); setTimeout(() => App.go('#/'), 10); return; }
      App.state.level = lesson.levelId;
      const p = new LessonPlayer(el, lesson, { onExit: () => App.go('#/') });
      return () => p.destroy();
    },
  };
})(window);
