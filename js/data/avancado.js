/* Trilha do Xadrez — Nível AVANÇADO */
Curriculum.addLevel({
  id: 'avancado',
  name: 'Avançado',
  emoji: '🔥',
  color: '#d98a5f',
  xp: 20,
  desc: 'Mates clássicos e sacrifícios, aberturas de combate, posições teóricas de torre e planos posicionais profundos.',
  modules: [
    {
      id: 'taticas',
      lessons: [
        {
          title: 'Mates clássicos', icon: '🏛️', desc: 'Mate abafado e mate de Anastasia.',
          steps: [
            { type: 'info', title: 'Mate abafado', text: 'No **mate abafado**, o rei fica cercado pelas próprias peças e o cavalo dá o golpe final. O padrão clássico: **sacrifício de dama em g8**, a torre recaptura e o cavalo dá mate em f7.', fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1', arrows: ['h6f7'] },
            { type: 'move', text: 'Mate em 2 — o legado de Philidor.', fen: '3r3k/pp4pp/1q5N/3Q4/8/8/5PPP/6K1 w - - 0 1', goal: 'mate', solution: ['Qg8+', 'Rxg8', 'Nf7#'] },
            { type: 'info', title: 'Mate de Anastasia', text: 'Cavalo em **e7** cobre g8 e g6; uma torre (ou dama) dá mate pela **coluna h**. Muitas vezes começa com um sacrifício em h7.', fen: '5r2/4Nppk/8/8/8/7R/8/6K1 b - - 0 1', arrows: ['h3h7:red'] },
            { type: 'move', text: 'Mate em 2 com sacrifício.', fen: '3q1r1k/4Nppp/8/7Q/8/4R3/5PPP/6K1 w - - 0 1', goal: 'mate', solution: ['Qxh7+', 'Kxh7', 'Rh3#'] },
          ],
        },
        {
          title: 'Sacrifício grego', icon: '🏺', desc: 'O clássico Bxh7+.',
          steps: [
            { type: 'info', title: 'Quando funciona', text: 'O **sacrifício grego** (Bxh7+, Ng5+, Qh5) funciona quando:\n• o bispo mira h7 e o cavalo pode ir a g5;\n• a dama chega a h5 rapidamente;\n• as pretas **não têm cavalo em f6** (um peão em e5 ajuda a expulsá-lo);\n• a defesa não consegue usar o bispo/dama para cobrir g5 ou h7.', fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/3B1N2/PPP2PPP/RNBQ1RK1 w - - 0 8', arrows: ['d3h7:red', 'f3g5:blue', 'd1h5:blue'] },
            { type: 'move', text: 'Encontre o sacrifício e conduza o ataque (as pretas defendem com Kg8).', fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/3B1N2/PPP2PPP/RNBQ1RK1 w - - 0 8', solution: ['Bxh7+', 'Kxh7', 'Ng5+', 'Kg8', 'Qh5'], skipEngine: true, explain: 'Ameaça Qh7+ e o ataque é fortíssimo: as pretas terão de entregar material. Se 2...Kh6, 3.Nxe6+ (xeque descoberto do bispo de c1) ganha a dama; se 2...Kg6, 3.Qg4 renova as ameaças.' },
            { type: 'quiz', text: 'Qual peça preta costuma impedir o sacrifício grego?', options: ['Um cavalo em f6', 'Uma torre em a8', 'Um peão em a7', 'O bispo em c8'], answer: 0, explain: 'O cavalo em f6 defende h7 e a casa h5.' },
          ],
        },
        {
          title: 'Mate de Boden', icon: '✖️', desc: 'Dois bispos em X.',
          steps: [
            { type: 'info', title: 'Bispos cruzados', text: 'Contra o roque grande, dois bispos em diagonais cruzadas podem dar mate. O sacrifício de dama em **c6** abre a diagonal **a6–c8**.', fen: '2kr4/p2n4/2p5/8/5B2/8/4B3/6K1 w - - 0 1', arrows: ['f4b8:blue', 'e2a6:blue'] },
            { type: 'move', text: 'Mate em 2 com sacrifício de dama.', fen: '2kr3r/pp1n1ppp/2n5/7q/5B2/5Q2/PPP1BPPP/R3R1K1 w - - 0 1', goal: 'mate', solution: ['Qxc6+', 'bxc6', 'Ba6#'] },
            { type: 'quiz', text: 'Por que b8 e c7 não servem de fuga no mate final?', options: ['O bispo de f4 controla a diagonal b8–h2', 'O cavalo branco controla', 'São casas do rei branco', 'Porque o rei está cravado'], answer: 0 },
          ],
        },
      ],
    },
    {
      id: 'aberturas',
      lessons: [
        {
          title: 'Índia do Rei', icon: '🐉', desc: 'Fianqueto e contra-ataque no centro.',
          steps: [
            { type: 'info', title: 'Hipermodernismo', text: 'As pretas deixam as brancas ocuparem o centro e depois o atacam com **...e5** ou **...c5**. O bispo em g7 é a alma da defesa.', moves: '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O', arrows: ['g7d4:red'] },
            { type: 'move', text: 'Monte a Índia do Rei com as pretas.', userColor: 'b', solution: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O'], guided: true },
            { type: 'move', text: 'De memória.', userColor: 'b', solution: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O'] },
            { type: 'quiz', text: 'Qual a ruptura central típica das pretas na Índia do Rei?', options: ['...e5', '...h5', '...a5', '...b5 sempre'], answer: 0 },
          ],
        },
        {
          title: 'Gambito do Rei', icon: '⚔️', desc: '1.e4 e5 2.f4 — romantismo puro.',
          steps: [
            { type: 'info', title: 'Abrir a coluna f', text: 'As brancas entregam o peão f para abrir a **coluna f** e dominar o centro com d4. Na variante Kieseritzky as brancas atacam a cadeia de peões das pretas com h4 e Ne5.', moves: '1.e4 e5 2.f4 exf4 3.Nf3 g5 4.h4 g4 5.Ne5' },
            { type: 'move', text: 'Jogue a Kieseritzky com as brancas.', solution: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'h4', 'g4', 'Ne5'], guided: true },
            { type: 'move', text: 'Agora sozinho.', solution: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'h4', 'g4', 'Ne5'] },
            { type: 'quiz', text: 'Qual o principal risco do Gambito do Rei para as brancas?', options: ['A diagonal e1–h4 e o rei exposto', 'Perder a dama no lance 3', 'Não poder fazer roque grande', 'Nenhum'], answer: 0 },
          ],
        },
        {
          title: 'Defesa Eslava', icon: '🏔️', desc: '1.d4 d5 2.c4 c6',
          steps: [
            { type: 'info', title: 'Solidez com bispo livre', text: 'A **Eslava** defende d5 com o peão c sem trancar o bispo de c8. Na linha principal as pretas capturam em c4 e tentam manter o peão com ...b5 ou devolvem com desenvolvimento ativo.', moves: '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3 dxc4' },
            { type: 'move', text: 'Jogue a Eslava com as pretas.', userColor: 'b', solution: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4'], guided: true },
            { type: 'move', text: 'De memória.', userColor: 'b', solution: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4'] },
          ],
        },
        {
          title: 'Abertura Inglesa', icon: '🎩', desc: '1.c4 — uma Siciliana invertida.',
          steps: [
            { type: 'info', title: 'Flexibilidade', text: 'Com **1.c4** as brancas controlam d5 pelo flanco e mantêm opções de transpor para várias estruturas. Contra 1...e5 surge uma Siciliana com uma tempo a mais.', moves: '1.c4 e5 2.Nc3 Nf6 3.g3 d5 4.cxd5 Nxd5 5.Bg2', arrows: ['g2d5:red'] },
            { type: 'move', text: 'Jogue a Inglesa com as brancas.', solution: ['c4', 'e5', 'Nc3', 'Nf6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2'], guided: true },
            { type: 'move', text: 'De memória.', solution: ['c4', 'e5', 'Nc3', 'Nf6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2'] },
          ],
        },
      ],
    },
    {
      id: 'finais',
      lessons: [
        {
          title: 'Posição de Lucena', icon: '🌉', desc: 'Construindo a ponte.',
          steps: [
            { type: 'info', title: 'A técnica da ponte', text: 'Rei no canto de promoção, peão na 7ª, rei adversário cortado. O método:\n1. Leve a torre à **4ª fileira** (Rd4!).\n2. Saia com o rei e aproxime-se da torre.\n3. Quando a torre preta der xeque, **bloqueie com a torre** — é a "ponte".', fen: '1K6/1P2k3/8/8/8/8/2r5/3R4 w - - 0 1', arrows: ['d1d4'] },
            { type: 'quiz', text: 'Qual o primeiro lance da técnica da ponte aqui?', fen: '1K6/1P2k3/8/8/8/8/2r5/3R4 w - - 0 1', options: ['Rd4', 'Ka7', 'Rc1', 'Kc7'], answer: 0, explain: 'Rd4 prepara o bloqueio dos xeques. Também é comum começar com Re1+ para afastar mais o rei preto.' },
            { type: 'play', text: 'Agora execute: promova o peão contra o computador.', fen: '1K6/1P2k3/8/8/8/8/2r5/3R4 w - - 0 1', goal: 'promote', maxMoves: 18, aiLevel: 3 },
          ],
        },
        {
          title: 'Posição de Philidor', icon: '🧱', desc: 'A defesa de terceira fileira.',
          steps: [
            { type: 'info', title: 'Defender com a torre na 6ª', text: 'Com o rei na frente do peão, a torre defensora fica na **6ª fileira** (a 3ª a partir do seu lado) impedindo o rei adversário de avançar. Quando o peão chega à 6ª, a torre vai para a **1ª fileira** e dá xeques por trás.', fen: '4k3/7R/r7/3KP3/8/8/8/8 w - - 0 1', highlight: ['a6', 'b6', 'c6', 'd6', 'e6', 'f6', 'g6', 'h6'] },
            { type: 'move', text: 'Pretas jogam: faça a defesa de Philidor.', fen: '4k3/7R/8/3KP3/8/8/8/r7 b - - 0 1', solution: ['Ra6'] },
            { type: 'quiz', text: 'Se as brancas jogarem e6 (peão na 6ª), o que a torre preta faz?', options: ['Vai para a 1ª fileira e dá xeques por trás', 'Fica na 6ª', 'Troca pelo peão', 'Vai para o canto a8'], answer: 0 },
          ],
        },
        {
          title: 'Triangulação', icon: '🔺', desc: 'Perder um tempo de propósito.',
          steps: [
            { type: 'info', title: 'Passar a vez', text: 'No xadrez não se pode "passar". Mas o rei pode fazer um **triângulo** de três lances para voltar à mesma casa com o adversário a jogar — transferindo o **zugzwang**.' },
            { type: 'quiz', text: 'Zugzwang é…', options: ['Uma posição em que qualquer lance piora a situação de quem joga', 'Um tipo de xeque', 'Um sacrifício de peão', 'A regra dos 50 lances'], answer: 0 },
            { type: 'quiz', text: 'A triangulação serve para…', options: ['Ganhar um tempo e passar a vez ao adversário', 'Promover dois peões', 'Fazer roque', 'Forçar o afogamento'], answer: 0 },
          ],
        },
      ],
    },
    {
      id: 'estrategia',
      lessons: [
        {
          title: 'Ataque de minoria', icon: '🐜', desc: 'Menos peões atacando mais.',
          steps: [
            { type: 'info', title: 'Estrutura Carlsbad', text: 'Na estrutura do Gambito da Dama com troca (peões brancos a2-b2-d4, pretos a7-b7-c6-d5), as brancas avançam **b4–b5** para criar um peão fraco em c6 ou d5.', moves: '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bg5 Be7 6.e3 O-O 7.Bd3 Nbd7 8.Qc2 Re8 9.Nf3 c6 10.O-O Nf8', arrows: ['b2b4', 'b4b5'] },
            { type: 'move', text: 'Prepare o ataque de minoria.', moves: '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bg5 Be7 6.e3 O-O 7.Bd3 Nbd7 8.Qc2 Re8 9.Nf3 c6 10.O-O Nf8', solution: [['Rab1', 'a3']], explain: 'A torre apoia b4–b5 (ou a3 prepara b4 sem permitir ...Bxb4).' },
            { type: 'quiz', text: 'Qual o objetivo final do ataque de minoria?', options: ['Criar uma fraqueza (peão atrasado em c6) no flanco da dama', 'Dar mate no rei', 'Promover um peão em b8', 'Trocar as damas'], answer: 0 },
          ],
        },
        {
          title: 'Profilaxia', icon: '🔭', desc: 'Pense no plano do adversário.',
          steps: [
            { type: 'info', title: 'O que ele quer fazer?', text: 'Antes de executar seu plano, pergunte: **"qual é a ideia do adversário?"** e impeça-a, se for perigosa. Lances profiláticos típicos: h3 contra ...Bg4/...Ng4, a4 contra ...b5, Kh1 contra xeques na diagonal.' },
            { type: 'quiz', text: 'Brancas jogam h3 depois de 1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O. Qual a ideia de 9.h3?', moves: '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O', options: ['Impedir ...Bg4, que cravaria o cavalo de f3', 'Atacar o rei preto com g4', 'Preparar Rh2', 'Liberar a dama'], answer: 0 },
            { type: 'quiz', text: 'Profilaxia significa…', options: ['Prevenir os planos do adversário', 'Sacrificar material', 'Trocar todas as peças', 'Avançar os peões do roque'], answer: 0 },
          ],
        },
        {
          title: 'Bispos e casas fracas', icon: '♝', desc: 'Par de bispos, bispo bom e bispo ruim.',
          steps: [
            { type: 'info', title: 'Bispo bom e bispo ruim', text: 'Um bispo é **"ruim"** quando seus próprios peões estão em casas da mesma cor dele, limitando-o. O **par de bispos** é uma vantagem em posições abertas.', fen: '4k3/4b3/4p3/3pPp2/3P1P2/8/3B4/4K3 w - - 0 1' },
            { type: 'quiz', text: 'Nesta posição, qual bispo é "ruim"?', fen: '4k3/4b3/4p3/3pPp2/3P1P2/8/3B4/4K3 w - - 0 1', options: ['O bispo branco (d2)', 'O bispo preto (e7)', 'Os dois', 'Nenhum'], answer: 0, explain: 'Os peões brancos d4, e5 e f4 estão em casas escuras — a cor do bispo de d2.' },
            { type: 'quiz', text: 'Em que tipo de posição o par de bispos brilha?', options: ['Abertas, com diagonais livres', 'Totalmente fechadas', 'Só no final de peões', 'Só na abertura'], answer: 0 },
          ],
        },
      ],
    },
  ],
});
