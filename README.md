# ♞ Trilha do Xadrez

Guia de estudos de xadrez interativo, no estilo Duolingo: trilhas de lições com XP, vidas, sequência de dias e conquistas, do **Iniciante** ao **Mestre**.

- 4 níveis × 5–6 módulos (Fundamentos, Táticas, Aberturas, Finais, Estratégia e **Análise**) — 64 lições
- Exercícios no tabuleiro: lances corretos, sequências táticas, quiz e partidas contra o computador
- Treino rápido e revisão dos seus erros
- Tabuleiro de análise (motor próprio + IA em 4 níveis), editor de posição, FEN/PGN
- **Revisão de partidas** (aba *Revisão* do Tabuleiro), inspirada no Game Review do Chess.com: classifica cada lance (Brilhante, Ótimo, Melhor, Excelente, Bom, Teoria, Imprecisão, Erro, Oportunidade perdida, Erro grave), mostra uma **bolinha colorida no canto superior direito da peça** movida, gráfico de avaliação, precisão estimada, desempenho por fase e momentos-chave
- **Guia de Análise** (`#/guia`): classificações, Expected Points (faixas documentadas), CAPS2, ratings (Elo, Glicko, desempenho), Game Review e conhecimento técnico, com calculadoras e fontes
- Caderno pessoal: salve partidas e posições com títulos, etiquetas, notas e comentários por lance
- 10 temas de tabuleiro, 6 estilos de peças, modo claro/escuro e cores de destaque
- Sem dependências e sem build: HTML + CSS + JavaScript puro. Tudo é salvo no navegador (localStorage)

## Como rodar

Abra o `index.html` direto no navegador (funciona via `file://`), **ou** sirva a pasta:

```powershell
python -m http.server 5500
```

```powershell
npm run servir
```

e acesse http://localhost:5500.

## Estrutura

```
trilha-xadrez/
├── index.html              # casca do app (menu, barra superior, ordem dos scripts)
├── css/styles.css          # design system, temas claro/escuro, tabuleiro, trilha, responsivo
├── css/review.css          # revisão de partidas, bolinhas de classificação e Guia de Análise
├── js/
│   ├── chess.js            # motor de regras: lances legais, SAN/UCI, FEN, PGN, empates
│   ├── ai.js               # IA (negamax + alfa-beta + quiescência), 4 níveis
│   ├── review.js           # revisão de partidas: classificação de lances, Expected Points (estimativa), precisão, livro de aberturas, Elo/Glicko
│   ├── pieces.js           # conjuntos de peças (SVG) e temas de tabuleiro
│   ├── util.js             # helpers de DOM, ícones, modais, toasts, confete, sons
│   ├── board.js            # componente de tabuleiro: clique/arrasto, setas, promoção
│   ├── store.js            # persistência: perfil, XP, vidas, progresso, caderno, conquistas
│   ├── curriculum.js       # estrutura de níveis/módulos e formato das lições
│   ├── data/               # conteúdo: iniciante, intermediario, avancado, mestre, analise
│   ├── app.js              # roteador (#/...), barra superior, regras de desbloqueio
│   └── views/              # telas: learn, lesson, practice, analysis, notebook, profile, settings, guide
└── tools/validar-licoes.js # valida todas as lições com o motor (Node)
```

## Escrevendo lições

Cada arquivo em `js/data/` chama `Curriculum.addLevel({...})`. Uma lição é uma lista de `steps`:

| tipo   | para quê                                   | campos principais |
|--------|--------------------------------------------|-------------------|
| `info` | explicação com tabuleiro, setas e marcas   | `title`, `text`, `fen`/`moves`, `arrows`, `marks` |
| `quiz` | pergunta de múltipla escolha               | `question`, `options`, `answer`, `explain` |
| `move` | encontrar o lance (ou a sequência)         | `fen`, `solution: ['Nf7+', 'Kg8', 'Nh6+']`, `alternatives`, `goal: 'mate'` |
| `play` | jogar contra a IA até cumprir o objetivo   | `fen`, `goal: 'mate' \| 'promote'`, `maxMoves`, `aiLevel` |

O formato completo está documentado no topo de [`js/curriculum.js`](js/curriculum.js).

Depois de editar, valide (verifica legalidade, mates e se o motor concorda com as soluções):

```powershell
node tools/validar-licoes.js
```

Use `--rapido` para pular a checagem com o motor.

## Dados

Progresso, caderno e preferências ficam no `localStorage` deste navegador. Em **Temas → Seus dados** dá para baixar/restaurar um backup em JSON; o caderno também exporta todas as partidas em PGN.

## Oficial × estimativa

A Trilha **não tem relação com o Chess.com**. As faixas de perda de Expected Points (Best 0,00 · Excellent até 0,02 · Good até 0,05 · Inaccuracy até 0,10 · Mistake até 0,20 · Blunder até 1,00) são as documentadas por eles. Já o modelo de Expected Points com rating, o CAPS2, o Game Rating e os critérios exatos de Brilliant, Great e Miss **não são públicos**: a Trilha os estima com o próprio motor (bem mais fraco que o Stockfish) e uma curva aberta, e sempre rotula o resultado como estimativa.
