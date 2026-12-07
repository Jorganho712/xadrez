# ♞ Trilha do Xadrez

Guia de estudos de xadrez interativo, no estilo Duolingo: trilhas de lições com XP, vidas, sequência de dias e conquistas, do **Iniciante** ao **Mestre**.

- 4 níveis × 5–6 módulos (Fundamentos, Táticas, Aberturas, Finais, Estratégia e **Análise**) — 64 lições
- Exercícios no tabuleiro: lances corretos, sequências táticas, quiz e partidas contra o computador
- Treino rápido e revisão dos seus erros
- **Modo Crazy** (`#/crazy`, em *Treinar*): você escolhe, peça por peça, como cada uma pode andar além do normal (bispo que anda reto, cavalo-dama, peão louco…), para as brancas, as pretas ou as duas, até no meio da partida
- **Bot teleguiado** (`#/crazy/bot`): você escolhe os próximos lances do bot, na hora (clicando nas peças dele) ou numa fila planejada no tabuleiro ou digitada
- Tabuleiro de análise (motor próprio + IA em 4 níveis), editor de posição, FEN/PGN
- **Revisão de partidas** (aba *Revisão* do Tabuleiro), inspirada no Game Review do Chess.com: classifica cada lance (Brilhante, Ótimo, Melhor, Excelente, Bom, Teoria, Imprecisão, Erro, Oportunidade perdida, Erro grave), mostra uma **bolinha colorida no canto superior direito da peça** movida, gráfico de avaliação, precisão estimada, desempenho por fase e momentos-chave
- **Guia de Análise** (`#/guia`): classificações, Expected Points (faixas documentadas), CAPS2, ratings (Elo, Glicko, desempenho), Game Review e conhecimento técnico, com calculadoras e fontes
- Caderno pessoal: salve partidas e posições com títulos, etiquetas, notas e comentários por lance
- 10 temas de tabuleiro, 6 estilos de peças, modo claro/escuro e cores de destaque
- **Contas só com nome e senha**: cada conta guarda o seu próprio progresso (XP, lições, caderno e temas). Dá para continuar como convidado e levar o progresso para a conta depois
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
├── css/accounts.css        # botão da conta na barra, formulários de entrar/criar conta e cartão do Perfil
├── css/crazy.css           # Modo Crazy: tabela de poderes, fila do bot, painéis
├── js/
│   ├── chess.js            # motor de regras: lances legais, SAN/UCI, FEN, PGN, empates e regras Crazy (setRules)
│   ├── ai.js               # IA (negamax + alfa-beta + quiescência), 4 níveis; entende as regras Crazy
│   ├── review.js           # revisão de partidas: classificação de lances, Expected Points (estimativa), precisão, livro de aberturas, Elo/Glicko
│   ├── pieces.js           # conjuntos de peças (SVG) e temas de tabuleiro
│   ├── util.js             # helpers de DOM, ícones, modais, toasts, confete, sons
│   ├── board.js            # componente de tabuleiro: clique/arrasto, setas, promoção
│   ├── store.js            # persistência: perfil, XP, vidas, progresso, caderno, conquistas (uma "gaveta" por conta)
│   ├── accounts.js         # contas: validação, verificador PBKDF2 da senha, sessão, arquivo criptografado da conta
│   ├── accounts-ui.js      # telas das contas: entrar, criar, minha conta, importar arquivo
│   ├── curriculum.js       # estrutura de níveis/módulos e formato das lições
│   ├── data/               # conteúdo: iniciante, intermediario, avancado, mestre, analise
│   ├── app.js              # roteador (#/...), barra superior, regras de desbloqueio
│   └── views/              # telas: learn, lesson, practice, crazy, analysis, notebook, profile, settings, guide
└── tools/
    ├── validar-licoes.js   # valida todas as lições com o motor (Node)
    ├── testar-contas.js    # testa o sistema de contas fora do navegador (Node)
    └── testar-crazy.js     # testa as regras Crazy no motor e na IA (Node)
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

Progresso, caderno e preferências ficam no `localStorage` deste navegador. Em **Temas → Seus dados** dá para baixar/restaurar um backup em JSON; o caderno também exporta todas as partidas em PGN. O backup vale para o perfil que está aberto (a conta ou o convidado).

## Contas

O botão na barra superior abre **Entrar / Criar conta**. Basta um **nome** (3 a 20 caracteres: letras, números, espaço, `.`, `-` ou `_`; maiúsculas e minúsculas contam como o mesmo nome) e uma **senha** (4 a 128 caracteres). Não pede e-mail.

