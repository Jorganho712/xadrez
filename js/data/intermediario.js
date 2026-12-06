/* Trilha do Xadrez — Nível INTERMEDIÁRIO */
Curriculum.addLevel({
  id: 'intermediario',
  name: 'Intermediário',
  emoji: '🚀',
  color: '#7ea7c4',
  xp: 15,
  desc: 'Cravadas, espetos e ataques descobertos; aberturas populares; oposição e finais de torre; colunas abertas e estruturas de peões.',
  modules: [
    {
      id: 'taticas',
      lessons: [
        {
          title: 'Cravada', icon: '📌', desc: 'Quando uma peça não pode (ou não deve) sair do lugar.',
          steps: [
            { type: 'info', title: 'O que é uma cravada', text: 'Na **cravada**, uma peça fica presa porque, se sair, expõe uma peça mais valiosa atrás dela.\n\n• **Absoluta**: a peça de trás é o rei — mover a peça cravada é ilegal.\n• **Relativa**: a peça de trás é outra peça valiosa.', fen: '4k3/8/2n5/1B6/8/8/8/4K3 w - - 0 1', arrows: ['b5e8:red'], highlight: ['c6'] },
            { type: 'move', text: 'Crave a dama preta contra o rei e ganhe-a.', fen: '6k1/pp4pp/8/3q4/8/1P6/P4PPP/5BK1 w - - 0 1', solution: ['Bc4', 'Qxc4', 'bxc4'], explain: 'A dama não pode sair da diagonal: as pretas entregam a dama pelo bispo.' },
            { type: 'move', text: 'Use a torre para cravar a dama no rei.', fen: '4k3/pp3ppp/8/4q3/8/8/PP3KPP/3R4 w - - 0 1', solution: ['Re1', 'Qxe1+', 'Kxe1'] },
            { type: 'quiz', text: 'Uma cravada contra o **rei** é chamada de…', options: ['Relativa', 'Absoluta', 'Descoberta', 'Dupla'], answer: 1 },
          ],
        },
        {
          title: 'Espeto', icon: '🍢', desc: 'A cravada ao contrário.',
          steps: [
            { type: 'info', title: 'Ataque em linha', text: 'No **espeto**, a peça mais valiosa está **na frente**. Ela é obrigada a sair e a peça de trás é capturada.', fen: '4q3/8/8/8/4k3/8/8/4R1K1 b - - 0 1', arrows: ['e1e8:red'] },
            { type: 'move', text: 'Espete o rei e ganhe a dama.', fen: '4q3/8/8/8/4k3/8/8/R5K1 w - - 0 1', solution: ['Re1+', 'Kd5', 'Rxe8'] },
            { type: 'move', text: 'Espeto com o bispo: ganhe a torre.', fen: '5r2/8/3k4/8/8/8/8/4B1K1 w - - 0 1', solution: ['Bb4+', 'Ke6', 'Bxf8'] },
            { type: 'quiz', text: 'Qual a diferença entre cravada e espeto?', options: ['Nenhuma', 'No espeto a peça mais valiosa está na frente', 'O espeto só existe com cavalos', 'A cravada só acontece no final'], answer: 1 },
          ],
        },
        {
          title: 'Descoberto e xeque duplo', icon: '💥', desc: 'Uma peça sai, outra ataca.',
          steps: [
            { type: 'info', title: 'Ataque descoberto', text: 'Quando uma peça se move e **libera a linha** de outra peça, temos um ataque descoberto. Se a peça liberada dá xeque, é um **xeque descoberto** — e a peça que se moveu pode atacar o que quiser!', fen: 'q3k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1', arrows: ['e4a8:gold', 'e1e8:red'] },
            { type: 'move', text: 'Xeque descoberto ganhando a dama.', fen: 'q3k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1', solution: ['Bxa8+'] },
            { type: 'info', title: 'Xeque duplo', text: 'No **xeque duplo**, duas peças dão xeque ao mesmo tempo. Não dá para bloquear nem capturar as duas: o rei **precisa se mover**.' },
            { type: 'move', text: 'Xeque duplo é mate! Encontre-o.', fen: 'r2qkb1r/pppp1ppp/8/8/4N3/8/PPPP1PPP/R3R1K1 w - - 0 1', goal: 'mate', solution: ['Nd6#'] },
          ],
        },
        {
          title: 'Bateria e sobrecarga', icon: '🔋', desc: 'Peças alinhadas e defensores sobrecarregados.',
          steps: [
            { type: 'info', title: 'Defensor sobrecarregado', text: 'Uma peça que tem **duas tarefas** de defesa está **sobrecarregada**. Ao forçá-la a cumprir uma, a outra fica descoberta.\n\nAqui a dama preta defende a torre de d8 **e** a última fileira.', fen: '3r2k1/2q2ppp/8/8/3Q4/8/5PPP/3R2K1 w - - 0 1', arrows: ['d4d8', 'd1d8:blue'] },
            { type: 'move', text: 'Mate em 2: explore a bateria na coluna d.', fen: '3r2k1/2q2ppp/8/8/3Q4/8/5PPP/3R2K1 w - - 0 1', goal: 'mate', solution: ['Qxd8+', 'Qxd8', 'Rxd8#'] },
            { type: 'quiz', text: 'Uma "bateria" é…', options: ['Duas peças alinhadas na mesma linha de ataque', 'Um tipo de abertura', 'Um peão passado', 'O roque grande'], answer: 0 },
          ],
        },
      ],
    },
    {
      id: 'aberturas',
      lessons: [
        {
          title: 'Ruy Lopez (Espanhola)', icon: '🇪🇸', desc: '1.e4 e5 2.Nf3 Nc6 3.Bb5',
          steps: [
            { type: 'info', title: 'Pressão sobre e5', text: 'Na **Espanhola**, o bispo em b5 ataca o cavalo que defende e5. A ideia é manter uma pressão duradoura no centro. É uma das aberturas mais estudadas da história.', moves: '1.e4 e5 2.Nf3 Nc6 3.Bb5', arrows: ['b5c6:red', 'f3e5:red'] },
            { type: 'move', text: 'Jogue a linha principal com as brancas (siga as setas).', solution: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O'], guided: true },
            { type: 'move', text: 'Agora de memória.', solution: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O'] },
            { type: 'quiz', text: 'Após 3...a6, por que as brancas costumam recuar 4.Ba4 em vez de trocar?', moves: '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6', options: ['Para manter a pressão sobre c6 e o par de bispos', 'Porque Bxc6 é ilegal', 'Para fazer o roque grande', 'Para ameaçar mate'], answer: 0 },
          ],
        },
        {
          title: 'Defesa Siciliana', icon: '🌋', desc: '1.e4 c5 — luta desequilibrada.',
          steps: [
            { type: 'info', title: 'Contra-ataque assimétrico', text: 'Com **1...c5** as pretas lutam pela casa d4 sem copiar as brancas. Depois de d4 e cxd4, as pretas ficam com maioria de peões no centro e a coluna c semiaberta.', moves: '1.e4 c5', arrows: ['c5d4:red'] },
            { type: 'move', text: 'Jogue a Siciliana Aberta com as **pretas**.', userColor: 'b', solution: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6'], guided: true },
            { type: 'move', text: 'De novo, sem setas.', userColor: 'b', solution: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6'] },
            { type: 'quiz', text: 'Qual coluna fica semiaberta para as pretas após ...cxd4?', options: ['Coluna a', 'Coluna c', 'Coluna e', 'Coluna h'], answer: 1 },
          ],
        },
        {
          title: 'Gambito da Dama', icon: '♕', desc: '1.d4 d5 2.c4',
          steps: [
            { type: 'info', title: 'Um "gambito" que não é bem um', text: 'Com **2.c4** as brancas oferecem um peão para desviar o peão de d5 do centro. Se as pretas capturarem, as brancas recuperam o peão com facilidade. A defesa clássica é **2...e6** (Gambito da Dama Recusado).', moves: '1.d4 d5 2.c4', arrows: ['c4d5:red'] },
            { type: 'move', text: 'Jogue o Gambito da Dama Recusado com as brancas.', solution: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5'], guided: true },
            { type: 'move', text: 'Agora sozinho.', solution: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5'] },
            { type: 'quiz', text: 'O que faz 4.Bg5 nesta posição?', moves: '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5', options: ['Crava o cavalo de f6 contra a dama', 'Ameaça mate', 'Prepara o roque grande das pretas', 'Ataca o rei'], answer: 0 },
          ],
        },
        {
          title: 'Francesa e Caro-Kann', icon: '🛡️', desc: 'Defesas sólidas contra 1.e4.',
          steps: [
            { type: 'info', title: 'Duas defesas firmes', text: '**Francesa** (1.e4 e6 2.d4 d5): estrutura sólida, mas o bispo de c8 fica preso.\n**Caro-Kann** (1.e4 c6 2.d4 d5): parecida, porém o bispo de c8 pode sair antes de ...e6.' },
            { type: 'move', text: 'Defesa Francesa com as pretas.', userColor: 'b', solution: ['e4', 'e6', 'd4', 'd5'] },
            { type: 'move', text: 'Caro-Kann com as pretas.', userColor: 'b', solution: ['e4', 'c6', 'd4', 'd5'] },
            { type: 'quiz', text: 'Qual peça costuma ser o "problema" das pretas na Francesa?', moves: '1.e4 e6 2.d4 d5', options: ['O cavalo de b8', 'O bispo de c8', 'A torre de h8', 'O rei'], answer: 1, explain: 'Com peões em e6 e d5, o bispo de casas claras fica bloqueado.' },
          ],
        },
      ],
    },
    {
      id: 'finais',
      lessons: [
        {
          title: 'Oposição', icon: '↕️', desc: 'O duelo dos reis.',
          steps: [
            { type: 'info', title: 'Reis frente a frente', text: 'Os reis estão em **oposição** quando ficam na mesma coluna (ou fileira) com **uma casa** entre eles. Quem **não** precisa jogar "tem a oposição" — o outro rei tem de ceder passagem.', fen: '8/8/4k3/8/4K3/8/8/8 b - - 0 1', highlight: ['e4', 'e6'] },
            { type: 'quiz', text: 'Pretas jogam. Quem tem a oposição?', fen: '8/8/4k3/8/4K3/8/8/8 b - - 0 1', options: ['Brancas', 'Pretas', 'Ninguém'], answer: 0, explain: 'As pretas são obrigadas a mover e ceder espaço.' },
            { type: 'quiz', text: 'Brancas jogam. Qual lance conquista a oposição?', fen: '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1', options: ['Ke4', 'Kd3', 'Kf2', 'Kd2'], answer: 0, explain: 'Com Ke4 os reis ficam frente a frente e as pretas têm de jogar.' },
            { type: 'play', text: 'Rei e peão contra rei: promova o peão!', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'promote', maxMoves: 12, aiLevel: 3, explain: 'Rei na 6ª fileira à frente do peão: vitória, independentemente de quem joga.' },
          ],
        },
        {
          title: 'Mate com Torre', icon: '♖', desc: 'Torre e rei contra rei.',
          steps: [
            { type: 'info', title: 'A caixa que encolhe', text: 'A torre forma uma **"caixa"** em volta do rei adversário. Aproxime seu rei, proteja a torre e diminua a caixa até a borda. O mate vem com os reis em oposição e a torre dando xeque na borda.', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1' },
            { type: 'move', text: 'Mate em 1.', fen: '3k4/8/3K4/8/8/8/8/7R w - - 0 1', goal: 'mate', solution: ['Rh8#'] },
            { type: 'play', text: 'Dê mate com a torre em até **30 lances**.', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', goal: 'mate', maxMoves: 30, aiLevel: 3 },
          ],
        },
        {
          title: 'Peão passado', icon: '🏃', desc: 'O peão que ninguém segura.',
          steps: [
            { type: 'info', title: '"Peões passados devem avançar"', text: 'Um **peão passado** não tem peões adversários à frente nem nas colunas vizinhas. Ele amarra peças inimigas e pode decidir o final.', fen: '4k3/p5p1/8/3P4/8/8/6P1/4K3 w - - 0 1', highlight: ['d5'] },
            { type: 'quiz', text: 'Qual peão branco é passado?', fen: '4k3/p5p1/8/3P4/8/8/6P1/4K3 w - - 0 1', options: ['d5', 'g2', 'Os dois', 'Nenhum'], answer: 0 },
            { type: 'play', text: 'Use o peão passado e o rei: promova!', fen: '8/8/8/3P4/1k6/8/8/3K4 w - - 0 1', goal: 'promote', maxMoves: 8, aiLevel: 3, explain: 'O rei preto está fora do quadrado do peão.' },
          ],
        },
      ],
    },
    {
      id: 'estrategia',
      lessons: [
        {
          title: 'Colunas abertas', icon: '🛣️', desc: 'Estradas para as torres.',
          steps: [
            { type: 'info', title: 'Torres gostam de colunas abertas', text: 'Uma **coluna aberta** não tem peões. Uma torre ali pode invadir a 7ª fileira e atacar peões e o rei.', fen: 'r4rk1/pp3ppp/2p1pn2/8/4P3/2P2N2/PP3PPP/R4RK1 w - - 0 1', highlight: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'] },
            { type: 'move', text: 'Coloque uma torre na coluna aberta.', fen: 'r4rk1/pp3ppp/2p1pn2/8/4P3/2P2N2/PP3PPP/R4RK1 w - - 0 1', solution: [['Rad1', 'Rfd1']] },
            { type: 'quiz', text: 'Por que a 7ª fileira é tão importante para as torres?', options: ['Ali ficam os peões e o rei adversários', 'É onde as torres começam', 'Não é importante', 'Porque permite o roque'], answer: 0 },
          ],
        },
        {
          title: 'Estrutura de peões', icon: '🧱', desc: 'Isolados, dobrados e passados.',
          steps: [
            { type: 'info', title: 'O esqueleto da posição', text: 'Os peões definem os planos. Algumas fraquezas típicas:\n• **Isolado**: sem peões amigos nas colunas vizinhas.\n• **Dobrado**: dois peões na mesma coluna.\n• **Atrasado**: ficou para trás e não pode avançar com segurança.' },
            { type: 'quiz', text: 'Qual peão branco está isolado?', fen: '4k3/pp3ppp/8/8/3P4/8/PP3PPP/4K3 w - - 0 1', options: ['a2', 'd4', 'f2', 'h2'], answer: 1 },
            { type: 'quiz', text: 'Onde estão os peões dobrados das brancas?', fen: '4k3/pp3ppp/8/8/8/2P5/PPP2PPP/4K3 w - - 0 1', options: ['Coluna c', 'Colunas a e b', 'Colunas f e g', 'Não há'], answer: 0 },
            { type: 'quiz', text: 'Uma vantagem do peão isolado é…', options: ['Ele nunca pode ser atacado', 'Abre colunas e casas para as peças (atividade)', 'Ele vale 2 pontos', 'Ele protege o rei'], answer: 1 },
          ],
        },
        {
          title: 'Postos avançados', icon: '🏰', desc: 'Casas onde peões inimigos não alcançam.',
          steps: [
            { type: 'info', title: 'A casa perfeita para o cavalo', text: 'Um **posto avançado** é uma casa no campo adversário que **não pode ser atacada por peões**. Um cavalo ali fica muito forte. Aqui, sem peão em c7, a casa **d5** é um posto ideal.', fen: 'r4rk1/pp2bppp/3p4/4p3/4P3/2N5/PPP2PPP/R4RK1 w - - 0 1', highlight: ['d5'] },
            { type: 'move', text: 'Leve o cavalo ao posto avançado.', fen: 'r4rk1/pp2bppp/3p4/4p3/4P3/2N5/PPP2PPP/R4RK1 w - - 0 1', solution: ['Nd5'] },
            { type: 'quiz', text: 'Por que d5 é um posto avançado neste caso?', fen: 'r4rk1/pp2bppp/3p4/4p3/4P3/2N5/PPP2PPP/R4RK1 w - - 0 1', options: ['Nenhum peão preto pode atacar d5', 'Fica perto do rei branco', 'É uma casa escura', 'Porque o bispo preto está em e7'], answer: 0 },
          ],
        },
      ],
    },
  ],
});
