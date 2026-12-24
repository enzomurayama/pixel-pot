# Guia visual do Pixel Pot

**Estado:** aprovado pelo dono em 23/12/2026 como ponto de partida (E-05). Nada aqui é definitivo: ajustes visuais e decisões de design podem mudar a qualquer momento, com o aval do dono (VIS-06). A paleta e a fonte finais saem do protótipo visual (E-06), testado no celular, no tablet e no notebook; até lá, o `tema.css` usa cores provisórias (VIS-04).

Este guia fixa um só padrão para toda a arte e todas as telas: referências, paletas e fontes candidatas, a grade dos sprites, o layout da mesa e as regras de estilo. As regras citadas pelos IDs estão na [especificação](especificacao-projeto.md), seção 11.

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

## 2. Paletas candidatas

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

## 3. Fontes candidatas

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

- **Sprites e ícones:** grade de 16×16 px (VIS-04). Fichas, ícones de ação e de aprimoramento cabem num bloco; os assentos e retratos podem usar 2×2 blocos (32×32), nunca tamanhos quebrados.
- **Escala:** só por números inteiros, com `image-rendering: pixelated` (VIS-02). Numa mesma tela, toda a arte usa o mesmo tamanho de pixel (`--u`): nada de misturar pixels de tamanhos diferentes (mixels). Em telas maiores, o pixel cresce (o alvo é 2 px no celular, 3 no tablet e 4 no notebook), e o tamanho real é sempre um número inteiro de pixels do aparelho: numa tela de densidade 2,625, o pixel da arte tem 5 pixels do aparelho (1,905 px CSS), não 5,25. A conta e o encaixe na grade do aparelho estão na E-47 do roteiro e no [ADR-0001](adr/0001-sprites-em-png-com-cores-chave.md).
- **Maior é desenhado maior:** nenhum sprite é ampliado sozinho para parecer maior (`transform: scale`, `zoom`, largura em porcentagem). Um medalhão de 20×20 é outro desenho, não o de 16×16 ampliado.
- **Formato:** cada sprite é um PNG na paleta, desenhado num editor (Aseprite recomendado; Piskel e LibreSprite servem), com transparência só de 0 ou de 100%. O que muda de cor por jogador é desenhado uma vez com cores-chave, trocadas no build pela rampa de cada cor de ficha. O contrato completo está na E-47.
- **Interface:** textos, botões e listas são responsivos, do celular de 360 px ao notebook, passando pelo tablet, e não seguem a escala dos sprites (VIS-02, T-07); a fonte usa os tamanhos nítidos da seção 3.
- **Duas camadas (escolha do dono, 24/12/2026):** a arte tem o pixel `--u`; o texto tem o pixel da própria fonte, com os tamanhos do tema, e os dois podem diferir, como a escala da interface e o zoom do mundo no Stardew Valley. Letras que fazem parte da arte (a inicial do medalhão, números pintados numa ficha) são sprites, na camada da arte.
- **Telas largas:** no tablet e no notebook, as telas usam a largura disponível em vez de uma coluna estreita de celular. Os pontos de quebra saem do protótipo (E-06) e são registrados aqui.
- **Bordas:** a borda de pixel dos componentes do 8bitcn tem a espessura de 1 pixel da arte na escala da tela.

## 5. Layout da mesa

- **Até 6 jogadores:** mesa circular, com os assentos na ordem sorteada (VIS-02). O assento de quem segura o celular fica sempre embaixo, no centro, e os outros seguem a ordem da mesa no sentido horário, como na mesa de verdade.
- **De 7 a 10:** mesa oval, que acompanha a tela: mais alta que larga no celular em pé, mais larga que alta no tablet deitado e no notebook. Se mesmo assim um apelido de 16 caracteres não couber, a mesa vira uma lista compacta: um assento por linha, na ordem da mesa, com o saldo e a aposta.
- **Pote:** no centro da mesa, em `destaque`, com o valor sempre em texto, além das fichas desenhadas.
- **Vez de quem joga:** marcada no assento pela borda em `destaque` e por um indicador animado, nunca só pela cor.
- **Ações:** no celular, numa barra fixa no rodapé, ao alcance do polegar. No tablet e no notebook, o protótipo decide se a barra continua no rodapé ou vai para o lado da mesa.

O protótipo (E-06) testa a mesa com 2, 6 e 10 jogadores e apelidos longos, no celular, no tablet e no notebook.

## 6. Regras de estilo

Valem para toda a arte: sprites, ícones, efeitos e telas.

- **Contorno:** de 1 pixel, na cor mais escura da rampa do próprio objeto, nunca preto puro; o contorno some do lado da luz quando isso deixar a forma mais clara. Linhas internas só onde a leitura pede. Sem antisserrilhado manual em sprites de 16×16.
- **Luz:** uma fonte só, de cima e da esquerda, em todo o jogo. A sombra fica embaixo e à direita, inclusive no chanfro de botões e painéis.
- **Sombreamento:** cada material usa uma rampa de 3 tons da paleta (sombra, base e luz), mais um brilho opcional. As sombras puxam para o frio e as luzes para o quente (variação de matiz). Nada de sombra "almofada", que escurece todas as bordas por igual.
- **Dithering:** só em áreas grandes, como a textura do feltro e o fundo de um efeito, com o xadrez de 50% entre duas cores vizinhas da rampa. Nunca em sprites de 16×16, em ícones, em texto ou em componentes da interface.
- **Densidade:** cada objeto é desenhado na grade dele (seção 4) e não é girado em ângulos livres nem redimensionado fora dos inteiros. Um giro é feito com quadros desenhados; os deslocamentos com o Motion andam só por `transform` e `opacity` (VIS-02).
- **Paleta nos ícones:** de 2 a 4 cores mais o contorno, com o mesmo significado em todo o app: dourado para dinheiro (saldo, aposta, pote), `perigo` para perdas (eliminação, votação), verde para a mesa e o que é neutro.
- **Paleta nos sprites:** as rampas da paleta escolhida, sem cores novas; um sprite usa no máximo 8 cores.
- **Paleta nos efeitos:** as cores mais claras e saturadas da paleta, de 4 a 8 quadros (VIS-03); partículas de 1 ou 2 pixels da arte.
- **Paleta nas telas:** só os tokens do `tema.css` (VIS-04). Uma cor nova é antes acrescentada ao tema, e só pode vir da paleta.

## 7. O que a E-06 decide

- A paleta, entre as três da seção 2, vista no celular, ao sol e no escuro.
- A fonte, entre as da seção 3, nos tamanhos nítidos e com os textos mais longos do app.
- O layout de cada tela no celular, no tablet e no notebook: os pontos de quebra, a escala dos sprites e o lugar da barra de ações.
- Os ajustes deste guia que o protótipo mostrar, registrados na VIS-05.