- **Cada conta tem a sua própria "gaveta"** no `localStorage` (`trilha-xadrez:conta:<id>`): XP, vidas, lições, caderno, conquistas e temas. O modo **convidado** continua existindo na gaveta antiga (`trilha-xadrez:v1`) e não é alterado ao entrar numa conta.
- Ao **criar a conta**, a caixa "Levar o progresso atual deste navegador para a conta" (marcada por padrão, só aparece se houver progresso) leva o que já foi feito como convidado.
- O progresso é salvo sozinho a cada lição, como antes; a sessão fica lembrada neste navegador até você tocar em **Sair**.
- A senha **nunca é guardada**: só um verificador PBKDF2-SHA256 (210 000 iterações, sal aleatório de 16 bytes). Entrar com nome inexistente ou senha errada mostra a mesma mensagem.
- **Minha conta** permite **baixar o arquivo da conta**, **trocar a senha**, **sair** e **excluir a conta** (baixar, trocar a senha e excluir pedem a senha). O arquivo é criptografado com AES-GCM-256 (chave derivada da senha) e serve de backup ou para levar o progresso a outro aparelho: no outro aparelho, **Entrar → Tenho um arquivo de conta**.

**Limites (de propósito, sem servidor):**

- O site é estático (GitHub Pages), então **as contas ficam só no navegador onde foram criadas**. Para usar em outro aparelho, use o arquivo da conta. Limpar os dados do navegador apaga as contas; guarde o arquivo.
- **Não há recuperação de senha.** Quem esquecer a senha perde o acesso àquela conta (o convidado continua intacto).
- A senha **separa os perfis, mas não é uma trava de segurança**: quem tem acesso ao navegador do aparelho consegue ler o `localStorage`. Só o arquivo da conta exportado é de fato criptografado.
- Criar conta exige WebCrypto, que só existe em `https://` ou `localhost`; fora disso o site avisa e segue no modo convidado.
- Sincronizar entre aparelhos automaticamente exigiria um servidor (por exemplo Supabase ou Firebase). Não está incluído.

Para conferir a lógica das contas (validação, troca de senha, arquivo criptografado, exclusão):

```powershell
npm run testar:contas
```

## Modo Crazy e Bot teleguiado

Em **Treinar** há dois cartões: **Modo Crazy** (`#/crazy`) e **Bot teleguiado** (`#/crazy/bot`). São a mesma tela, com abas.

**Modo Crazy.** Na aba *Regras Crazy*, cada linha da tabela é uma peça e cada coluna é um *jeito de andar* (peão, cavalo, bispo, torre, dama, rei). Marque as colunas para dar poderes: por exemplo, na linha do **Bispo** marque a **Torre** e ele passa a andar também reto. Vale para todas as peças e todos os tipos de movimento, e dá até para desmarcar o jeito original.

- Os jeitos marcados **somam**: a peça pode fazer qualquer um deles.
- Vale para as brancas, as pretas ou as duas (caixa *Mesmas regras para os dois lados*) e muda na hora, mesmo no meio da partida.
- O tabuleiro pequeno mostra as casas que a peça escolhida alcança. Há atalhos prontos: Bispo reto, Cavalo-dama, Peão louco, Torre saltadora, Rei poderoso, Todos como dama e Caos (sorteia poderes).
- O resto do xadrez continua valendo: xeque, xeque-mate, afogamento, roque (o rei precisa ter o jeito de rei), en passant e promoção (só peões de verdade promovem).
- O computador joga com as mesmas regras e avalia cada peça pelo poder que ela tem. Com poderes muito exóticos ele fica mais fraco e mais lento.

**Bot teleguiado.** Na aba *Bot* você manda no bot:

- **Eu escolho**: na vez do bot você mexe numa peça dele no tabuleiro (ou toca em *Deixar o computador escolher*).
- **Fila de próximos lances**: planeje no tabuleiro (*Planejar no tabuleiro*: as suas peças ficam paradas enquanto você mexe nas do bot) ou digite os lances (`e5 Nc6 Bb4`, em SAN ou UCI). Na vez do bot ele joga o primeiro lance da fila; se um lance não valer mais, é pulado com um aviso. Quando a fila acaba, o bot volta à opção escolhida. A fila continua valendo numa nova partida.

**Limites:** uma partida com regras Crazy não vira PGN válido, por isso só dá para copiar a posição (FEN) e a lista de lances. As regras, a partida e a fila ficam salvas na conta, como o resto do progresso.

Para conferir o motor Crazy (lances idênticos ao xadrez normal com as regras padrão, jogos aleatórios com regras aleatórias e a IA):

```powershell
npm run testar:crazy
```

`npm run testar` roda os dois testes (contas e Crazy).

## Oficial × estimativa

A Trilha **não tem relação com o Chess.com**. As faixas de perda de Expected Points (Best 0,00 · Excellent até 0,02 · Good até 0,05 · Inaccuracy até 0,10 · Mistake até 0,20 · Blunder até 1,00) são as documentadas por eles. Já o modelo de Expected Points com rating, o CAPS2, o Game Rating e os critérios exatos de Brilliant, Great e Miss **não são públicos**: a Trilha os estima com o próprio motor (bem mais fraco que o Stockfish) e uma curva aberta, e sempre rotula o resultado como estimativa.
