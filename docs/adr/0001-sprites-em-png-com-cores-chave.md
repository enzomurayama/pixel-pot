# Sprites em PNG com cores-chave, e um só tamanho de pixel da arte por tela

Toda a arte do Pixel Pot (sprites, ícones, fichas, medalhões, molduras e quadros de animação) é desenhada num editor de pixel art e guardada como PNG na paleta do jogo (a AAP-64, com as exceções aceitas pelo dono no guia visual). O que muda de cor por jogador (fichas, pilhas, medalhões, o ícone da aposta) é desenhado uma vez com cores-chave, que o build troca pela rampa de cada uma das 10 cores de ficha (e pelo cinza do eliminado), lida do `tema.css`. Só o que é paramétrico por natureza, como a altura de uma pilha no pote, é montado em código, empilhando peças desenhadas no editor. É o modelo dos jogos de pixel art profissionais (folhas de sprites em PNG, troca de paleta para as variações, escala inteira sem suavização) e permite desenhar no nível das referências do guia visual, o que a arte escrita em código (o protótipo da E-06 desenha tudo como grades de letras em SVG) não permite. Decidido pelo dono em 24/12/2026.

O tamanho do pixel da arte é um só por tela e sempre um número inteiro de pixels do aparelho, não de pixels CSS: num Android com densidade 2,625, 2 px CSS dariam 5,25 pixels do aparelho, e os pixels da arte sairiam com larguras desiguais (mixels). O texto é outra camada: segue a grade da própria fonte, com os tamanhos do tema, e não precisa ter o pixel da arte (escolha do dono, como a escala da interface separada do zoom do mundo no Stardew Valley). Letras que fazem parte da arte, como a inicial do medalhão, viram sprites.

## Considered Options

- **Arte em código (grades de letras desenhadas em SVG), como no protótipo:** recolore e escala sem esforço, mas não se desenha num editor, e arte detalhada fica cara de manter. Descartada; a arte aprovada no protótipo é exportada para PNG e não se perde.
- **Troca das cores-chave no navegador, ao carregar (canvas):** é o que um motor de jogo faz na placa de vídeo, mas no navegador a leitura dos pixels do canvas é embaralhada pela proteção contra fingerprinting (Brave, Firefox com `resistFingerprinting`), e as fichas sairiam com as cores erradas. Descartada pela troca no build, que também não custa nada em tempo de execução.
- **Uma cópia desenhada à mão para cada cor de ficha:** 10 a 11 vezes o trabalho a cada sprite e a cada ajuste. Descartada.
- **Texto e arte com o mesmo pixel:** zero mixel, mas a arte ficaria 50% maior no celular (pixel de 3 px) e só sobrariam os tamanhos de texto de 28 e 56 px. Descartada pelo dono.

## Consequences

- O build ganha um gerador que valida os PNGs (paleta, transparência, grade) e produz as variações de cor; um PNG fora do contrato quebra o build.
- O `--u` deixa de ser um valor fixo do CSS e passa a ser calculado pela densidade da tela (`devicePixelRatio`), e os sprites são encaixados na grade de pixels do aparelho. Um teste do Playwright com densidades diferentes confere que cada pixel da arte sai do mesmo tamanho.
- O editor é livre (Aseprite recomendado; Piskel e LibreSprite servem): o contrato é o PNG, não o arquivo do editor. As skills `codixel` e `pixelfx` entregam no mesmo contrato.
