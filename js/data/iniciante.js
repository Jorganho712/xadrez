/* Trilha do Xadrez — Nível INICIANTE */
Curriculum.addLevel({
  id: 'iniciante',
  name: 'Iniciante',
  emoji: '🌱',
  color: '#7fbf95',
  xp: 10,
  desc: 'Aprenda como as peças se movem, os primeiros golpes táticos, como começar a partida e como dar mate.',
  modules: [
    /* ------------------------------------------------------------ */
    {
      id: 'fundamentos',
      lessons: [
        {
          title: 'O tabuleiro', icon: '🏁', desc: 'Casas, colunas, fileiras e a posição inicial.',
          steps: [
            { type: 'info', title: 'Bem-vindo à trilha!', text: 'O xadrez é jogado num tabuleiro de **64 casas**. As **colunas** vão de **a** até **h** e as **fileiras** de **1** até **8**.\n\nCada casa tem um nome: a casa destacada é **e4** (coluna e, fileira 4).', highlight: ['e4'] },
            { type: 'info', title: 'A posição inicial', text: 'Cada jogador começa com 16 peças: 8 peões, 2 torres, 2 cavalos, 2 bispos, 1 dama e 1 rei.\n\nDica para montar: a **dama fica na casa da sua cor** (dama branca em casa clara, d1).\n\nAs **brancas sempre jogam primeiro**.', highlight: ['d1', 'd8'] },
            { type: 'quiz', text: 'Qual é o nome da casa destacada?', fen: '8/8/8/8/8/8/8/8 w - - 0 1', highlight: ['d5'], options: ['d5', 'e4', 'd4', 'c5'], answer: 0, explain: 'Coluna **d**, fileira **5**: casa d5.' },
            { type: 'quiz', text: 'E esta casa?', fen: '8/8/8/8/8/8/8/8 w - - 0 1', highlight: ['g2'], options: ['b7', 'g2', 'h2', 'g7'], answer: 1, explain: 'Coluna **g**, fileira **2**.' },
            { type: 'quiz', text: 'Quem faz o primeiro lance de uma partida?', options: ['As pretas', 'As brancas', 'Quem ganhar no sorteio', 'Tanto faz'], answer: 1, explain: 'Pela regra, as **brancas** sempre começam.' },
          ],
        },
        {
          title: 'Torre e Bispo', icon: '♜', desc: 'Peças de longo alcance: linhas retas e diagonais.',
          steps: [
            { type: 'info', title: 'A Torre', text: 'A **torre** anda em linha reta — pelas colunas e fileiras — quantas casas quiser, desde que o caminho esteja livre. Ela vale **5 pontos**.', fen: '8/8/8/3R4/8/8/8/8 w - - 0 1', arrows: ['d5d8', 'd5d1', 'd5a5', 'd5h5'] },
            { type: 'move', text: 'Capture o peão preto com a torre.', fen: '7k/p7/8/8/8/8/8/R5K1 w - - 0 1', solution: ['Rxa7'], explain: 'A torre subiu toda a coluna **a** e capturou o peão.' },
            { type: 'info', title: 'O Bispo', text: 'O **bispo** anda nas **diagonais**, quantas casas quiser. Cada jogador tem um bispo de casas claras e outro de casas escuras. Vale **3 pontos**.', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', arrows: ['d4h8', 'd4a7', 'd4a1', 'd4g1'] },
            { type: 'move', text: 'Capture o cavalo preto com o bispo.', fen: '7k/8/8/6n1/8/8/8/K1B5 w - - 0 1', solution: ['Bxg5'], explain: 'Pela diagonal c1–g5 o bispo alcança o cavalo.' },
            { type: 'quiz', text: 'Um bispo que começa numa casa clara pode chegar a uma casa escura?', options: ['Sim, se der a volta', 'Não, nunca', 'Só capturando', 'Só depois do roque'], answer: 1, explain: 'Andando na diagonal, o bispo **nunca muda a cor** da casa.' },
          ],
        },
        {
          title: 'Dama e Rei', icon: '♛', desc: 'A peça mais forte e a mais importante.',
          steps: [
            { type: 'info', title: 'A Dama', text: 'A **dama** combina torre + bispo: anda em linha reta **e** na diagonal, quantas casas quiser. É a peça mais forte e vale **9 pontos**.', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', arrows: ['d4d8', 'd4h8', 'd4h4', 'd4g1', 'd4d1', 'd4a1', 'd4a4', 'd4a7'] },
            { type: 'move', text: 'A torre preta está atacando sua dama. Capture-a!', fen: '7k/3r4/8/8/8/8/8/3Q3K w - - 0 1', solution: ['Qxd7'] },
            { type: 'info', title: 'O Rei', text: 'O **rei** anda **uma casa** em qualquer direção. Ele nunca pode ir para uma casa atacada pelo adversário. Se o rei for atacado e não tiver como escapar, a partida acaba!', fen: '8/8/8/8/4K3/8/8/8 w - - 0 1', arrows: ['e4e5', 'e4f5', 'e4f4', 'e4f3', 'e4e3', 'e4d3', 'e4d4', 'e4d5'] },
            { type: 'move', text: 'O rei também captura. Tome o peão (ele não está defendido).', fen: 'k7/8/8/4p3/4K3/8/8/8 w - - 0 1', solution: ['Kxe5'] },
            { type: 'quiz', text: 'O rei pode se mover para uma casa atacada por uma peça adversária?', options: ['Sim', 'Não', 'Só se capturar', 'Só no roque'], answer: 1, explain: 'Colocar o próprio rei em xeque é **ilegal**.' },
          ],
        },
        {
          title: 'Cavalo e Peão', icon: '♞', desc: 'O salto em "L" e o pequeno soldado.',
          steps: [
            { type: 'info', title: 'O Cavalo', text: 'O **cavalo** anda em **"L"**: duas casas numa direção e uma para o lado. É a única peça que **pula** por cima das outras. Vale **3 pontos**.', fen: '8/8/8/4N3/8/8/8/8 w - - 0 1', arrows: ['e5d7', 'e5f7', 'e5g6', 'e5g4', 'e5f3', 'e5d3', 'e5c4', 'e5c6'] },
            { type: 'move', text: 'A dama preta invadiu seu campo. Capture-a com o cavalo!', fen: '4k3/8/8/8/8/5q2/5P1P/4K1N1 w - - 0 1', solution: ['Nxf3'], explain: 'De g1 o cavalo salta direto para f3.' },
            { type: 'info', title: 'O Peão', text: 'O **peão** anda **uma casa para frente** (ou duas no primeiro lance), mas **captura na diagonal**. Ele nunca anda para trás. Vale **1 ponto**.', fen: '8/8/8/8/8/3p1p2/4P3/8 w - - 0 1', arrows: ['e2e3', 'e2e4', 'e2d3:red', 'e2f3:red'] },
            { type: 'move', text: 'Capture com o peão.', fen: '4k3/8/8/3np3/4P3/8/8/4K3 w - - 0 1', solution: ['exd5'], explain: 'O peão de e4 não pode avançar (e5 está ocupado), mas captura em d5.' },
            { type: 'quiz', text: 'Como o peão captura?', options: ['Para frente', 'Na diagonal, uma casa à frente', 'Para os lados', 'Para trás'], answer: 1 },
          ],
        },
        {
          title: 'Lances especiais', icon: '✨', desc: 'Roque, en passant e promoção.',
          steps: [
            { type: 'info', title: 'O Roque', text: 'No **roque**, o rei anda duas casas em direção a uma torre e a torre pula para o outro lado dele. Serve para proteger o rei e ativar a torre.\n\nCondições: rei e torre **nunca se moveram**, não há peças entre eles, e o rei **não está em xeque** nem passa por casa atacada.', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', arrows: ['e1g1', 'h1f1:blue', 'e1c1', 'a1d1:blue'] },
            { type: 'move', text: 'Faça o roque pequeno (arraste o rei duas casas para a direita).', moves: '1.e4 e5 2.Nf3 Nf6 3.Bc4 Bc5', solution: ['O-O'], explain: 'Rei em g1 e torre em f1: o rei fica seguro!' },
            { type: 'info', title: 'En passant', text: 'Se um peão adversário avança **duas casas** e para ao lado do seu peão, você pode capturá-lo **como se ele tivesse andado só uma** — mas apenas no lance imediatamente seguinte.\n\nAs pretas acabaram de jogar d7–d5.', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', arrows: ['e5d6'] },
            { type: 'move', text: 'Capture en passant!', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', solution: ['exd6'] },
            { type: 'info', title: 'Promoção', text: 'Quando um peão chega à última fileira, ele **vira outra peça** (dama, torre, bispo ou cavalo). Quase sempre escolhemos a **dama**.', fen: '7k/4P3/8/8/8/8/8/4K3 w - - 0 1', arrows: ['e7e8'] },
            { type: 'move', text: 'Promova o peão a dama.', fen: '7k/4P3/8/8/8/8/8/4K3 w - - 0 1', solution: ['e8=Q+'] },
          ],
        },
        {
          title: 'Xeque e xeque-mate', icon: '👑', desc: 'O objetivo do jogo.',
          steps: [
            { type: 'info', title: 'Xeque', text: 'Quando o rei é atacado, ele está em **xeque**. Há três formas de se defender:\n1. **Mover** o rei;\n2. **Bloquear** o ataque com outra peça;\n3. **Capturar** a peça atacante.', fen: '4k3/8/8/8/8/8/8/4R1K1 b - - 0 1', arrows: ['e1e8:red'] },
            { type: 'quiz', text: 'Quantas formas existem de sair de um xeque?', options: ['1', '2', '3', '4'], answer: 2, explain: 'Mover o rei, bloquear ou capturar.' },
            { type: 'move', text: 'Dê um xeque no rei preto com a torre.', fen: '7k/8/8/8/8/8/8/R5K1 w - - 0 1', goal: 'check', solution: ['Ra8+'] },
            { type: 'info', title: 'Xeque-mate', text: 'Se o rei está em xeque e **não há nenhuma defesa**, é **xeque-mate** — fim de jogo! Aqui, a torre em a8 dá mate porque os próprios peões pretos prendem o rei.', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', arrows: ['a1a8'] },
            { type: 'move', text: 'Dê xeque-mate em 1 lance.', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', goal: 'mate', solution: ['Ra8#'] },
            { type: 'move', text: 'Mate em 1 com a dama.', fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', goal: 'mate', solution: ['Qg7#'], explain: 'A dama em g7 é protegida pelo rei: o rei preto não tem para onde ir.' },
          ],
        },
      ],
    },
    /* ------------------------------------------------------------ */
    {
      id: 'taticas',
      lessons: [
        {
          title: 'Peças indefesas', icon: '🎯', desc: 'Encontre o que está "pendurado".',
          steps: [
            { type: 'info', title: 'Sempre olhe o que está solto', text: 'Uma peça **indefesa** (ou "pendurada") pode ser capturada de graça. Antes de cada lance, pergunte-se:\n• Que peças do adversário estão sem proteção?\n• Alguma peça minha está sem proteção?' },
            { type: 'move', text: 'O cavalo preto ficou sem defesa. Capture-o!', fen: '4k3/8/8/7n/8/8/8/3QK3 w - - 0 1', solution: ['Qxh5+'], explain: 'E ainda com xeque!' },
            { type: 'move', text: 'Duas peças pretas estão atacadas. Capture a que está **indefesa**.', fen: '6k1/2p2ppp/3b4/8/n2R4/8/5PPP/6K1 w - - 0 1', solution: ['Rxa4'], explain: 'O bispo em d6 está protegido pelo peão c7; o cavalo em a4, não.' },
            { type: 'move', text: 'Agora você joga de pretas: o bispo branco foi longe demais.', moves: '1.e4 e5 2.d3 d6 3.Bg5', solution: ['Qxg5'], explain: 'Nenhuma peça branca protegia g5.' },
          ],
        },
        {
          title: 'Garfo', icon: '🍴', desc: 'Um ataque, dois alvos.',
          steps: [
            { type: 'info', title: 'Ataque duplo', text: 'No **garfo**, uma peça ataca **duas** peças adversárias ao mesmo tempo. O oponente só consegue salvar uma! O cavalo é o mestre dos garfos.', fen: 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1', arrows: ['c7e8:red', 'c7a8:red'] },
            { type: 'move', text: 'Encontre o garfo de cavalo e ganhe a torre.', fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', solution: ['Nc7+', 'Kd7', 'Nxa8'] },
            { type: 'move', text: 'Até um peão pode dar garfo! Ataque os dois cavalos.', fen: '4k3/8/2n1n3/8/3P4/8/8/4K3 w - - 0 1', solution: ['d5', 'Ng5', 'dxc6'] },
            { type: 'move', text: 'Garfo de dama: xeque e ataque à torre ao mesmo tempo.', fen: 'r5k1/6pp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', solution: ['Qd5+', 'Kh8', 'Qxa8+'] },
          ],
        },
        {
          title: 'Mate no corredor', icon: '🚪', desc: 'Quando os próprios peões prendem o rei.',
          steps: [
            { type: 'info', title: 'O rei sem "respiro"', text: 'Um rei rocado atrás dos próprios peões não tem casas de fuga. Uma torre ou dama na **última fileira** dá mate. Por isso muitos jogadores fazem "luft" (h3 ou g3) para criar uma saída.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', arrows: ['d1d8'] },
            { type: 'move', text: 'Mate em 1.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', goal: 'mate', solution: ['Rd8#'] },
            { type: 'move', text: 'De pretas: mate em 1.', fen: '3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1', goal: 'mate', solution: ['Rd1#'] },
            { type: 'move', text: 'Mate em 1 (capturando).', fen: '2r3k1/5ppp/8/8/8/8/5PPP/2R3K1 w - - 0 1', goal: 'mate', solution: ['Rxc8#'] },
          ],
        },
      ],
    },
    /* ------------------------------------------------------------ */
    {
      id: 'aberturas',
      lessons: [
        {
          title: 'Princípios de abertura', icon: '🧭', desc: 'Centro, desenvolvimento e segurança do rei.',
          steps: [
            { type: 'info', title: 'As 4 regras de ouro', text: '1. **Controle o centro** com peões (e4, d4).\n2. **Desenvolva** cavalos e bispos rapidamente.\n3. **Faça o roque** cedo.\n4. **Não mova a mesma peça duas vezes** nem tire a dama cedo sem motivo.', arrows: ['e2e4', 'd2d4', 'g1f3:blue', 'b1c3:blue'] },
            { type: 'quiz', text: 'Qual destes é o melhor primeiro lance?', options: ['1.h4', '1.e4', '1.a3', '1.Nh3'], answer: 1, explain: '1.e4 ocupa o centro e libera a dama e o bispo.' },
            { type: 'move', text: 'Ocupe o centro com um peão (duas casas).', solution: [['e4', 'd4']] },
            { type: 'quiz', text: 'Após 1.e4 e5, qual lance desenvolve uma peça **e** ataca um peão?', moves: '1.e4 e5', options: ['2.Nf3', '2.Qh5', '2.a3', '2.Ke2'], answer: 0, explain: '2.Nf3 desenvolve e ataca o peão de e5. 2.Qh5 também ataca, mas expõe a dama cedo.' },
          ],
        },
        {
          title: 'Abertura Italiana', icon: '🇮🇹', desc: '1.e4 e5 2.Nf3 Nc6 3.Bc4',
          steps: [
            { type: 'info', title: 'Uma abertura clássica', text: 'A **Italiana** desenvolve o cavalo e o bispo rapidamente. O bispo em c4 mira **f7**, a casa mais fraca das pretas (defendida só pelo rei).', moves: '1.e4 e5 2.Nf3 Nc6 3.Bc4', arrows: ['c4f7:red'] },
            { type: 'move', text: 'Jogue a Italiana com as brancas. Siga as setas.', solution: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'], guided: true },
            { type: 'move', text: 'Agora sem ajuda!', solution: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'] },
            { type: 'quiz', text: 'Por que o bispo vai para c4?', moves: '1.e4 e5 2.Nf3 Nc6 3.Bc4', options: ['Para mirar f7, o ponto fraco das pretas', 'Para proteger o rei', 'Para capturar o peão de e5', 'Sem motivo especial'], answer: 0 },
          ],
        },
        {
          title: 'Mate do Pastor', icon: '🐑', desc: 'O golpe mais famoso — e como se defender.',
          steps: [
            { type: 'info', title: 'O ataque a f7', text: 'Dama e bispo atacam juntos a casa **f7**. Se as pretas se descuidarem, **Qxf7** é mate!', moves: '1.e4 e5 2.Bc4 Nc6 3.Qh5', arrows: ['h5f7:red', 'c4f7:red'] },
            { type: 'move', text: 'As pretas erraram com 3...Nf6?? Dê o mate!', moves: '1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6', goal: 'mate', solution: ['Qxf7#'] },
            { type: 'move', text: 'Agora você é das pretas. Defenda-se da ameaça em f7!', moves: '1.e4 e5 2.Bc4 Nc6 3.Qh5', solution: [['g6', 'Qe7', 'Qf6']], explain: '3...g6 expulsa a dama; 3...Qe7 e 3...Qf6 defendem f7.' },
            { type: 'quiz', text: 'Tirar a dama no 2º ou 3º lance costuma ser…', options: ['Sempre a melhor ideia', 'Arriscado: a dama vira alvo e atrasa o desenvolvimento', 'Obrigatório', 'Proibido pelas regras'], answer: 1 },
          ],
        },
      ],
    },
    /* ------------------------------------------------------------ */
    {
      id: 'finais',
      lessons: [
        {
          title: 'Mate com Dama', icon: '♕', desc: 'Dama e rei contra rei solitário.',
          steps: [
            { type: 'info', title: 'A técnica', text: '1. Use a dama para **encurralar** o rei adversário (a um "salto de cavalo" de distância).\n2. Traga o **seu rei** para ajudar.\n3. Dê mate na borda.\n\n⚠️ Cuidado com o **afogamento**: se o rei adversário não tiver lances e não estiver em xeque, é empate!', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1' },
            { type: 'move', text: 'Mate em 1.', fen: 'k7/8/1K6/8/8/8/7Q/8 w - - 0 1', goal: 'mate', solution: ['Qh8#'] },
            { type: 'play', text: 'Agora contra o computador: dê mate em até **20 lances**.', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'mate', maxMoves: 20, aiLevel: 3 },
          ],
        },
        {
          title: 'Mate da escada', icon: '🪜', desc: 'Duas torres trabalhando juntas.',
          steps: [
            { type: 'info', title: 'Escada de torres', text: 'Uma torre corta uma fileira, a outra dá xeque na fileira seguinte. Alternando, elas "sobem a escada" até a borda.', fen: '8/8/8/4k3/8/8/R7/1R2K3 w - - 0 1', arrows: ['b1b5:blue', 'a2a6:blue'] },
            { type: 'move', text: 'Termine a escada: mate em 1.', fen: '4k3/R7/8/8/8/8/8/1R2K3 w - - 0 1', goal: 'mate', solution: ['Rb8#'] },
            { type: 'play', text: 'Dê mate com as duas torres em até **20 lances**.', fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1', goal: 'mate', maxMoves: 20, aiLevel: 3 },
          ],
        },
        {
          title: 'Regra do quadrado', icon: '⬛', desc: 'O rei alcança o peão?',
          steps: [
            { type: 'info', title: 'Desenhe o quadrado', text: 'Trace um quadrado do peão até a casa de promoção. Se o rei adversário **consegue entrar no quadrado** (considerando de quem é a vez), ele alcança o peão.', fen: '8/8/8/4k3/P7/8/8/7K b - - 0 1', highlight: ['a4', 'a5', 'a6', 'a7', 'a8', 'b4', 'b5', 'b6', 'b7', 'b8', 'c4', 'c5', 'c6', 'c7', 'c8', 'd4', 'd5', 'd6', 'd7', 'd8', 'e4', 'e5', 'e6', 'e7', 'e8'] },
            { type: 'quiz', text: 'Pretas jogam. O rei preto alcança o peão?', fen: '8/8/8/5k2/P7/8/8/7K b - - 0 1', options: ['Sim', 'Não'], answer: 0, explain: 'Com Ke5 o rei entra no quadrado (a4–e8) e alcança o peão.' },
            { type: 'quiz', text: 'Pretas jogam. E agora?', fen: '8/8/8/6k1/P7/8/8/7K b - - 0 1', options: ['Sim', 'Não'], answer: 1, explain: 'De g5 o rei não consegue entrar no quadrado a tempo.' },
            { type: 'play', text: 'Brancas jogam: promova o peão!', fen: '8/8/8/6k1/P7/8/8/7K w - - 0 1', goal: 'promote', maxMoves: 6, aiLevel: 3 },
          ],
        },
      ],
    },
    /* ------------------------------------------------------------ */
    {
      id: 'estrategia',
      lessons: [
        {
          title: 'Valor das peças', icon: '⚖️', desc: 'Saiba quando uma troca é boa.',
          steps: [
            { type: 'info', title: 'A tabela de pontos', text: '♟ Peão = **1**\n♞ Cavalo = **3**\n♝ Bispo = **3**\n♜ Torre = **5**\n♛ Dama = **9**\n♚ Rei = não tem preço!\n\nSão valores aproximados: a posição também conta.' },
            { type: 'quiz', text: 'Trocar sua torre pelo cavalo adversário é…', options: ['Bom: ganho 2 pontos', 'Ruim: perco 2 pontos', 'Igual', 'Depende só da cor'], answer: 1 },
            { type: 'quiz', text: 'Quanto valem duas torres, em pontos?', options: ['6', '9', '10', '12'], answer: 2 },
            { type: 'move', text: 'Seu cavalo pode capturar uma torre. Faça a troca vantajosa!', fen: 'r3r1k1/2N2ppp/8/8/8/8/5PPP/6K1 w - - 0 1', solution: [['Nxa8', 'Nxe8']], explain: 'Mesmo que recapturem, você trocou 3 pontos por 5 — a "qualidade".' },
          ],
        },
        {
          title: 'Controle do centro', icon: '🎯', desc: 'As casas d4, e4, d5 e e5.',
          steps: [
            { type: 'info', title: 'Por que o centro?', text: 'Peças no **centro** controlam mais casas e chegam rápido a qualquer lado do tabuleiro. Um cavalo no centro ataca 8 casas; no canto, só 2!', highlight: ['d4', 'e4', 'd5', 'e5'] },
            { type: 'quiz', text: 'Qual lance controla melhor o centro?', options: ['1.a4', '1.d4', '1.h3', '1.Na3'], answer: 1 },
            { type: 'move', text: 'Desenvolva um cavalo rumo ao centro.', moves: '1.e4 e5', solution: [['Nf3', 'Nc3']], explain: 'Cavalos em f3/c3 controlam casas centrais.' },
          ],
        },
        {
          title: 'Segurança do rei', icon: '🛡️', desc: 'Roque cedo, rei protegido.',
          steps: [
            { type: 'info', title: 'Rei no centro = perigo', text: 'Com o rei no centro, as colunas d e e costumam se abrir e o rei vira alvo. O **roque** coloca o rei atrás de peões e conecta as torres.' },
            { type: 'move', text: 'Coloque o rei em segurança.', moves: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5', solution: ['O-O'] },
            { type: 'quiz', text: 'Depois do roque, o que geralmente NÃO devemos fazer?', options: ['Conectar as torres', 'Avançar sem necessidade os peões na frente do rei', 'Desenvolver as peças', 'Disputar o centro'], answer: 1, explain: 'Mover os peões do roque cria fraquezas perto do rei.' },
          ],
        },
      ],
    },
  ],
});
