/* =====================================================================
   Trilha do Xadrez — Guia de Análise
   Como o Chess.com avalia partidas (classificações, Expected Points,
   precisão, ratings, Game Review) + conhecimento técnico e calculadoras.
   Baseado na documentação pública do Chess.com; o que não é público é
   sinalizado como tal. A Trilha não tem relação com o Chess.com.
   ===================================================================== */
(function () {
  'use strict';
  const { $, $$, esc, icon, md } = U;

  const OPERA = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#'.split(' ');
  const PASTOR = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6'];

  /* ---------- Classificações ---------- */
  const CLS_INFO = {
    brilliant: {
      what: 'Um **bom sacrifício de peça**. É sempre o melhor lance ou quase o melhor.',
      how: 'Você entrega material de propósito e o motor confirma que o sacrifício funciona. Pelo Chess.com: depois do lance você **não pode estar em posição ruim**, e **não pode já estar completamente ganho** mesmo sem ele. O que conta como sacrifício é mais generoso para jogadores de rating mais baixo.',
      diff: 'Um lance bonito não é Brilliant por ser bonito: um sacrifício incorreto vira Erro ou Erro grave. Brilliant exige sacrifício **e** correção.',
      ex: '16.Qb8+!! na Partida da Ópera (Morphy, 1858): a dama se entrega e, depois de 16...Nxb8, vem 17.Rd8#.',
      open: { moves: OPERA, ply: 30, title: 'Partida da Ópera — antes de 16.Qb8+!!' },
    },
    great: {
      what: 'Um lance **crítico para o resultado** da partida.',
      how: 'Pelo Chess.com: transformar uma posição perdida em igual, uma igual em ganha, ou encontrar o **único lance bom**. Também é mais generoso para jogadores novos.',
      diff: 'Todo Great é muito bom, mas nem todo Best é Great: Best só diz que o motor jogaria o mesmo; Great diz que, além disso, havia muito em jogo.',
      ex: 'O adversário ameaça mate e só um lance defende. Os outros perdem. Encontrar essa defesa é um típico Great.',
    },
    best: {
      what: 'O **lance que o motor jogaria**.',
      how: 'Perda de **0,00** Expected Points.',
      diff: 'Excellent também é ótimo, mas perde um pouquinho (até 0,02). Best não perde nada.',
      ex: 'Depois de uma troca, recapturar exatamente como o motor faria.',
    },
    excellent: {
      what: 'Quase tão bom quanto o melhor lance.',
      how: 'Perda de **0,00 a 0,02** Expected Points.',
      diff: 'Para fins práticos é tão bom quanto Best: a diferença não muda o resultado esperado.',
      ex: 'Ilustrativo: o motor prefere colocar a torre em d1, você a coloca em c1. A chance de resultado quase não muda.',
    },
    good: {
      what: 'Lance correto, mas **não o mais forte**.',
      how: 'Perda de **0,02 a 0,05** Expected Points.',
      diff: 'Não estraga a posição como uma Imprecisão, mas deixa um pouco de valor na mesa.',
      ex: 'Trocar peças numa posição melhor quando havia um plano mais forte para manter a pressão.',
    },
    book: {
      what: 'Lance da **teoria de aberturas** conhecida.',
      how: 'O lance está no banco de aberturas. Não é comparado com o motor da mesma forma que os demais.',
      diff: 'Book não quer dizer "o melhor": quer dizer "conhecido e jogado". Quando a teoria acaba, começa a classificação normal.',
      ex: '1.e4 e5 2.Nf3 Nc6 3.Bb5 — a Abertura Ruy Lopez.',
    },
    inaccuracy: {
      what: 'Uma imprecisão que **piora um pouco** a posição.',
      how: 'Perda de **0,05 a 0,10** Expected Points.',
      diff: 'Menos grave que o Erro: normalmente não entrega material, mas facilita a vida do adversário.',
      ex: 'Um lance passivo que permite ao adversário igualar com tranquilidade.',
    },
    mistake: {
      what: 'Um erro que **piora bastante** a posição.',
      how: 'Perda de **0,10 a 0,20** Expected Points.',
      diff: 'Mais sério que a Imprecisão, menos que o Erro grave. Costuma perder material ou a iniciativa.',
      ex: 'Permitir uma tática que ganha um peão ou a qualidade.',
    },
    miss: {
      what: '**Não aproveitar o erro do adversário**.',
      how: 'Pelo Chess.com: você deixa passar a chance de ficar ganhando, e muitas vezes a posição fica igual ou pior. O quanto a avaliação precisa mudar para contar depende do rating.',
      diff: 'O Erro mede o quanto você piorou. O Miss mede a **oportunidade desperdiçada** logo depois de um erro do outro lado.',
      ex: 'O adversário deixa a dama pendurada e você joga um lance qualquer em vez de capturá-la.',
    },
    blunder: {
      what: 'Um erro **grave**, que pode comprometer a partida.',
      how: 'Perda de **0,20 a 1,00** Expected Points.',
      diff: 'É a pior classificação: normalmente entrega muito material ou permite mate.',
      ex: '1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6?? permite 4.Qxf7#. As pretas passam de igualdade para derrota imediata.',
      open: { moves: PASTOR, ply: 6, title: 'Depois de 3...Nf6?? — encontre o mate' },
    },
  };

  const SECTIONS = [
    ['cls', 'Classificações'], ['ep', 'Expected Points'], ['acc', 'Precisão'], ['rat', 'Ratings'],
    ['gr', 'Game Review'], ['tec', 'Conhecimento técnico'], ['regras', 'Como analisamos'], ['fontes', 'Fontes'],
  ];

  App.views.guide = {
    render(el) {
      const R = Review;
      const sec = (id, n, title, body) => `<section class="guide-sec" id="g-${id}"><h2><span class="num">${n}</span>${title}</h2>${body}</section>`;

      const clsCards = R.ORDER.map((k) => {
        const C = R.CLASSES[k], I = CLS_INFO[k];
        return `<div class="card cls-card" style="--rc:${C.color}">
          <div class="cls-top"><span class="rv-ic lg" style="--rc:${C.color}">${C.sym}</span><div><h3>${esc(C.name)}</h3><small>${C.en}</small></div></div>
          <dl><dt>O que significa</dt><dd>${md(I.what)}</dd>
          <dt>Como funciona</dt><dd>${md(I.how)}</dd>
          <dt>Diferença</dt><dd>${md(I.diff)}</dd>
          <dt>Exemplo</dt><dd>${md(I.ex)}</dd></dl>
          ${I.open ? `<button class="btn ghost sm" data-open="${k}">${icon('board')}<span>Ver no tabuleiro</span></button>` : ''}
        </div>`;
      }).join('');

      const epRows = [0.25, 0.5, 1, 2, 3, 5, 8].map((p) => `<tr><td class="num">+${p.toFixed(2)}</td><td class="num">${R.cpToEP(p * 100).toFixed(2)}</td></tr>`).join('');

      el.innerHTML = `
        <div class="page-head"><div><h1>Guia de Análise</h1>
          <p class="muted">Como o Chess.com classifica lances, calcula precisão e ratings, e como ler um Game Review, explicado com critérios, diferenças e exemplos.</p></div>
          <div class="row"><button class="btn primary" data-a="review">${icon('search')}<span>Revisar uma partida</span></button></div></div>

        <div class="guide-note warn"><b>Oficial × estimativa</b>Este guia segue a documentação pública do Chess.com (links em <i>Fontes</i>). Quando o Chess.com <b>não publica</b> a fórmula (o modelo de Expected Points, o CAPS2, o Game Rating e os critérios exatos de Brilliant, Great e Miss), dizemos isso claramente. Os números da aba <b>Revisão</b> do Tabuleiro são <b>estimativas da Trilha</b>, nunca classificações oficiais. A Trilha do Xadrez não tem relação com o Chess.com.</div>

        <nav class="guide-toc">${SECTIONS.map(([id, t]) => `<button data-goto="${id}">${t}</button>`).join('')}</nav>

        ${sec('cls', 1, 'Classificações de lances', `
          <p class="guide-lead">No Game Review, cada lance recebe um rótulo. Seis deles vêm direto da <b>perda de Expected Points</b> (Best até Blunder). Book vem da teoria de aberturas. Brilliant, Great e Miss têm regras próprias.</p>
          <div class="guide-note bad"><b>Bonito ≠ correto</b>Um sacrifício espetacular que não funciona não é Brilliant: é um Erro ou um Erro grave. Avalie sempre pela correção, nunca pela beleza.</div>
          <div class="cls-grid">${clsCards}</div>`)}

        ${sec('ep', 2, 'Expected Points (Classification V2)', `
          <div class="g-two">
            <div>
              <p><b>Expected Points</b> (pontos esperados) é a estimativa de quantos pontos você faria a partir daquela posição: <b>1,00</b> = vitória certa, <b>0,00</b> = derrota certa, <b>0,50</b> = igualdade. É como uma média que junta as chances de <b>vitória, empate e derrota</b>, com a vitória valendo 1 e o empate 0,5.</p>
              <p>O Chess.com calcula esse número com um modelo estatístico que combina a <b>avaliação do motor</b> com o <b>rating do jogador</b>. A mesma vantagem de +2 vale mais nas mãos de um jogador forte, que converte vantagens com mais frequência. O lance é classificado pelo <b>quanto de Expected Points ele perde</b> em relação ao melhor lance.</p>
              <p><b>Posições ganhas, iguais e perdidas:</b> numa posição igual, pequenas mudanças de avaliação mexem muito nos pontos esperados. Numa posição já decidida, mesmo uma queda grande (de +8 para +5) quase não muda nada. Por isso um lance que "perde 3 peões" de avaliação pode ser só Bom ou Excelente numa posição totalmente ganha.</p>
            </div>
            <div class="card"><h3>Faixas documentadas</h3>
              <table class="g-table"><thead><tr><th>Classificação</th><th>Perda de EP</th></tr></thead><tbody>
              ${R.THRESHOLDS.map((t) => `<tr><td><span class="rv-ic sm" style="--rc:${R.CLASSES[t.id].color}">${R.CLASSES[t.id].sym}</span> ${R.CLASSES[t.id].en} · ${esc(R.CLASSES[t.id].name)}</td><td class="num">${t.min === t.max ? '0,00' : `${t.min.toFixed(2).replace('.', ',')}–${t.max.toFixed(2).replace('.', ',')}`}</td></tr>`).join('')}
              </tbody></table>
              <p class="muted small" style="margin:8px 0 0">São faixas do sistema de classificação, não uma fórmula universal: o valor de EP de cada posição depende do modelo do Chess.com (e do rating).</p></div>
          </div>
          <div class="g-two" style="margin-top:16px">
            <div class="card calc" data-calc="ep"><h3>${icon('target')} Calculadora com EP (faixas oficiais)</h3>
              <div class="grid-in">
                <label class="field"><span>EP com o melhor lance</span><input class="input" type="number" step="0.01" min="0" max="1" value="0.62" data-i="a"></label>
                <label class="field"><span>EP depois do seu lance</span><input class="input" type="number" step="0.01" min="0" max="1" value="0.50" data-i="b"></label>
              </div><div class="out" data-out></div></div>
            <div class="card calc" data-calc="cp"><h3>${icon('cpu')} A partir da avaliação (estimativa)</h3>
              <div class="grid-in">
                <label class="field"><span>Avaliação do melhor lance</span><input class="input" type="number" step="0.1" value="1.5" data-i="a"></label>
                <label class="field"><span>Avaliação após seu lance</span><input class="input" type="number" step="0.1" value="0.3" data-i="b"></label>
              </div>
              <p class="muted small" style="margin:0 0 6px">Em peões, do ponto de vista de quem jogou. A conversão usa uma curva aberta (a mesma do Lichess), <b>sem</b> o ajuste por rating do Chess.com.</p>
              <div class="out" data-out></div>
              <details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:800">Ver a curva avaliação → EP</summary>
                <table class="g-table" style="margin-top:6px"><thead><tr><th>Vantagem</th><th>EP estimado</th></tr></thead><tbody>${epRows}</tbody></table></details></div>
          </div>`)}

        ${sec('acc', 3, 'Precisão (Accuracy) e CAPS2', `
          <div class="g-two">
            <div>
              <p>A <b>Accuracy</b> do Chess.com é calculada pelo <b>CAPS2</b>, a segunda versão do CAPS (<i>Computer Accuracy Precision Score</i>). É uma nota de <b>0 a 100</b> que mede quão perto seus lances ficaram dos lances do motor. Pelo Chess.com, <b>100</b> significaria jogar todos os lances que o motor jogaria.</p>
              <p><b>Como os erros pesam:</b> cada lance é comparado com a recomendação do motor, e quanto mais o lance perde, mais ele baixa a nota. Alguns erros grandes derrubam a precisão mesmo numa partida cheia de lances Best.</p>
              <p><b>Por que muitos Best ainda dão menos de 100?</b> Porque a precisão soma a qualidade de <b>todos</b> os lances. Lances Excellent e Good também perdem um pouco, e um único Blunder pesa muito.</p>
            </div>
            <div>
              <div class="guide-note bad"><b>A fórmula não é pública</b>O Chess.com não divulga os parâmetros do CAPS2. Qualquer "fórmula do CAPS2" que circule por aí é palpite. A Trilha <b>não inventa</b> uma.</div>
              <div class="guide-note"><b>Precisão não é rating</b>Uma precisão alta numa partida simples (um adversário que errou cedo, poucas decisões difíceis) não quer dizer que você joga como um Grande Mestre. A nota depende da <b>complexidade</b> da partida, do <b>adversário</b> e do <b>número de lances</b>. Não existe uma tabela oficial que converta precisão em Elo.</div>
              <div class="guide-note warn"><b>Na Trilha</b>A aba Revisão mostra uma <b>precisão estimada</b> calculada com a fórmula aberta do Lichess (precisão de cada lance = 103,17·e<sup>−0,0435·Δ</sup> − 3,17, onde Δ é a perda em pontos percentuais de chance de vitória). A nota da partida é a média entre a média aritmética e a harmônica. <b>Não é o CAPS2.</b></div>
            </div>
          </div>`)}

        ${sec('rat', 4, 'Ratings e Elo', `
          <div class="g-cards">
            <div class="card"><h3>⚡ Bullet</h3><p>Partidas com menos de <b>3 minutos</b>.</p></div>
            <div class="card"><h3>🔥 Blitz</h3><p>De <b>3 minutos</b> até menos de <b>10 minutos</b>.</p></div>
            <div class="card"><h3>⏱️ Rapid</h3><p><b>10 minutos</b> ou mais.</p></div>
            <div class="card"><h3>📅 Daily</h3><p>Xadrez por correspondência: <b>dias por lance</b>. Rating próprio.</p></div>
            <div class="card"><h3>🧩 Puzzle Rating</h3><p>Mede o desempenho nos problemas táticos. É separado dos ratings de partida.</p></div>
          </div>
          <p class="muted small" style="margin-top:8px">A categoria depende da <b>duração estimada</b>, que leva em conta o incremento. Por isso uma partida 2|12 conta como Rapid. Cada ritmo tem seu próprio rating porque exige habilidades diferentes.</p>
          <div class="g-two" style="margin-top:14px">
            <div>
              <h3>Elo × Glicko</h3>
              <p><b>Elo:</b> cada jogador tem um número. A pontuação esperada de A contra B é <span class="mono">E = 1 / (1 + 10^((Rb − Ra)/400))</span>. Depois da partida: <span class="mono">novo = R + K·(resultado − E)</span>. Com 400 pontos de diferença, o mais forte faz em média ~0,91 ponto por partida.</p>
              <p><b>Glicko (o sistema usado pelo Chess.com):</b> soma ao rating um <b>desvio de rating (RD)</b>, que mede a <b>confiança</b> no seu número. RD alto quer dizer pouca confiança: o rating sobe e desce mais. O RD diminui à medida que você joga e volta a crescer quando você fica sem jogar. O Glicko-1 foi criado por Mark Glickman.</p>
              <p><b>Rating provisório:</b> no começo, ou com RD alto, o rating é tratado como incerto e muda bastante a cada partida. Quando você começa num ritmo novo, o Chess.com usa como ponto de partida seu rating em outro ritmo, de preferência o mais próximo (por exemplo, o Blitz para estrear no Rapid), ainda com baixa confiança.</p>
              <p><b>Rating inicial de uma conta nova:</b> depende do nível que você informa ao se cadastrar. Os valores podem mudar, então confira a central de ajuda.</p>
              <p><b>Ganho e perda:</b> ganhar de alguém mais forte rende mais pontos do que ganhar de alguém mais fraco, porque o resultado era menos esperado. Quanto maior o seu RD, maior a variação.</p>
            </div>
            <div>
              <h3>Real × estimado × desempenho</h3>
              <p><b>Rating real:</b> o número oficial de um ritmo, construído partida a partida.</p>
              <p><b>Game Rating</b> (no Game Review): uma estimativa de <b>a que nível você jogou naquela partida</b>. Pelo Chess.com, 2600 quer dizer que você jogou como um jogador médio de 2600 no site. É calculado por um modelo próprio, que não é público. <b>Não muda o seu rating.</b></p>
              <p><b>Performance Rating</b> (rating de desempenho): o rating que explicaria os seus <b>resultados</b> contra adversários de certo nível. É usado em torneios e séries de partidas. Uma aproximação clássica é a "regra dos 400": <span class="mono">média dos adversários + 400·(V − D)/N</span>.</p>
              <div class="guide-note"><b>Uma partida ≠ seu nível</b>Um Game Rating de 2100 numa partida boa não põe seu rating em 2100. Ratings são médias de muitas partidas.</div>
            </div>
          </div>
          <div class="g-cards" style="margin-top:14px">
            <div class="card calc" data-calc="elo"><h3>${icon('target')} Elo</h3>
              <div class="grid-in">
                <label class="field"><span>Seu rating</span><input class="input" type="number" value="1600" data-i="ra"></label>
                <label class="field"><span>Adversário</span><input class="input" type="number" value="1400" data-i="rb"></label>
                <label class="field"><span>Resultado</span><select class="input" data-i="s"><option value="1">Vitória</option><option value="0.5">Empate</option><option value="0">Derrota</option></select></label>
                <label class="field"><span>Fator K</span><select class="input" data-i="k"><option>10</option><option selected>20</option><option>32</option><option>40</option></select></label>
              </div><div class="out" data-out></div></div>
            <div class="card calc" data-calc="glicko"><h3>${icon('target')} Glicko-1 (uma partida)</h3>
              <div class="grid-in">
                <label class="field"><span>Seu rating</span><input class="input" type="number" value="1500" data-i="r"></label>
                <label class="field"><span>Seu RD</span><input class="input" type="number" value="200" data-i="rd"></label>
                <label class="field"><span>Adversário</span><input class="input" type="number" value="1400" data-i="or"></label>
                <label class="field"><span>RD dele</span><input class="input" type="number" value="30" data-i="ord"></label>
                <label class="field"><span>Resultado</span><select class="input" data-i="s"><option value="1">Vitória</option><option value="0.5">Empate</option><option value="0">Derrota</option></select></label>
              </div><div class="out" data-out></div>
              <p class="muted small" style="margin:8px 0 0">Fórmulas do Glicko-1 original. O Chess.com usa o sistema Glicko com parâmetros próprios (como o RD mínimo e o aumento de RD por inatividade), então os números exatos podem ser diferentes.</p></div>
            <div class="card calc" data-calc="perf"><h3>${icon('trophy')} Rating de desempenho</h3>
              <div class="grid-in">
                <label class="field"><span>Média dos adversários</span><input class="input" type="number" value="1500" data-i="avg"></label>
                <label class="field"><span>Vitórias</span><input class="input" type="number" min="0" value="2" data-i="w"></label>
                <label class="field"><span>Empates</span><input class="input" type="number" min="0" value="0" data-i="d"></label>
                <label class="field"><span>Derrotas</span><input class="input" type="number" min="0" value="1" data-i="l"></label>
              </div><div class="out" data-out></div>
              <p class="muted small" style="margin:8px 0 0">Aproximação pela regra dos 400. A FIDE e outros sites usam tabelas ou métodos mais precisos.</p></div>
          </div>`)}

        ${sec('gr', 5, 'Game Review: os elementos', `
          <div class="g-cards">
            ${[
              ['🎯', 'Accuracy', 'Precisão de 0 a 100 de cada jogador (CAPS2). Mede o quanto seus lances se aproximaram dos do motor.'],
              ['📈', 'Game Rating', 'O nível em que você jogou <i>naquela</i> partida, comparado aos jogadores do site. É uma estimativa, não o seu rating.'],
              ['🧭', 'Desempenho por fase', 'A qualidade do jogo na abertura, no meio-jogo e no final, separadamente.'],
              ['🏷️', 'Classificação dos lances', 'Brilliant, Great, Best, Excellent, Good, Book, Inaccuracy, Mistake, Miss e Blunder, com a contagem de cada um.'],
              ['〰️', 'Gráfico de avaliação', 'Mostra quem o motor considera melhor a cada lance. Clicar num ponto leva à posição.'],
              ['⭐', 'Melhores momentos', 'O treinador virtual destaca o último lance de teoria, os lances brilhantes e os ótimos.'],
              ['💥', 'Erros decisivos', 'Os erros graves e os erros que mudaram o rumo da partida.'],
              ['🎣', 'Oportunidades perdidas', 'Os Miss e as táticas que passaram batidas.'],
              ['🧠', 'Variações do motor', 'Em "Show Moves", o motor mostra os lances recomendados. "Retry" deixa você tentar achar o melhor lance de novo.'],
            ].map(([e, t, d]) => `<div class="card"><h3>${e} ${t}</h3><p>${d}</p></div>`).join('')}
          </div>
          <div class="guide-note" style="margin-top:14px"><b>Na Trilha</b>Abra o <b>Tabuleiro</b>, jogue ou importe uma partida em PGN e use a aba <b>Revisão</b>. Você verá a classificação de cada lance, o gráfico, a precisão estimada, o desempenho por fase, os momentos-chave e a melhor linha do motor. Depois pode gravar tudo como comentários e salvar no caderno.</div>`)}

        ${sec('tec', 6, 'Conhecimento técnico', `
          <div class="g-cards">
            <div class="card"><h3>✍️ Notação algébrica (SAN)</h3><p>Peça + casa: <span class="mono">Nf3</span> (cavalo para f3), <span class="mono">e4</span> (peão). Captura: <span class="mono">exd5</span>, <span class="mono">Bxf7</span>. Roque: <span class="mono">O-O</span> / <span class="mono">O-O-O</span>. Promoção: <span class="mono">e8=Q</span>. Xeque <span class="mono">+</span>, mate <span class="mono">#</span>. Desambiguação: <span class="mono">Nbd2</span>, <span class="mono">R1e2</span>. Letras em inglês: K rei, Q dama, R torre, B bispo, N cavalo.</p></div>
            <div class="card"><h3>📄 PGN</h3><p>O formato padrão de partidas: cabeçalhos entre colchetes (<span class="mono">[White "…"]</span>, <span class="mono">[Result "1-0"]</span>), depois os lances em SAN, comentários entre <span class="mono">{ }</span> e anotações como <span class="mono">!</span>, <span class="mono">?</span>, <span class="mono">!!</span>, <span class="mono">??</span>, <span class="mono">!?</span>, <span class="mono">?!</span>.</p></div>
            <div class="card"><h3>🧾 FEN</h3><p>Uma linha que descreve uma posição inteira, em 6 campos:</p>
              <div class="fen-anatomy"><span>rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR<small>peças, da 8ª à 1ª fileira</small></span><span>b<small>quem joga</small></span><span>KQkq<small>roques</small></span><span>e3<small>en passant</small></span><span>0<small>meio-lances</small></span><span>1<small>nº do lance</small></span></div></div>
            <div class="card"><h3>🤖 Stockfish e avaliação</h3><p>O Stockfish é um motor de código aberto entre os mais fortes do mundo. A avaliação vem em <b>peões</b>: <span class="mono">+1,00</span> ≈ um peão de vantagem para as brancas, <span class="mono">−2,50</span> = boa vantagem das pretas. <span class="mono">M3</span> ou <span class="mono">#3</span> = mate forçado em 3. A <b>profundidade</b> diz quantos lances à frente o motor calculou. O motor da Trilha é bem mais simples e didático.</p></div>
            <div class="card"><h3>♛ Mate em X</h3><p>Uma sequência forçada que dá mate em X lances seus, contra qualquer defesa. Comece pelos lances forçantes: xeques, capturas e ameaças.</p><a class="more" href="#/treino/sessao/mates">Treinar mates →</a></div>
            <div class="card"><h3>💣 Sacrifício</h3><p>Entregar material de propósito para ganhar algo maior: mate, ataque ou vantagem posicional. É a base do lance Brilliant, mas só quando é correto.</p><a class="more" href="#/licao/avancado-taticas-2">Sacrifício grego →</a></div>
            <div class="card"><h3>🍴 Garfo</h3><p>Uma peça ataca duas (ou mais) ao mesmo tempo. O cavalo é o especialista.</p><a class="more" href="#/licao/iniciante-taticas-2">Lição de garfo →</a></div>
            <div class="card"><h3>📌 Cravada</h3><p>Uma peça não pode (ou não deve) sair porque exporia uma peça mais valiosa atrás dela. Se atrás está o rei, a cravada é <b>absoluta</b>.</p><a class="more" href="#/licao/intermediario-taticas-1">Lição de cravada →</a></div>
            <div class="card"><h3>🍢 Espeto</h3><p>O contrário da cravada: a peça <b>mais valiosa</b> está na frente, é atacada, sai, e você captura a que estava atrás.</p><a class="more" href="#/licao/intermediario-taticas-2">Lição de espeto →</a></div>
            <div class="card"><h3>🎭 Ataque descoberto</h3><p>Uma peça se move e libera a linha de outra. Se a peça liberada dá xeque, é um <b>xeque descoberto</b>. Se as duas dão xeque, é um <b>xeque duplo</b>.</p><a class="more" href="#/licao/intermediario-taticas-3">Lição de descoberto →</a></div>
            <div class="card"><h3>⏳ Zugzwang</h3><p>Uma posição em que <b>ter que jogar</b> é uma desvantagem: qualquer lance piora a situação. É comum em finais de rei e peões.</p><a class="more" href="#/licao/mestre-finais-3">Zugzwang recíproco →</a></div>
            <div class="card"><h3>👑 Oposição</h3><p>Os reis frente a frente com uma casa entre eles: quem <b>não</b> precisa jogar tem a oposição. É decisiva nos finais de peão.</p><a class="more" href="#/licao/intermediario-finais-1">Lição de oposição →</a></div>
            <div class="card"><h3>🏁 Finais teóricos</h3><p>Posições com resultado conhecido: <b>Lucena</b> (torre ganha construindo uma "ponte"), <b>Philidor</b> (torre empata com a defesa na 6ª fileira), a regra do quadrado, rei e peão contra rei.</p><a class="more" href="#/licao/avancado-finais-1">Lucena e Philidor →</a></div>
            <div class="card"><h3>📖 Teoria de aberturas</h3><p>Linhas estudadas e catalogadas (Italiana, Ruy Lopez, Siciliana, Gambito da Dama…). Entenda os <b>planos</b> por trás dos lances, não só a ordem.</p><a class="more" href="#/treino/sessao/aberturas">Treinar aberturas →</a></div>
            <div class="card"><h3>⚖️ Vantagem material × posicional</h3><p><b>Material:</b> peão 1, cavalo 3, bispo 3, torre 5, dama 9. <b>Posicional:</b> atividade das peças, estrutura de peões, segurança do rei, espaço, casas fortes. Uma vantagem posicional pode valer mais que um peão.</p></div>
          </div>`)}

        ${sec('regras', 7, 'Como a Trilha analisa uma partida', `
          <ol class="rules">
            <li><span>Avalia <b>todas as posições</b> da partida com o motor da Trilha e encontra o melhor lance de cada uma.</span></li>
            <li><span>Compara cada lance jogado com o melhor e mede a <b>perda de pontos esperados</b>, convertendo a avaliação com uma curva aberta.</span></li>
            <li><span>Aplica as <b>faixas documentadas</b> (Best, Excellent, Good, Inaccuracy, Mistake, Blunder) e marca como <b>Book</b> os lances do livro de aberturas.</span></li>
            <li><span>Procura <b>Brilliant</b> (sacrifício correto de peça), <b>Great</b> (o único bom lance) e <b>Miss</b> (erro do adversário não aproveitado) com heurísticas transparentes.</span></li>
            <li><span>Explica cada erro com o <b>melhor lance</b> e uma <b>linha do motor</b>, e destaca os <b>momentos decisivos</b>.</span></li>
            <li><span>Mostra uma <b>precisão estimada</b> e o desempenho por fase, sempre identificados como estimativa.</span></li>
            <li><span><b>Nunca</b> apresenta os próprios números como classificação oficial do Chess.com, e não calcula Game Rating, porque o modelo não é público.</span></li>
            <li><span>Lembra que o motor da Trilha é <b>muito mais fraco que o Stockfish</b>: use a profundidade "Profunda" para resultados melhores e desconfie de avaliações em posições muito táticas.</span></li>
          </ol>`)}

        ${sec('fontes', 8, 'Fontes', `
          <ul class="src-list">
            <li><a href="https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-and-etc" target="_blank" rel="noopener">Chess.com — How are moves classified? (Expected Points e faixas)</a></li>
            <li><a href="https://www.chess.com/terms/game-review" target="_blank" rel="noopener">Chess.com — Game Review</a></li>
            <li><a href="https://support.chess.com/en/articles/8566476-how-do-ratings-work-on-chess-com" target="_blank" rel="noopener">Chess.com — Ratings on Chess.com (Glicko, RD, ritmos)</a></li>
            <li><a href="https://support.chess.com/" target="_blank" rel="noopener">Central de ajuda do Chess.com</a> · <a href="https://www.chess.com/terms" target="_blank" rel="noopener">Termos de xadrez do Chess.com</a></li>
            <li><a href="http://www.glicko.net/glicko/glicko.pdf" target="_blank" rel="noopener">Mark Glickman — The Glicko System (descrição do Glicko-1)</a></li>
            <li><a href="https://lichess.org/page/accuracy" target="_blank" rel="noopener">Lichess — Accuracy (a fórmula aberta usada nas estimativas da Trilha)</a></li>
          </ul>
          <p class="muted small">Os algoritmos do Chess.com mudam com o tempo. Em caso de dúvida, vale a documentação mais recente da central de ajuda.</p>`)}
      `;

      // Navegação interna (o roteador usa #/, então rolamos com JS)
      $$('[data-goto]', el).forEach((b) => b.onclick = () => { const s = $('#g-' + b.dataset.goto, el); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      $('[data-a="review"]', el).onclick = () => { App.state.boardTab = 'revisao'; App.go('#/tabuleiro'); };
      $$('[data-open]', el).forEach((b) => b.onclick = () => {
        const o = CLS_INFO[b.dataset.open].open;
        App.state.boardTab = 'lances';
        App.openInBoard({ startFen: Chess.START_FEN, moves: o.moves.slice(), ply: o.ply, title: o.title });
      });

      /* ---------- Calculadoras ---------- */
      const num = (box, k) => parseFloat(($(`[data-i="${k}"]`, box) || {}).value);
      const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
      const clsBadge = (id) => { const C = R.CLASSES[id]; return `<span class="rv-ic" style="--rc:${C.color}">${C.sym}</span> <b class="big" style="color:${C.color}">${C.en} · ${esc(C.name)}</b>`; };
      const calcs = {
        ep(box) {
          const a = num(box, 'a'), b = num(box, 'b');
          if (!(a >= 0 && a <= 1 && b >= 0 && b <= 1)) return 'Use valores entre 0 e 1.';
          const loss = Math.max(0, a - b);
          return `Perda: <b>${fmt(loss)}</b> EP → ${clsBadge(R.classifyLoss(loss))}${b > a ? '<br><small class="muted">O lance não perdeu nada (ou foi melhor que a referência).</small>' : ''}`;
        },
        cp(box) {
          const a = num(box, 'a'), b = num(box, 'b');
          if (!isFinite(a) || !isFinite(b)) return 'Preencha as duas avaliações.';
          const ea = R.cpToEP(a * 100), eb = R.cpToEP(b * 100), loss = Math.max(0, ea - eb);
          return `EP estimado: ${fmt(ea)} → ${fmt(eb)} · perda <b>${fmt(loss)}</b><br>${clsBadge(R.classifyLoss(loss))}<br><small class="muted">Estimativa: o Chess.com ajusta essa conversão pelo rating dos jogadores.</small>`;
        },
        elo(box) {
          const ra = num(box, 'ra'), rb = num(box, 'rb'), s = num(box, 's'), k = num(box, 'k');
          if (!isFinite(ra) || !isFinite(rb)) return 'Preencha os ratings.';
          const r = R.Ratings.eloUpdate(ra, rb, s, k);
          return `Pontuação esperada: <b>${fmt(r.expected)}</b> (${Math.round(r.expected * 100)}%)<br>Variação: <b class="big">${r.delta >= 0 ? '+' : ''}${fmt(r.delta, 1)}</b> → novo rating ≈ <b>${Math.round(r.rating)}</b>`;
        },
        glicko(box) {
          const r = num(box, 'r'), rd = num(box, 'rd'), or = num(box, 'or'), ord = num(box, 'ord'), s = num(box, 's');
          if (![r, rd, or, ord].every(isFinite) || rd <= 0 || ord <= 0) return 'Preencha todos os campos (RD maior que zero).';
          const g = R.Ratings.glicko1(r, rd, [{ r: or, rd: ord, s }]);
          return `Novo rating: <b class="big">${Math.round(g.rating)}</b> (${g.delta >= 0 ? '+' : ''}${fmt(g.delta, 1)})<br>Novo RD: <b>${fmt(g.rd, 1)}</b> <small class="muted">(a confiança aumenta e o RD cai)</small>`;
        },
        perf(box) {
          const avg = num(box, 'avg'), w = num(box, 'w') || 0, d = num(box, 'd') || 0, l = num(box, 'l') || 0;
          const p = R.Ratings.performance(avg, w, d, l);
          if (p == null || !isFinite(p)) return 'Informe ao menos uma partida.';
          return `Desempenho aproximado: <b class="big">${Math.round(p)}</b><br><small class="muted">${w + d / 2} de ${w + d + l} pontos contra média ${Math.round(avg)}.</small>`;
        },
      };
      $$('[data-calc]', el).forEach((box) => {
        const fn = calcs[box.dataset.calc];
        const run = () => { $('[data-out]', box).innerHTML = fn(box); };
        $$('input, select', box).forEach((i) => { i.oninput = run; i.onchange = run; });
        run();
      });
    },
  };
})();
