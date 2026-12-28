# Guia visual do Pixel Pot

**Estado:** aprovado pelo dono em 23/12/2026 como ponto de partida (E-05). No protótipo visual (E-06, concluído em 24/12/2026), o dono escolheu a paleta **AAP-64** e a fonte **Jersey 10** e tomou as decisões da [seção 8](#8-decisões-do-protótipo-visual-e-06), que valem sobre o resto deste guia onde os dois divergirem. Nada aqui é definitivo: ajustes visuais e decisões de design podem mudar a qualquer momento, com o aval do dono (VIS-06). As cores e a fonte finais estão no `tema.css` desde a E-13 (VIS-04).

Este guia fixa um só padrão para toda a arte e todas as telas: referências, paleta e fonte, a grade dos sprites, o layout da mesa, as regras de estilo e as decisões do protótipo. As regras citadas pelos IDs estão na [especificação](especificacao-projeto.md), seção 11.

## 1. Referências

Servem para estudar soluções, não para copiar: nenhum sprite, carta, tela ou logotipo desses jogos entra no Pixel Pot.

| Referência | O que tirar dela |
|---|---|
| [Balatro](https://www.playbalatro.com/) ([Steam](https://store.steampowered.com/app/2379780/Balatro/)) | O caso mais próximo: um jogo de pôquer em pixel art com modificadores comprados (os curingas). Cores com significado fixo (fichas em azul, multiplicador em vermelho), números grandes que "saltam" quando mudam e cartas legíveis em tela pequena. O filtro de CRT fica de fora: pesa no Android intermediário (VIS-02). |
| [Luck be a Landlord](https://store.steampowered.com/app/1404850/Luck_be_a_Landlord/) | Um jogo inteiro em volta de dinheiro: o saldo sempre à vista, a escolha de itens com nome, preço e descrição curta, em fonte pixelada pequena. Modelo para o cartão de aprimoramento (APR). |
| [Loop Hero](https://store.steampowered.com/app/1282730/Loop_Hero/) | Muita informação numa interface pixelada com paleta curta e molduras escuras; cartas com silhueta forte, reconhecíveis antes de ler o texto. |
| [Stardew Valley](https://www.stardewvalley.net/) | Molduras de interface com borda de pixel e cantos chanfrados, menus legíveis no celular, luz sempre do mesmo lado. |
| [Celeste](https://www.celestegame.com/) e os [tutoriais de Pedro Medeiros (Saint11)](https://saint11.art/blog/pixel-art-tutorials/) | O artista de Celeste explica, em fichas curtas, contorno, sombreamento, animação com poucos quadros e efeitos. Base das regras da seção 6. |
| [Shovel Knight](https://www.yachtclubgames.com/games/shovel-knight-treasure-trove/) | Disciplina de paleta no espírito do NES: poucas cores por sprite, contraste alto e silhuetas que se leem de longe. |
| [Pixelblog, de Raymond Schlitter (Slynyrd)](https://www.slynyrd.com/pixelblog-catalogue) | Tutoriais de montagem de paleta com variação de matiz, ícones, interface e sprites pequenos. |
| [AdamCYounis](https://www.youtube.com/@AdamCYounis) e os [tutoriais do Lospec](https://lospec.com/pixel-art-tutorials) | Linhas limpas, uso de uma paleta fechada (ele é o autor da Apollo, abaixo) e um catálogo de tutoriais por tema. |

## 2. Paleta

**Escolhida: a [AAP-64](https://lospec.com/palette-list/aap-64)** (Adigun A. Polack, 64 cores), pelo dono, em 24/12/2026. Nenhuma das três candidatas abaixo agradou: o dono pediu outras opções, mais vivas e já usadas em jogos, e escolheu a AAP-64 entre elas. As rampas por material (feltro, mogno, ouro, couro, cinza, marfim) e as 10 cores de ficha estão no `tema.css` do app. Há duas cores fora da AAP-64, aceitas pelo dono (seção 8): o brilho do tapete de fundo, `#4a3a5e`, porque a paleta não tem um roxo tão perto do fundo, e o risco do nome eliminado, `#a8a294`, porque ela não tem um cinza neutro (os cinzas dela puxam para o azul).

### Candidatas da E-05 (recusadas)

Três paletas do Lospec com um verde fundo, bom para o feltro da mesa, e um dourado, bom para as fichas e o pote. A paleta inteira vale também para a interface (VIS-02): nenhuma cor fora dela, nem nos componentes. Os tokens são os do `tema.css` (VIS-04).

| Token | Uso | [Endesga 32](https://lospec.com/palette-list/endesga-32) (ENDESGA, 32 cores) | [Resurrect 64](https://lospec.com/palette-list/resurrect-64) (Kerrie Lake, 64 cores) | [Apollo](https://lospec.com/palette-list/apollo) (AdamCYounis, 46 cores) |
|---|---|---|---|---|
| `mesa` | Fundo, o feltro | `#193c3e` | `#165a4c` | `#19332d` |
| `superficie` | Cartões e painéis | `#265c42` | `#313638` | `#25562e` |
| `texto` | Texto e bordas | `#ead4aa` | `#ffffff` | `#ebede9` |
| `destaque` | Fichas, pote, botão principal | `#feae34` | `#f9c22b` | `#e8c170` |
| `perigo` | Eliminação, votação, erro | `#e43b44` | `#e83b3b` | `#cf573c` |
| escuro (novo) | Texto sobre `destaque` e `perigo` | `#181425` | `#2e222f` | `#090a14` |

Contraste (WCAG), calculado com essas cores:

| Par | Endesga 32 | Resurrect 64 | Apollo |
|---|---|---|---|
| `texto` sobre `mesa` | 8,2 | 8,1 | 11,5 |
| `texto` sobre `superficie` | 5,4 | 12,2 | 7,3 |
| `destaque` sobre `mesa` | 6,4 | 4,9 | 7,9 |
| escuro sobre `destaque` | 9,7 | 9,2 | 11,5 |
| escuro sobre `perigo` | 4,3 | 3,7 | 4,8 |
| `perigo` sobre `mesa` | 2,8 | 2,0 | 3,3 |

- **Endesga 32:** a mais versátil para sprites (rampas de pele, metal, madeira e fogo prontas) e o dourado mais quente. O verde da mesa puxa para o azul-petróleo.
- **Resurrect 64:** a de mais tons, com rampas longas de verde; dá mais liberdade nos efeitos, e cobra mais disciplina para não usar cores demais num sprite. O `destaque` sobre a `mesa` fica no limite de 4,5.
- **Apollo:** o melhor contraste das três e um verde de feltro mais "de cassino"; o dourado é mais apagado, o que pede um brilho de animação para as fichas.
- Ficou de fora a [Sweetie 16](https://lospec.com/palette-list/sweetie-16) (GrafxKid): ótima e curta, mas sem um verde escuro para o feltro.

Em todas, o `perigo` não serve como cor de texto sobre a `mesa` (contraste abaixo de 4,5): ele é sempre fundo, com texto escuro, como num botão ou num selo. A cor nunca é o único sinal: a eliminação e o erro levam também ícone e texto.

## 3. Fonte

**Escolhida: a [Jersey 10](https://fontsource.org/fonts/jersey-10)**, pelo dono, em 24/12/2026, servida pelo Fontsource (`@fontsource/jersey-10`, subconjunto `latin`, peso 400). As três candidatas abaixo foram recusadas, e a VIS-02 foi revista. A Jersey 10 tem os acentos do português e uma grade de 9,333 px por pixel da fonte; os tamanhos nítidos são os múltiplos dessa grade, que são os tokens do tema:

| Token | Tamanho | Pixels por pixel da fonte | Uso |
|---|---|---|---|
| `legenda` | 18,667 px | 2 | Legendas do lobby; valores dos outros no degrau mínimo da mesa |
| `nome` | 18,667 px no celular | 2 por pixel da arte | Nomes na mesa e as placas do seu lugar (seção 8) |
| `corpo` | 28 px | 3 | Texto, botões e valores dos outros |
| `titulo` | 37,333 px | 4 | Títulos, o valor do pote |
| `numero` | 56 px | 6 | Os seus valores e o título do lobby no tablet |

Sem negrito: a fonte só tem o peso 400, e o navegador não inventa outro (`font-synthesis: none`).

### Candidatas da E-05 (recusadas)

As três fontes da VIS-02, conferidas nos arquivos do Fontsource (versão 5.3.1, licença OFL 1.1), subconjunto `latin`:

| Fonte | Acentos do português (ã õ á é í ó ú â ê ô à ç e maiúsculas) | Pixels da arte por em | Tamanhos nítidos | Largura de uma frase de 44 caracteres a 16 px | Caracteres por linha em 360 px a 16 px | Arquivo `latin` 400 (woff2) |
|---|---|---|---|---|---|---|
| [Pixelify Sans](https://fontsource.org/fonts/pixelify-sans) | todos | cerca de 10 (o ponto mede 101 de 1000) | cerca de 10, 20 e 30 px | 357 px | 43 | 7,5 KB |
| [Press Start 2P](https://fontsource.org/fonts/press-start-2p) | todos | 8, numa grade exata | 8, 16, 24 e 32 px | 688 px | 22 | 12,2 KB |
| [VT323](https://fontsource.org/fonts/vt323) | todos | 12,5 na largura, com linhas de varredura na altura | 25 e 50 px | 275 px | 56 | 17,5 KB |

Como foi medido: o mapa de caracteres de cada arquivo (acentos), o tamanho do ponto final, que é um pixel da arte (grade), e a soma das larguras de avanço da frase "Aumentar para 1.250 · Ninguém apostou ainda" (largura).

- **Pixelify Sans:** a mais equilibrada para o corpo do texto e os números; tem quatro pesos (400 a 700), o que dá hierarquia sem uma segunda fonte. Não segue uma grade exata (o traço tem 101 unidades, não 100), então a nitidez em 20 px precisa ser vista no celular.
- **Press Start 2P:** a mais "8 bits" e a única numa grade exata, mas ocupa 2,5 vezes a largura da VT323: a 16 px, cabem 22 caracteres numa linha de celular. Boa para títulos curtos, ruim para descrições de aprimoramentos.
- **VT323:** a mais estreita, com cara de terminal. Só fica nítida em 25 ou 50 px, por causa das linhas de varredura.

A VIS-02 pede uma só fonte. A sugestão é testar primeiro a Pixelify Sans, em 20 px no corpo e 30 px nos títulos, contra a Press Start 2P em 16 e 24 px, com as telas reais: o lobby, a mesa com 10 jogadores e a descrição de um aprimoramento.

## 4. Grade e escala

- **Sprites e ícones:** grade de 16×16 px (VIS-04). Fichas, ícones de ação e de aprimoramento cabem num bloco; os assentos e retratos podem usar 2×2 blocos (32×32), nunca tamanhos quebrados. Os ícones de aprimoramento e os dos botões que só têm um ícone enchem o bloco: 14×14, mais o contorno (E-41). Os que ficam ao lado de um texto ou de um número ocupam 10×10, centrados no bloco, todos com o mesmo peso; os de saldo e aposta dos outros jogadores, 8×8. O medalhão tem 20×20 (o seu e o do lobby) ou 16×16 (os outros, na mesa).
- **Escala:** só por números inteiros, com `image-rendering: pixelated` (VIS-02). Numa mesma tela, toda a arte usa o mesmo tamanho de pixel (`--u`): nada de misturar pixels de tamanhos diferentes (mixels). Em telas maiores, o pixel cresce (o alvo é 2 px no celular, 3 no tablet e 4 no notebook), e o tamanho real é sempre um número inteiro de pixels do aparelho: numa tela de densidade 2,625, o pixel da arte tem 5 pixels do aparelho (1,905 px CSS), não 5,25. A conta e o encaixe na grade do aparelho estão na E-47 do roteiro e no [ADR-0001](adr/0001-sprites-em-png-com-cores-chave.md).
- **Maior é desenhado maior:** nenhum sprite é ampliado sozinho para parecer maior (`transform: scale`, `zoom`, largura em porcentagem). Um medalhão de 20×20 é outro desenho, não o de 16×16 ampliado.
- **Formato:** cada sprite é um PNG na paleta, desenhado num editor (Aseprite recomendado; Piskel e LibreSprite servem), com transparência só de 0 ou de 100%. O que muda de cor por jogador é desenhado uma vez com cores-chave, trocadas no build pela rampa de cada cor de ficha. O contrato completo está na E-47.
- **Interface:** textos, botões e listas são responsivos, do celular de 360 px ao notebook, passando pelo tablet, e não seguem a escala dos sprites (VIS-02, T-07); a fonte usa os tamanhos nítidos da seção 3.
- **Duas camadas (escolha do dono, 24/12/2026):** a arte tem o pixel `--u`; o texto tem o pixel da própria fonte, com os tamanhos do tema, e os dois podem diferir, como a escala da interface e o zoom do mundo no Stardew Valley. Letras que fazem parte da arte (a inicial do medalhão, números pintados numa ficha) são sprites, na camada da arte.
- **Telas largas:** no tablet e no notebook, as telas usam a largura disponível em vez de uma coluna estreita de celular.
- **Pontos de quebra do protótipo:**
  - pixel da arte (`--u`) de 2 px; de 3 px a partir de 768 px de largura e 760 de altura; de 4 px a partir de 1024 de largura e 1000 de altura. A altura conta porque a mesa cabe inteira: um notebook baixo fica no pixel de 2;
  - celular em pé (`orientation: portrait` e até 767 px de largura): o pote vai para a bandeja no trilho da mesa (seção 8);
  - celular deitado (`orientation: landscape` e até 599 px de altura): o seu cartão e as ações vão para uma coluna à direita da mesa, de 17rem;
  - ações em 2 colunas no celular e deitado, em 4 a partir de 768 px de largura;
  - a partir de 1024 px de largura, os nomes têm no mínimo 28 px, e o assento dos outros, no mínimo 160 px.
- **Bordas:** a borda de pixel das peças da interface tem a espessura de 1 pixel da arte na escala da tela.

## 5. Layout da mesa

A proposta da E-05 (mesa circular até 6 jogadores, oval ou lista acima disso) deu lugar à versão Feltro do protótipo, escolhida pelo dono em 24/12/2026 (VIS-02):

- **Mesa:** um feltro de borda de mogno com filete de ouro, visto de cima, do tamanho da tela. A tela do jogo nunca rola, do celular de 360×640, em pé ou deitado, ao notebook; só a lista de aprimoramentos rola, dentro do próprio painel (VIS-02).
- **Você:** embaixo, num cartão de couro próprio (seção 8). Deitado, o cartão vai para a coluna da direita, com as ações.
- **Os outros:** na ordem sorteada, no sentido dos turnos a partir de você. Ficam ao redor, sentados na borda da mesa, em volta do pote (seção 8), escolha do dono entre três propostas (fileiras no alto da mesa, ao redor e placar).
- **Pote:** o valor em ouro, com a moeda ao lado, e uma pilha de fichas da cor de cada jogador que apostou. No celular em pé, numa bandeja no trilho de cima da mesa.
- **Vez de quem joga:** a seta de ouro acima do assento, o aro de ouro no medalhão e o nome em ouro, nunca só pela cor.
- **Ações:** num rodapé, embaixo da mesa (no celular deitado, na coluna da direita), ao alcance do polegar.

O protótipo testa a mesa com 3, 6, 8 e 10 jogadores, com apelidos curtos e de 12 caracteres, no celular, no tablet e no notebook.

## 6. Regras de estilo

Valem para toda a arte: sprites, ícones, efeitos e telas.

- **Contorno:** de 1 pixel, no `contorno` (`#141013`, um quase preto quente, nunca o preto puro), em volta de tudo o que tem forma, como no protótipo aprovado. Nos ícones, ele é quase preto só embaixo; em cima e dos lados, usa o tom mais escuro do próprio material (E-41). Linhas internas só onde a leitura pede. Sem antisserrilhado manual em sprites de 16×16.
- **Luz:** uma fonte só, de cima e da esquerda, em todo o jogo. A sombra fica embaixo e à direita, inclusive no chanfro de botões e painéis.
- **Sombreamento:** cada material usa uma rampa de 3 tons da paleta (sombra, base e luz), mais um brilho opcional. As sombras puxam para o frio e as luzes para o quente (variação de matiz). Nada de sombra "almofada", que escurece todas as bordas por igual. Um ícone que enche o bloco é a exceção (E-41): o material principal tem de 5 a 8 tons, em faixas que descem da luz para a sombra, com um brilho branco de 2 ou 3 pixels.
- **Dithering:** só em áreas grandes, como a textura do feltro e o fundo de um efeito, com o xadrez de 50% entre duas cores vizinhas da rampa. Nunca em sprites de 16×16, em ícones, em texto ou em componentes da interface.
- **Um objeto só:** um ícone é um objeto grande e de silhueta clara, com um detalhe só, e não uma cena com várias peças. O de um aprimoramento mostra o que o efeito faz (dono, 27/12/2026).
- **Densidade:** cada objeto é desenhado na grade dele (seção 4) e não é girado em ângulos livres nem redimensionado fora dos inteiros. Um giro é feito com quadros desenhados; os deslocamentos com o Motion andam só por `transform` e `opacity` (VIS-02).
- **Paleta nos ícones:** as cores têm o mesmo significado em todo o app: dourado para dinheiro (saldo, aposta, pote), `perigo` para perdas (eliminação, votação), verde para a mesa e o que é neutro. Exceção, pedida pelo dono em 24/12/2026: a placa "sua vez" é vermelha, com a seta de ouro e o texto marfim; a seta e as palavras dizem que é a vez, não uma perda.
- **Sombra projetada:** o tom escuro da superfície embaixo (`--sombra`), 1 pixel da arte para baixo e para a direita (2 nos painéis). Exceção: as placas que ficam metade no feltro e metade no couro do seu cartão projetam o contorno a 55%, que escurece o que está embaixo em vez de pintar o verde do feltro sobre o couro.
- **Paleta nos sprites:** as rampas da paleta escolhida, sem cores novas; um sprite usa no máximo 16 cores, e uma moldura ou um ladrilho, 8, sem contar o contorno (dono, 27/12/2026; antes eram 8 para todos).
- **Paleta nos efeitos:** as cores mais claras e saturadas da paleta, de 4 a 8 quadros (VIS-03); partículas de 1 ou 2 pixels da arte.
- **Paleta nas telas:** só os tokens do `tema.css` (VIS-04). Uma cor nova é antes acrescentada ao tema, e só pode vir da paleta. As únicas exceções são o brilho do tapete e o risco do eliminado (seção 2).
- **Cores fixas:** o modo escuro e a economia de energia do aparelho não mudam as cores do jogo (decisão do dono, 24/12/2026). O jogo já é escuro e diz isso ao navegador: `<meta name="color-scheme" content="only dark">` e `color-scheme: only dark` no `:root`, mais `<meta name="darkreader-lock">` para a extensão Dark Reader. O Chrome e a WebView do Android respeitam; o Samsung Internet com "Modo escuro forçado" ainda pode escurecer a página, e não há saída garantida do lado do site.

## 7. O que a E-06 decide

- A paleta: decidida, a AAP-64 (seção 2).
- A fonte: decidida, a Jersey 10 (seção 3).
- O layout de cada tela no celular, no tablet e no notebook: decididos os pontos de quebra, a escala dos sprites, o lugar da barra de ações e a disposição dos outros jogadores, ao redor, na borda da mesa (seções 4, 5 e 8).
- Os ajustes deste guia que o protótipo mostrar, registrados na seção 8 e na VIS-05.
- O teste do dono: a página testada no celular com os amigos em 24/12/2026.

## 8. Decisões do protótipo visual (E-06)

Todas do dono, em 24/12/2026, testadas no protótipo (`/prototipo`, branch `prototype/visual`). Valem até ele pedir mudança.

### Mesa

- **Sem rolagem:** a tela do jogo cabe inteira, em pé e deitado, a partir de 360×640. Quando não cabe, a mesa aperta em degraus, um de cada vez: os espaços descem um degrau; os valores dos outros ficam do tamanho dos nomes e o seu cartão vai para uma linha só; os valores descem a 18,7 px; e, como último recurso, só a lista dos outros rola, com um assento cortado pela metade para mostrar que continua; quando a vez muda, ela rola até quem a tem, com a seta e o tempo (E-52). O lobby e a configuração do líder podem rolar.
- **Espaços**, na grade de 4 px do celular, que cresce com o pixel da arte: 4 px entre um ícone e o seu texto, 8 px entre as linhas de um item, 12 px entre itens irmãos (assentos, botões), 16 px entre blocos e por dentro da borda do feltro.
- **Os outros ao redor, sempre na borda:** os outros sentados à mesma distância da borda da mesa, num U em volta do pote, aberto embaixo, onde você senta, com o mesmo espaço entre um e outro. Quando a borda não cabe (10 jogadores num celular de 360 px), entra uma reserva: uma fileira no alto e os lados embaixo dela.
- **Assentos de uma fileira alinhados por cima:** os nomes ficam na mesma linha, também na reserva.
- **Pote:** a versão com a moeda, o valor em ouro direto no feltro, sem placa, e uma pilha por jogador que apostou, da cor dele, com a altura pela aposta. No celular em pé, o pote fica sempre numa bandeja de mogno no trilho de cima da mesa; deitado e em telas maiores, no meio, com as pilhas.
- **Ações:** 12 px entre os botões e 16 px da mesa. Todas as sombras seguem o mesmo padrão: a faixa de baixo e o lábio são tons mais escuros da cor do próprio botão.

### O seu lugar

- **Cartão de couro:** anéis de contorno, `couro-claro` e `couro`, o miolo em `couro-sombra` e uma costura tracejada rosada (`couro-linha`, `#ba756a`), quase se fundindo com o couro.
- **Placa do nome:** a placa de ouro de sempre, com o texto em `madeira` (5,3:1). O amarelo escuro pedido pelo dono não serve: os laranjas da rampa do ouro sobre o ouro ficam entre 1,4 e 1,8:1.
- **Placa "sua vez":** só na sua vez, vermelha (`vermelho-sombra` com aro `vermelho`), com a seta de ouro pequena (7×5) e "sua vez" em marfim. É o único sinal da vez no seu lugar: sem seta em cima do seu medalhão. As duas placas têm o tamanho dos nomes da mesa.
- **O seu tempo:** a ampulheta com o tempo só aparece no seu cartão na sua vez. O tempo dos outros fica no lugar deles (INA-06). Proposta da E-52, a conferir pelo dono.
- **Saldo e aposta:** ícones de 10×10, alinhados no começo do cartão, 6 pixels da arte depois do medalhão e 10 entre o saldo e a aposta (12 com o cartão a partir de 24rem). Nunca quebram de linha: se não cabem, a mesa desce um degrau.

### Os outros jogadores

- **Nomes:** 2 pixels da Jersey 10 por pixel da arte: 18,7 px no celular, 28 px no tablet e 37,3 px no monitor grande, e no mínimo 28 px a partir de 1024 px de largura. Numa linha só, cortados com reticências se não couberem (12 caracteres cabem quase sempre).
- **Saldo e aposta:** ícones de 8×8, os valores alinhados à esquerda.
- **Vez:** em cima do assento, a seta de ouro e, ao lado dela, o tempo que falta, em ouro claro e do tamanho dos nomes, sem ampulheta (INA-06). Proposta da E-52, a conferir pelo dono.
- **Líder:** uma chave de ouro (argola vazada, haste fina e dentes) antes do nome. Na mesa, só a chave; no lobby, a chave com a palavra "líder".
- **Eliminado:** o nome riscado em `risco` (`#a8a294`), um cinza neutro no matiz do nome, 1,7:1 sobre ele, com a espessura de 1 pixel da fonte, na altura onde cairia o risco da fonte, passando 1 pixel da fonte para cada lado do nome; embaixo, só o medalhão cinza e liso, no meio, sem valores. A palavra "eliminado" não aparece; o leitor de tela a ouve.
- **Saiu da rodada:** o texto em `marfim-sombra`, a arte a 60% e "saiu" no lugar da aposta.

### Canto da tela

- **Um botão cinza no canto de cima, à direita**, no mesmo lugar no lobby, na mesa e no fim: para o líder, a chave de ouro, que abre os controles, com "Sair da sala" embaixo dos jogadores; para os outros, uma porta com uma seta, que abre direto o modal de sair da sala (SALA-16). Proposta da E-50, conferida pelo dono em 25/12/2026.

### Votação

Proposta da E-24, conferida pelo dono em 25/12/2026.

- **Abrir:** fora da sua vez, o botão "Votação" fica no lugar do "Sair", vermelho se dá para abrir e cinza se não dá. O toque no cinza diz o motivo.
- **Aberta:** no lugar das ações, uma placa vermelha com "Tirar Ana?" e a ampulheta dos 20 s, e o botão "Votar" embaixo (ao lado, no tablet e no notebook). Quem já votou, ou não vota, lê uma linha no lugar do botão.
- **Tempo da votação:** a ampulheta fica na placa vermelha só para quem ainda não votou. Para quem já votou, ou não vota, ela fica ao lado da frase de espera (INA-06). Proposta da E-52, a conferir pelo dono.
- **Turno pausado:** a placa do alvo diz "vez pausada", sem contador, e em cima do assento dele fica só a seta.
- **Recados:** a abertura e o resultado aparecem no recado do alto da tela, sem os votos.

### Offline e liderança

Proposta da E-26, conferida pelo dono em 25/12/2026.

- **Offline:** as barras de sinal em cinza, com um "x" vermelho. Na mesa, só o ícone, antes do nome; no lobby e nos controles do líder, o ícone com a palavra "offline".
- **Assumir a liderança:** com o líder offline há 2 minutos, a porta do canto da tela dá lugar à chave, num botão azul, e um recado explica. Ela abre "Assumir a liderança" e "Sair da sala".
- **Líder:** nos controles, um jogador offline não tem o botão "Passar a liderança", e uma frase diz por quê (LID-03).

### Link do assento

Proposta da E-27, conferida pelo dono em 25/12/2026.

- **Gerar:** o botão azul "Reatribuir assento", nos controles do líder, em cada jogador e nele mesmo. Por isso a chave aparece também para o líder sozinho na sala.
- **Link:** depois do modal, o mesmo campo do convite do lobby, com "Compartilhar" no lugar de "Copiar link" onde o aparelho compartilha.
- **Espera:** durante as compras e as apostas o link não abre (SALA-09). Quem o abriu vê o aviso "Seu assento está guardado", no painel da partida em andamento, e entra sozinho quando as apostas fecham. Proposta de 26/12/2026, a conferir pelo dono.

### Medalhão

- **Inicial:** pequena em relação à ficha, para o desenho dela aparecer (pedido do dono em 25/12/2026, depois da partida de teste). O alfabeto tem 3×5 pixels da arte, com M, N e W de 5, e o contorno de 1 pixel, o mesmo no medalhão de 16×16 e no de 20×20. Fica no centro da ficha: como a ficha tem lado par e a letra, ímpar, só ela anda meio pixel da arte, encaixada nos pixels do aparelho. Com acento ou cedilha, o que se centraliza é o conjunto.

### Cores e fundo

- **Cores de ficha:** 10 cores, uma por jogador, sorteadas ao entrar na sala e sem repetir (VIS-07): vermelho, ouro, lima, verde, ciano, azul, roxo, rosa, marrom e branco, cada uma com 4 tons (profundo, sombra, base e claro). O medalhão, o ícone da aposta e a pilha no pote usam a cor do jogador. O cinza fica para quem foi eliminado.
- **Tapete de fundo:** brilhos de quatro pontas e pontinhos, num ladrilho de 24 pixels da arte, em `tapete-brilho` (`#4a3a5e`) sobre o `tapete` (`#403353`), com contraste de 1,13:1, para não roubar a atenção.
- **Cores fixas:** seção 6.

### Lobby e catálogo

- **Logo:** por enquanto, só o texto "Pixel Pot" na Jersey 10, sem a pilha do pote.
- **Apelido:** até 12 caracteres (SALA-02).
- **Painéis:** as mesmas peças da mesa (mogno, filete de ouro e feltro), com o título numa placa de ouro pequena.
- **Cartas de aprimoramento:** papel claro e neutro (`papel`), com o ícone do aprimoramento ao lado do nome e o preço como "2,5x = 25" (PERS-12). Cada item do catálogo tem um ícone próprio; os personalizados usam os ícones genéricos da PERS-11, que nunca repetem um ícone com significado no jogo, como a chave e a moeda (decisão do dono).

### Catálogo da sala

Proposta da E-29, conferida pelo dono em 25/12/2026.

- **Onde fica:** um botão cinza no painel da sala, "Aprimoramentos: 5 de 13", para todos. O líder muda a lista; os outros só leem.
- **Lista:** uma coluna de cartas no celular em pé e duas nas outras telas. Só ela rola, com os botões do modal sempre à vista.
- **Carta:** o ícone e o nome em cima, a descrição no meio e o preço embaixo, à esquerda. À direita dele fica o que dá para fazer com a carta.
- **Ligado e desligado:** um botão com a palavra, verde ou cinza, nunca só a cor. Para quem não é líder, uma placa de ouro ou cinza. O ícone de um desligado fica a 50%, e o texto continua legível.
- **Todos de uma vez:** o botão azul no alto da lista. Nada vale até o "Salvar".
- **Ícones:** um por aprimoramento, aprovados pelo dono em 27/12/2026 (E-41): o caldeirão de moedas (Pote gordo), o porquinho (Seguro), o cadeado de ouro, o cadeado de ferro (Cadeado geral), o escudo, a bomba (Sabotagem), o espelho de mão, o peso com o "2" (Voz dupla) e o tornado (Gira a mesa). Os quatro que mexem com cartas são uma carta em cima do maço, cada uma de uma cor, com a borda em tons mais claros da mesma cor e um símbolo de ouro no centro, sem encostar na borda: "+2" (Rodada de compra), o olho (Carta aberta), a seta (Passa uma) e as duas setas (Descarte e compra).
- **Começar o jogo:** o modal lista o ícone, o nome e a descrição dos ligados, sem o preço. Só a lista rola (APR-19, pedido do dono em 26/12/2026).

### Manual do jogo

Proposta da E-53, a conferir pelo dono.

- **Onde fica:** um botão cinza no painel da sala, "Como jogar", embaixo do "Aprimoramentos", para todos (SALA-17).
- **Modal:** um resumo de duas frases sempre à vista e, embaixo, os assuntos fechados, cada um numa faixa de `feltro-sombra` com um "+" de ouro à direita, que vira "-" quando ela abre. Só o meio rola, com o "Voltar" sempre à vista, e ele rola até o assunto que se abriu.
- **Texto:** em letra de legenda, com o nome de cada passo ou ação em ouro claro, para achar rápido, e os valores da sala em ouro claro.

### Personalizados

Proposta da E-38, a conferir pelo dono.

- **Moldura:** a carta de um personalizado é creme (`marfim`), com cantos de couro e um rebite claro em cada um; a dos oficiais é de papel frio (`papel`), com cantos de ouro (E-41). Vale na lista da sala, na loja e na revelação.
- **Ícones genéricos:** poção, bola de cristal, caveira, avião de papel, relógio, coração, troféu, lixeira, estrela e pato, aprovados pelo dono em 27/12/2026 (E-41). A cor escolhida pinta só o ícone, com os 4 tons da cor de ficha (PERS-11); o que é de outro material, como o vidro da poção e a base da bola de cristal, não muda.
- **Lista da sala:** os personalizados vêm depois dos oficiais, com "Editar" azul e "Excluir" vermelho embaixo do botão de ligar. "Criar", de ouro, fica no alto, ao lado do "Desligar todos", e apaga com 20 criados. Criar, editar e excluir valem na hora; ligar e desligar continuam à espera do "Salvar".
- **Formulário:** uma coluna no celular em pé e duas nas outras telas. O modal inteiro rola, com os botões no fim, para o campo em uso ficar à vista com o teclado aberto. As escolhas (tipo, alvo, ícone e cor) são um grupo de teclas à vista, com a escolhida em marfim e aro de ouro; o efeito financeiro é uma lista do aparelho; o percentual e o preço têm as teclas de menos e de mais. No fim, "Como fica" mostra a carta pronta, também com a descrição que o app escreve para o financeiro.
- **Erros:** embaixo do campo, em ouro claro. O que só falta preencher não é erro: o "Criar" fica apagado.
- **Alvo na compra:** o segundo modal passa a se chamar "Contra quem?", com o nome e a descrição do aprimoramento no texto, porque um nome de 30 caracteres não cabe na placa.

### Fase de compras e revelação

Proposta da E-31, conferida pelo dono em 25/12/2026.

- **Rodapé da fase:** a placa cinza "Compras" com a ampulheta, o "Comprar" de ouro e o "Não comprar" cinza. Quem já escolheu lê no lugar deles quem falta: os nomes até dois, e depois só quantos, e a ampulheta passa da placa para o lado dessa frase (INA-06; proposta da E-52, a conferir pelo dono). Quem comprou lê também o que comprou, com a descrição em marfim sombreado no mesmo parágrafo (APR-19), tudo em letra de legenda e com a placa pequena, para caber na altura do rodapé sem encolher a mesa.
- **Loja:** a mesma lista de cartas do catálogo, só com os ligados, e um "Comprar" de ouro em cada carta. A que não cabe no saldo fica apagada, com a placa cinza "Saldo curto".
- **Alvo:** um segundo modal, "Contra quem?", com um botão por jogador. O custo e o saldo depois vêm na confirmação.
- **Revelação:** o modal "Compras da rodada" abre sozinho, uma vez por rodada em cada aparelho, e volta pelo botão azul "Ver compras". Cada efeito físico é uma carta de papel com o ícone, quem comprou, contra quem e o que fazer, na ordem de cumprir; as outras compras vêm embaixo, com o nome em ouro claro, quem comprou e a descrição em marfim sombreado. Quem comprou o mesmo aprimoramento fica junto, uma linha cada um, com uma descrição só (APR-19). Só o meio rola, com o "Continuar" sempre à vista.
- **Rodapé do líder:** com o "Ver compras", a placa "Apostas fechadas" some, para a mesa não apertar no celular.
- **Iniciar a rodada real:** o modal do líder repete os efeitos a cumprir, na mesma lista das outras compras.

### Efeitos na tela

Proposta da E-34, conferida pelo dono em 25/12/2026.

- **Aumento bloqueado:** o aviso ao alvo é um modal com o cadeado, que abre sozinho uma vez por rodada em cada aparelho. "Aumentar" e "Máximo" ficam cinza, com o cadeado e a letra de legenda, e o toque reabre o aviso.
- **Sua compra:** o botão azul "Ver sua compra", na gaveta do histórico, abre o que você comprou nesta rodada. Ela não aparece direto na gaveta, porque quem se senta ao lado pode ver a tela.
- **Voto duplo:** uma frase em ouro claro na confirmação do voto e na de abrir a votação, com a ressalva da sabotagem.
- **Resultado das compras:** a que não valeu leva "(anulada)", "(refletida)", "(sabotada)" ou "(sem efeito)" no fim da linha, em marfim sombreado.
- **Quem cumpre:** o efeito de todos diz "Todos participam" ou quem fica de fora, e o refletido diz quem cumpre, na carta e no modal do líder.
- **Seguro e bônus:** uma linha para cada pagamento, em ouro claro e na letra de legenda, no modal de declarar, no fim da rodada e no fim da partida.

### Animações da mesa

Proposta da E-42, a conferir pelo dono.

- **Fichas ao pote:** quando alguém põe dinheiro no pote, uma ficha da cor dele sai girando do medalhão e vai até a moeda do pote, em meio segundo. No começo da rodada, saem as de todos, uma atrás da outra, depois do "Continuar" do aviso. Os números mudam na hora, sem esperar a ficha.
- **Moeda do pote:** dá uma volta quando as fichas chegam, e fica parada no resto do tempo.
- **Revelação:** as cartas dos efeitos a cumprir entram uma a uma, da esquerda, e uma explosão pequena passa por cima do ícone de cada uma.
- **Movimento:** em pixels inteiros da arte, com uma mola que chega sem balançar. Só a posição e a opacidade mudam, e nada disso pega toques nem é lido pelo leitor de tela.
- **Menos movimento:** com essa opção ligada no aparelho, nada se desloca nem gira: a ficha aparece parada no pote e some, e as cartas só aparecem.

### Efeitos do jogo

Proposta da E-43, a conferir pelo dono.

- **Vitória:** a frase que diz quem venceu pisca três vezes, no fim da rodada e no fim da partida, sem passar de 3 piscadas por segundo. No fim da partida, saem faíscas do medalhão de quem venceu. Uma rodada anulada não pisca.
- **Eliminação:** a tela treme por um terço de segundo, cada vez menos, em todos os aparelhos, com o modal que estiver aberto.
- **Revelação:** faíscas saem do ícone de cada efeito a cumprir, junto da explosão.
- **Pote:** a moeda solta faíscas quando as fichas chegam.
- **Faíscas:** estrelinhas de ouro de 4 pontas, que saem com força, fazem uma curva, freiam e somem, em pixels inteiros da arte. O voo vem da `pixelfx`, com a licença em `/licencas.txt`.
- **Menos movimento:** nada treme nem pisca, e não há faíscas: a frase da vitória só aparece.

### Sons

Proposta da E-44, a conferir pelo dono. Os 13 sons e os arquivos estão na VIS-05 da especificação.

- **Botão:** um alto-falante no canto de cima, à esquerda da chave ou da porta, no lobby, na mesa e no fim. Ligado, tem ondas de ouro; desligado, um "x" vermelho. Um toque troca, e o aparelho lembra a escolha.
- **Espaço:** no tablet e no notebook, a mesa desce 18 px para os botões não cobrirem os assentos. No celular em pé com menos de 404 px de largura, a bandeja do pote usa a fonte do corpo e margens menores, para as pilhas de fichas continuarem à vista.
- **Vários de uma vez:** tocam um depois do outro, na ordem: o que a pessoa fez, o que houve na mesa e a vez dela. O que esperaria mais de 3 s não toca.
- **Ação:** toca quando a mesa a mostra, e não no toque do botão. Se o tempo acaba e o app age pela pessoa, não toca.
- **Fim da partida:** toca só a vitória da partida, sem a da rodada; a eliminação vem antes, junto com o tremor. A rodada anulada não toca.
- **Revelação:** não toca se ninguém comprou; o som de efeito vem depois dela, se há algo a cumprir com as cartas.
- **Prazo:** o aviso toca uma vez, quando faltam 10 s do turno.

### Histórico

Proposta da E-35, conferida pelo dono em 25/12/2026.

- **Botão:** um recibo num botão cinza, no canto de cima à esquerda, simétrico ao de sair da sala, na mesa e no fim da partida. Com ele, a bandeja do pote tem menos espaço no celular em pé: as pilhas se juntam até 3 pixels da arte cada uma e, se ainda não couberem, somem.
- **Gaveta:** um painel com a altura da tela, encostado à esquerda, com até 28rem de largura. No celular em pé, ocupa a tela toda. Só o meio rola, e os botões ficam sempre à vista.
- **Rodadas:** da mais recente à mais antiga, separadas por uma linha no feltro escuro, na letra de legenda: como acabou, os seguros e os bônus, as apostas, os efeitos cumpridos com as cartas, as outras compras e quem deixou a partida. São as últimas 20 (ARQ-04).

### Em aberto

- Se o "Modo escuro forçado" do Samsung Internet continuar mudando as cores, avisar o jogador na tela.
