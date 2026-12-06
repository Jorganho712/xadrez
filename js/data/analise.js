/* Trilha do Xadrez — Unidades de ANÁLISE (Game Review, Expected Points, precisão e ratings)
   Baseadas na documentação pública do Chess.com. Onde o Chess.com não publica a fórmula,
   as lições dizem isso explicitamente. */

/* ------------------------------------------------------------------ */
/* Intermediário · Análise de partidas                                 */
/* ------------------------------------------------------------------ */
Curriculum.addModule('intermediario', {
  id: 'analise',
  name: 'Análise de partidas',
  desc: 'Classificações de lances, Expected Points e precisão — como no Game Review.',
  lessons: [
    {
      title: 'Classificações de lances', icon: '🏷️', desc: 'Brilliant, Best, Blunder e companhia.',
      steps: [
        { type: 'info', title: 'Um rótulo para cada lance', text: 'Depois da partida, o **Game Review** do Chess.com dá um rótulo a cada lance:\n\n• **!! Brilliant** (Brilhante) — sacrifício de peça correto\n• **! Great** (Ótimo) — lance crítico, muitas vezes o único bom\n• **★ Best** (Melhor) — o lance do motor\n• **👍 Excellent** (Excelente) — quase tão bom quanto o melhor\n• **✓ Good** (Bom) — correto, mas não o mais forte\n• **📖 Book** (Teoria) — lance da teoria de aberturas\n• **?! Inaccuracy** (Imprecisão) — piora um pouco\n• **? Mistake** (Erro) — piora bastante\n• **✕ Miss** (Oportunidade perdida) — não aproveitou o erro do adversário\n• **?? Blunder** (Erro grave) — piora muito' },
        { type: 'quiz', text: 'Que rótulo recebe um lance que faz parte da **teoria de aberturas**?', options: ['Best', 'Book', 'Great', 'Excellent'], answer: 1, explain: 'Book indica um lance conhecido da teoria. Não quer dizer "o melhor": quer dizer "catalogado e jogado".' },
        { type: 'quiz', text: 'Qual a diferença entre **Best** e **Excellent**?', options: ['Best é o lance do motor (perde 0,00 Expected Points); Excellent perde no máximo 0,02', 'Excellent é sempre um sacrifício', 'Best só existe na abertura', 'Não há diferença'], answer: 0 },
        { type: 'quiz', text: 'Você faz um sacrifício espetacular de dama… mas ele não funciona e você perde. Qual o rótulo provável?', options: ['Brilliant, porque foi bonito', 'Mistake ou Blunder: Brilliant exige um sacrifício **correto**', 'Book', 'Great, porque foi corajoso'], answer: 1, explain: 'Beleza não conta. Para ser Brilliant, o sacrifício precisa ser o melhor lance (ou quase) e não deixar você em posição ruim.' },
        { type: 'quiz', text: 'O que é um **Miss**?', options: ['Um lance de teoria que você esqueceu', 'Não aproveitar o erro do adversário e deixar escapar a chance de ficar ganhando', 'Qualquer lance com o rei', 'Um lance que dá xeque sem motivo'], answer: 1 },
        { type: 'quiz', text: 'Qual símbolo acompanha um **Blunder**?', options: ['?!', '?', '??', '!!'], answer: 2, explain: '?! = Imprecisão · ? = Erro · ?? = Erro grave · !! = Brilhante.' },
        { type: 'quiz', text: 'Segundo o Chess.com, para um lance ser **Brilliant**, depois dele você…', options: ['pode estar perdido, desde que seja bonito', 'não pode estar em posição ruim — e não podia já estar completamente ganho sem ele', 'precisa dar xeque-mate', 'precisa ter sacrificado a dama'], answer: 1 },
      ],
    },
    {
      title: 'Expected Points', icon: '🎯', desc: 'O sistema por trás das classificações.',
      steps: [
        { type: 'info', title: 'Pontos esperados', text: 'O Chess.com usa o modelo de **Expected Points** (Classification V2). Ele estima quantos pontos você faria a partir da posição:\n\n• **1,00** = vitória certa\n• **0,50** = igualdade\n• **0,00** = derrota certa\n\nO modelo combina a **avaliação do motor** com o **rating** dos jogadores. Cada lance é classificado pelo quanto de Expected Points ele **perde** em relação ao melhor lance.' },
        { type: 'info', title: 'As faixas documentadas', text: 'Perda de Expected Points → classificação:\n\n• **0,00** → Best\n• **0,00 a 0,02** → Excellent\n• **0,02 a 0,05** → Good\n• **0,05 a 0,10** → Inaccuracy\n• **0,10 a 0,20** → Mistake\n• **0,20 a 1,00** → Blunder\n\nSão faixas do sistema, não uma fórmula universal: o valor de cada posição depende do modelo (e do rating).' },
        { type: 'quiz', text: 'Com o melhor lance você teria **0,62** de pontos esperados. Depois do seu lance, ficou com **0,50**. Qual a classificação?', options: ['Good', 'Inaccuracy', 'Mistake', 'Blunder'], answer: 2, explain: 'Perda = 0,62 − 0,50 = 0,12 → faixa de 0,10 a 0,20 → Mistake.' },
        { type: 'quiz', text: 'Um lance perde **0,03** pontos esperados. Ele é…', options: ['Excellent', 'Good', 'Inaccuracy', 'Best'], answer: 1, explain: '0,03 está entre 0,02 e 0,05 → Good.' },
        { type: 'quiz', text: 'Um lance perde **0,35** pontos esperados. Ele é…', options: ['Mistake', 'Miss', 'Blunder', 'Inaccuracy'], answer: 2, explain: 'Acima de 0,20 → Blunder.' },
        { type: 'quiz', text: 'Por que a mesma avaliação do motor (por exemplo, +2,0) pode valer pontos esperados diferentes?', options: ['Porque o motor muda de ideia sozinho', 'Porque o modelo leva em conta o **rating**: jogadores mais fortes convertem vantagens com mais frequência', 'Porque depende do horário da partida', 'Não pode: +2,0 sempre vale o mesmo'], answer: 1 },
        { type: 'quiz', text: 'Numa posição **totalmente ganha** (0,99), seu lance deixa a posição em 0,97. O que acontece?', options: ['Blunder: a avaliação caiu', 'Perda de 0,02 → Excellent. Em posições decididas, até quedas grandes de avaliação mexem pouco nos pontos esperados', 'Miss, sempre', 'Não dá para classificar'], answer: 1 },
      ],
    },
    {
      title: 'Precisão (Accuracy)', icon: '📈', desc: 'CAPS2: o que se sabe e o que não se sabe.',
      steps: [
        { type: 'info', title: 'CAPS2', text: 'A **Accuracy** do Chess.com é calculada pelo **CAPS2**, a segunda versão do CAPS (*Computer Accuracy Precision Score*). É uma nota de **0 a 100** que mede o quanto seus lances se aproximaram dos lances do motor. Segundo o Chess.com, **100** significaria jogar todos os lances que o motor jogaria.\n\n**Importante:** os parâmetros do CAPS2 **não são públicos**. Qualquer "fórmula do CAPS2" que circule por aí é palpite.' },
        { type: 'quiz', text: 'Uma partida teve 30 lances Best e 2 Blunders. A precisão será…', options: ['100, porque a maioria foi Best', 'Menor que 100: a precisão junta a qualidade de **todos** os lances, e poucos erros grandes pesam muito', 'Exatamente 94, porque 30 de 32 lances foram Best', 'Zero'], answer: 1 },
        { type: 'quiz', text: 'Precisão de 90% numa partida quer dizer que você joga como um 2500?', options: ['Sim, sempre', 'Não: precisão não é Elo. Ela depende da complexidade da partida, do adversário e do número de lances', 'Só em Bullet', 'Só se a partida tiver mais de 40 lances'], answer: 1 },
        { type: 'quiz', text: 'Qual é a fórmula oficial do CAPS2?', options: ['Média simples dos lances Best', '100 − número de erros × 10', 'Não é pública: qualquer número "equivalente" é uma estimativa', 'Rating ÷ 30'], answer: 2 },
        { type: 'info', title: 'E na Trilha?', text: 'A aba **Revisão** do Tabuleiro mostra uma **precisão estimada**, calculada com a fórmula **aberta** do Lichess e o motor da Trilha. Ela serve para estudar, mas **não é o CAPS2** e não deve ser comparada com a nota oficial do Chess.com.' },
      ],
    },
    {
      title: 'Revise como um analista', icon: '🔍', desc: 'Classifique lances em posições reais.',
      steps: [
        { type: 'quiz', text: 'As pretas acabaram de jogar **3...Nf6??**. Como o Game Review classificaria esse lance?', moves: '1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6', arrows: ['h5f7:red', 'c4f7:red'], options: ['Inaccuracy', 'Mistake', 'Blunder', 'Excellent'], answer: 2, explain: 'Ele permite mate em um. Os pontos esperados das pretas despencam de cerca de 0,5 para 0: uma perda bem acima de 0,20.' },
        { type: 'move', text: 'Agora seja você a punir o erro: dê o mate.', moves: '1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6', solution: ['Qxf7#'], goal: 'mate', explain: 'Qxf7#! A dama, apoiada pelo bispo, dá mate. Deixar passar esse lance seria um **Miss**.' },
        { type: 'quiz', text: 'E se as brancas **não vissem** Qxf7# e jogassem um lance qualquer?', moves: '1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6', options: ['Seria Book', 'Seria um Miss: o adversário errou e a chance de ganhar escapou', 'Seria Brilliant', 'Seria Great'], answer: 1 },
        { type: 'move', text: 'As brancas acabaram de pegar o peão com **4.Nxe5?**. Puna o erro com as pretas!', moves: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxe5', solution: [['Qg5']], explain: 'Qg5! ataca ao mesmo tempo o cavalo de e5 e o peão de g2. Pegar o peão foi um erro: "ganhar material" não é o mesmo que "jogar bem".' },
        { type: 'info', title: 'Agora com as suas partidas', text: 'No **Tabuleiro**, jogue ou importe uma partida (PGN) e abra a aba **Revisão**. Você verá a classificação de cada lance, o gráfico de avaliação, a precisão estimada e os **momentos-chave**, com o melhor lance e a linha do motor.' },
      ],
    },
  ],
});

/* ------------------------------------------------------------------ */
/* Avançado · Ratings e Game Review                                     */
/* ------------------------------------------------------------------ */
Curriculum.addModule('avancado', {
  id: 'analise',
  name: 'Ratings e Game Review',
  desc: 'Ritmos, Elo, Glicko, rating de desempenho e como ler um Game Review.',
  lessons: [
    {
      title: 'Ritmos e ratings', icon: '⏱️', desc: 'Bullet, Blitz, Rapid, Daily e Puzzles.',
      steps: [
        { type: 'info', title: 'Um rating por ritmo', text: 'No Chess.com, cada ritmo tem seu próprio rating:\n\n• **Bullet**: partidas com menos de 3 minutos\n• **Blitz**: de 3 até menos de 10 minutos\n• **Rapid**: 10 minutos ou mais\n• **Daily**: dias por lance\n• **Puzzle Rating**: desempenho nos problemas táticos\n\nA categoria usa a **duração estimada**, que inclui o incremento. Por isso 2|12 conta como Rapid.' },
        { type: 'quiz', text: 'Uma partida **5|0** conta para qual rating?', options: ['Bullet', 'Blitz', 'Rapid', 'Daily'], answer: 1 },
        { type: 'quiz', text: 'E uma partida **10|0**?', options: ['Bullet', 'Blitz', 'Rapid', 'Daily'], answer: 2, explain: '10 minutos ou mais → Rapid.' },
        { type: 'quiz', text: 'Por que existem ratings separados para cada ritmo?', options: ['Para confundir os jogadores', 'Porque cada ritmo exige habilidades diferentes: quem é ótimo no Bullet pode não ser no Daily', 'Porque o motor é diferente', 'Não existem'], answer: 1 },
        { type: 'info', title: 'Começando num ritmo novo', text: 'Quando você joga um ritmo pela primeira vez, o Chess.com usa como ponto de partida seu rating em outro ritmo, de preferência o mais próximo (Blitz antes de Bullet para estrear no Rapid). Como a confiança nesse número é baixa, ele muda bastante nas primeiras partidas: é o **rating provisório**.' },
        { type: 'quiz', text: 'Você tem 1200 no Blitz e joga seu primeiro Rapid. O que acontece com o seu rating de Rapid?', options: ['Começa em zero', 'Começa perto do seu Blitz, com baixa confiança, e muda bastante nas primeiras partidas', 'Fica fixo em 1200 para sempre', 'É sorteado'], answer: 1 },
      ],
    },
    {
      title: 'Elo e Glicko', icon: '🧮', desc: 'As contas por trás do rating.',
      steps: [
        { type: 'info', title: 'Elo', text: 'No sistema **Elo**, a pontuação esperada de A contra B é:\n\n`E = 1 / (1 + 10^((Rb − Ra) / 400))`\n\nDepois da partida, `novo = R + K × (resultado − E)`. Ganhar quando já era favorito rende pouco; ganhar de alguém mais forte rende muito.' },
        { type: 'quiz', text: 'Um jogador de **1600** enfrenta um de **1400**. Qual a pontuação esperada do mais forte (aproximada)?', options: ['0,50', '0,64', '0,76', '0,91'], answer: 2, explain: 'E = 1 / (1 + 10^(−200/400)) = 1 / (1 + 0,316) ≈ 0,76.' },
        { type: 'quiz', text: 'E se os dois tiverem o **mesmo rating**?', options: ['0,25', '0,50', '0,75', '1,00'], answer: 1 },
        { type: 'info', title: 'Glicko e o RD', text: 'O Chess.com usa o sistema **Glicko**, criado por Mark Glickman. Além do rating, ele guarda o **RD** (desvio de rating), que mede a **confiança** no seu número:\n\n• RD alto → pouca confiança → o rating sobe e desce mais\n• RD diminui à medida que você joga\n• RD volta a crescer quando você fica sem jogar' },
        { type: 'quiz', text: 'Dois jogadores de mesmo rating vencem o mesmo adversário. Um tem **RD 50**, o outro **RD 250**. Quem ganha mais pontos?', options: ['O de RD 50', 'O de RD 250: com menos confiança no rating, ele se ajusta mais rápido', 'Os dois ganham igual', 'Nenhum ganha pontos'], answer: 1 },
        { type: 'quiz', text: 'Por que vencer um adversário **mais forte** rende mais pontos?', options: ['Porque o resultado era menos esperado', 'Porque o tabuleiro é maior', 'Por causa do horário', 'Não rende'], answer: 0 },
      ],
    },
    {
      title: 'Rating de desempenho', icon: '📊', desc: 'Rating real, Game Rating e Performance.',
      steps: [
        { type: 'info', title: 'Três números diferentes', text: '• **Rating real**: seu número oficial num ritmo, construído partida a partida.\n• **Game Rating** (no Game Review): uma estimativa de **a que nível você jogou naquela partida**. Pelo Chess.com, 2600 quer dizer que você jogou como um jogador médio de 2600 no site. O modelo não é público e **não muda seu rating**.\n• **Performance Rating**: o rating que explicaria seus **resultados** contra adversários de certo nível (em torneios ou séries de partidas).' },
        { type: 'quiz', text: 'Seu Game Rating numa partida foi **2100**, mas seu rating é 1500. Seu rating vai para 2100?', options: ['Sim, na hora', 'Não: o Game Rating é uma estimativa de uma única partida; o rating só muda pelos resultados', 'Sim, depois de 24 horas', 'Só se você ganhar a próxima'], answer: 1 },
        { type: 'info', title: 'Calculando o desempenho', text: 'Uma aproximação clássica é a **regra dos 400**:\n\n`desempenho ≈ média dos adversários + 400 × (vitórias − derrotas) / partidas`\n\nA FIDE e outros sites usam tabelas e métodos mais precisos, mas a ideia é a mesma.' },
        { type: 'quiz', text: 'Você jogou 3 partidas contra adversários de média **1500**: 2 vitórias e 1 derrota. Desempenho aproximado (regra dos 400)?', options: ['1500', '1567', '1633', '1900'], answer: 2, explain: '1500 + 400 × (2 − 1) / 3 ≈ 1500 + 133 = 1633.' },
      ],
    },
    {
      title: 'Lendo um Game Review', icon: '🧭', desc: 'Gráfico, fases, momentos-chave.',
      steps: [
        { type: 'info', title: 'Os elementos', text: '• **Accuracy**: precisão de 0 a 100 de cada lado\n• **Game Rating**: o nível em que você jogou naquela partida\n• **Fases**: desempenho na abertura, no meio-jogo e no final\n• **Classificações**: quantos Brilliant, Best, Mistake…\n• **Gráfico de avaliação**: quem estava melhor a cada lance\n• **Momentos-chave**: último lance de teoria, lances brilhantes, erros, oportunidades perdidas\n• **Show Moves / Retry**: ver as melhores continuações ou tentar de novo' },
        { type: 'quiz', text: 'O que o **gráfico de avaliação** mostra?', options: ['O tempo gasto em cada lance', 'Qual lado o motor considera melhor a cada lance; clicar num ponto leva à posição', 'O rating ao longo do mês', 'Quantas peças cada lado tem'], answer: 1 },
        { type: 'move', text: 'Encontre o tipo de lance que costuma receber **!!**: um sacrifício correto que leva ao mate.', fen: '3r3k/pp4pp/1q5N/3Q4/8/8/5PPP/6K1 w - - 0 1', solution: ['Qg8+', 'Rxg8', 'Nf7#'], explain: 'Qg8+!! entrega a dama: depois de Rxg8, Nf7# é o mate sufocado. É um sacrifício de peça, é o melhor lance e não deixa você em posição ruim: o perfil de um Brilliant.' },
        { type: 'quiz', text: 'Segundo o Chess.com, a definição de **sacrifício** para o Brilliant é mais generosa para…', options: ['jogadores de rating mais alto', 'jogadores de rating mais baixo (mais novos)', 'partidas de Bullet', 'quem joga de brancas'], answer: 1 },
        { type: 'quiz', text: 'A Revisão da Trilha mostrou "Erro" num lance seu. O que é correto concluir?', options: ['É uma classificação oficial do Chess.com', 'É uma estimativa feita com o motor da Trilha e as faixas documentadas; o Game Review oficial pode discordar', 'O lance é ilegal', 'Você perdeu rating'], answer: 1 },
      ],
    },
  ],
});
