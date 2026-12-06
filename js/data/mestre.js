/* Trilha do Xadrez — Nível MESTRE */
(function () {
  const OPERA = '1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3 Qe7 8.Nc3 c6 9.Bg5 b5 10.Nxb5 cxb5 11.Bxb5+ Nbd7 12.O-O-O Rd8';
  const LEGAL = '1.e4 e5 2.Nf3 d6 3.Bc4 Bg4 4.Nc3 g6';

  Curriculum.addLevel({
    id: 'mestre',
    name: 'Mestre',
    emoji: '👑',
    color: '#d4af61',
    xp: 25,
    desc: 'Combinações longas, partidas imortais, repertório de elite e finais de estudo. Aqui cada lance conta.',
    modules: [
      {
        id: 'taticas',
        lessons: [
          {
            title: 'Mate em 3', icon: '🧩', desc: 'Calcule a sequência completa.',
            steps: [
              { type: 'info', title: 'Cálculo forçado', text: 'Em combinações longas, procure **lances forçantes** na ordem: **xeques, capturas e ameaças**. Visualize a posição final antes de começar.' },
              { type: 'move', text: 'Mate em 3: cavalo, dama e torre trabalham juntos.', fen: 'q4rk1/pp3ppp/8/3N3Q/8/4R3/5PPP/6K1 w - - 0 1', goal: 'mate', solution: ['Ne7+', 'Kh8', 'Qxh7+', 'Kxh7', 'Rh3#'], explain: 'O cavalo em e7 tira g8 e g6 do rei; depois o sacrifício abre a coluna h (mate de Anastasia).' },
              { type: 'move', text: 'De pretas: mate em 1 contra o roque fraco.', fen: '6k1/5ppp/8/8/6nq/8/5PPP/5RK1 b - - 0 1', goal: 'mate', solution: ['Qxh2#'] },
            ],
          },
          {
            title: 'A combinação da Ópera', icon: '🎭', desc: 'Morphy, Paris, 1858.',
            steps: [
              { type: 'info', title: 'Desenvolvimento acima de tudo', text: 'Na famosa **"Partida da Ópera"**, Paul Morphy desenvolveu todas as peças enquanto as pretas ficaram com o rei no centro e peças presas. Agora, com as brancas, ele termina com uma das combinações mais bonitas da história.', moves: OPERA, arrows: ['d1d7:red', 'b5d7:red'] },
              { type: 'move', text: 'Reproduza a combinação de Morphy até o mate (5 lances).', moves: OPERA, goal: 'mate', solution: ['Rxd7', 'Rxd7', 'Rd1', 'Qe6', 'Bxd7+', 'Nxd7', 'Qb8+', 'Nxb8', 'Rd8#'] },
              { type: 'quiz', text: 'Qual o tema central que torna a combinação possível?', moves: OPERA, options: ['A cravada do cavalo de d7 e a vantagem de desenvolvimento', 'Um peão passado', 'O par de bispos das pretas', 'A regra do quadrado'], answer: 0 },
            ],
          },
        ],
      },
      {
        id: 'aberturas',
        lessons: [
          {
            title: 'Siciliana Najdorf', icon: '🦂', desc: '5...a6 — a escolha de campeões.',
            steps: [
              { type: 'info', title: 'Um lance pequeno, uma grande ideia', text: '**5...a6** controla b5 (sem Nb5 nem Bb5) e prepara ...e5 ou ...b5. É flexível e extremamente rica.', moves: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6', highlight: ['b5'] },
              { type: 'move', text: 'Jogue a Najdorf com as pretas.', userColor: 'b', solution: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'] },
              { type: 'quiz', text: 'Qual casa 5...a6 controla?', options: ['b5', 'e5', 'h5', 'd5'], answer: 0 },
            ],
          },
          {
            title: 'Defesa Grünfeld', icon: '🎯', desc: 'Deixe-os ocupar o centro… e destrua-o.',
            steps: [
              { type: 'info', title: 'Atacar o centro de longe', text: 'As pretas trocam em c3 e pressionam d4 com o bispo de g7, ...c5 e ...Nc6. O centro branco é grande, mas pode virar alvo.', moves: '1.d4 Nf6 2.c4 g6 3.Nc3 d5 4.cxd5 Nxd5 5.e4 Nxc3 6.bxc3 Bg7', arrows: ['g7d4:red', 'c7c5:blue'] },
              { type: 'move', text: 'Jogue a variante da troca com as pretas.', userColor: 'b', solution: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4', 'Nxc3', 'bxc3', 'Bg7'] },
              { type: 'quiz', text: 'Qual o alvo principal das pretas na Grünfeld (troca)?', options: ['O peão de d4', 'O peão de h2', 'A torre de a1', 'O rei branco'], answer: 0 },
            ],
          },
          {
            title: 'Berlim', icon: '🧱', desc: 'O "muro" que neutraliza a Espanhola.',
            steps: [
              { type: 'info', title: 'Final antecipado', text: 'Na **Defesa Berlim** as pretas aceitam um final sem damas com o rei em d8, mas com o par de bispos e uma estrutura muito sólida.', moves: '1.e4 e5 2.Nf3 Nc6 3.Bb5 Nf6 4.O-O Nxe4 5.d4 Nd6 6.Bxc6 dxc6 7.dxe5 Nf5 8.Qxd8+ Kxd8' },
              { type: 'move', text: 'Jogue o final da Berlim com as pretas.', userColor: 'b', solution: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6', 'Bxc6', 'dxc6', 'dxe5', 'Nf5', 'Qxd8+', 'Kxd8'] },
              { type: 'quiz', text: 'Qual a compensação das pretas pelo rei que não roca?', options: ['Par de bispos e estrutura sólida', 'Um peão a mais', 'Ataque de mate imediato', 'Nenhuma'], answer: 0 },
            ],
          },
          {
            title: 'Armadilha de Légal', icon: '🪤', desc: 'Sacrificar a dama por um mate.',
            steps: [
              { type: 'info', title: 'A cravada é falsa', text: 'O bispo em g4 "crava" o cavalo de f3 contra a dama — mas a cravada é **relativa**! Se as pretas capturarem a dama, levam mate.', moves: LEGAL, arrows: ['g4d1:red', 'f3e5'] },
              { type: 'move', text: 'Arme a armadilha e dê mate.', moves: LEGAL, goal: 'mate', trap: true, solution: ['Nxe5', 'Bxd1', 'Bxf7+', 'Ke7', 'Nd5#'], explain: 'Na prática, as pretas deveriam ter jogado 5...dxe5 — mas a ganância pela dama custa a partida.' },
              { type: 'quiz', text: 'Depois de 5.Nxe5, qual é a melhor resposta das pretas?', moves: LEGAL + ' 5.Nxe5', options: ['5...dxe5, recuperando a peça', '5...Bxd1??', '5...f6', '5...Ke7'], answer: 0, explain: '5...dxe5 6.Qxg4 e as brancas ficam só com um peão a mais.' },
            ],
          },
        ],
      },
      {
        id: 'finais',
        lessons: [
          {
            title: 'Ruptura de peões', icon: '💣', desc: 'Três contra três… e um passa.',
            steps: [
              { type: 'info', title: 'O estudo clássico', text: 'Com peões em a5, b5, c5 contra a7, b7, c7, as brancas abrem caminho com **b6!**. Depois de qualquer captura, o outro peão avança e um deles promove.', fen: '8/ppp5/7k/PPP5/8/8/8/7K w - - 0 1', arrows: ['b5b6'] },
              { type: 'play', text: 'Execute a ruptura e promova um peão.', fen: '8/ppp5/7k/PPP5/8/8/8/7K w - - 0 1', goal: 'promote', maxMoves: 7, aiLevel: 3 },
              { type: 'quiz', text: 'Após 1.b6 cxb6, qual é o lance correto?', fen: '8/pp6/1p5k/P1P5/8/8/8/7K w - - 0 1', options: ['2.a6!', '2.cxb6', '2.c6', '2.Kg2'], answer: 0, explain: '2.a6! bxa6 3.c6 e o peão c corre para a promoção.' },
            ],
          },
          {
            title: 'Oposição distante', icon: '📏', desc: 'Contando casas.',
            steps: [
              { type: 'info', title: 'Ímpar é bom para quem não joga', text: 'Com os reis na mesma coluna, conte as casas entre eles. Se o número é **ímpar** e é a vez do adversário, você tem a **oposição** (mesmo que distante).' },
              { type: 'quiz', text: 'Brancas jogam. Qual lance conquista a oposição distante?', fen: '4k3/8/8/8/8/8/8/4K3 w - - 0 1', options: ['Ke2', 'Kd1', 'Kf1', 'Kd2'], answer: 0, explain: 'Com Ke2 ficam 5 casas entre os reis (número ímpar) e as pretas jogam.' },
            ],
          },
          {
            title: 'Zugzwang recíproco', icon: '⏳', desc: 'Quem jogar, perde.',
            steps: [
              { type: 'info', title: 'O "trébuchet"', text: 'Cada rei ataca o peão adversário e defende o próprio. Quem tiver de mover **perde o peão** — e geralmente a partida.', fen: '8/8/8/2Kp4/3Pk3/8/8/8 w - - 0 1', highlight: ['c5', 'e4'] },
              { type: 'quiz', text: 'Brancas jogam. O que acontece?', fen: '8/8/8/2Kp4/3Pk3/8/8/8 w - - 0 1', options: ['As brancas perdem o peão de d4', 'As brancas ganham o peão de d5', 'Empate imediato', 'As brancas dão xeque'], answer: 0 },
              { type: 'quiz', text: 'E se forem as pretas a jogar?', fen: '8/8/8/2Kp4/3Pk3/8/8/8 b - - 0 1', options: ['As pretas perdem o peão de d5', 'As pretas ganham o peão de d4', 'Nada muda'], answer: 0 },
            ],
          },
        ],
      },
      {
        id: 'estrategia',
        lessons: [
          {
            title: 'Lições da Ópera', icon: '🎼', desc: 'Desenvolvimento, iniciativa e rei no centro.',
            steps: [
              { type: 'info', title: 'Lance 12', text: 'Contem as peças desenvolvidas: as brancas têm **tudo em jogo** e o rei rocado; as pretas têm o rei em e8, a torre de h8 e o bispo de f8 ainda em casa. Diferenças de desenvolvimento assim pedem **ação imediata** antes que o adversário se reorganize.', moves: OPERA },
              { type: 'quiz', text: 'Por que as brancas devem agir rápido nesta posição?', moves: OPERA, options: ['Porque a vantagem de desenvolvimento é temporária', 'Porque estão com material a mais', 'Por causa da regra dos 50 lances', 'Não precisam agir'], answer: 0 },
              { type: 'quiz', text: 'Qual peça preta está cravada e é o alvo da combinação?', moves: OPERA, options: ['O cavalo de d7', 'O peão de e5', 'A dama de e7', 'A torre de h8'], answer: 0 },
            ],
          },
          {
            title: 'Avaliação de posições', icon: '📊', desc: 'Pense como um mestre.',
            steps: [
              { type: 'info', title: 'Os fatores', text: 'Avaliar é pesar: **material**, **segurança dos reis**, **atividade das peças**, **estrutura de peões** e **controle do espaço/centro**. Material é só um dos fatores!' },
              { type: 'quiz', text: 'Posição aberta, rei adversário preso no centro e você mais desenvolvido. O que fazer?', options: ['Abrir linhas rapidamente e atacar', 'Fechar o centro com peões', 'Trocar as damas imediatamente', 'Esperar com lances de torre'], answer: 0, explain: 'A vantagem de desenvolvimento é temporária: converta-a em ataque abrindo linhas.' },
              { type: 'quiz', text: 'Num final de torres, o que costuma ser mais importante?', options: ['A atividade da torre', 'Ter o par de bispos', 'Ter feito o roque', 'A posição da dama'], answer: 0 },
            ],
          },
        ],
      },
    ],
  });
})();
