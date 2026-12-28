# Arte do jogo

Cada desenho é um PNG nesta pasta, com uma entrada no [catálogo](catalogo.ts). O build confere cada arquivo, troca as cores do jogador e junta os sprites num atlas ([ADR-0001](../../../../../docs/adr/0001-sprites-em-png-com-cores-chave.md)). Um arquivo fora destas regras quebra o build, com o nome dele e, se o erro for de cor ou de transparência, o pixel.

## O desenho

- **Editor:** qualquer um que exporte PNG. Os arquivos dele (`.aseprite`, `.piskel`) ficam em `fontes/`.
- **Nome:** em português, em kebab-case: `bolsa-saldo.png`.
- **Tamanho:** um bloco de 16×16 ou de 32×32, com o desenho dentro e o resto transparente. O tamanho do desenho de cada tipo de sprite, o contorno e a luz estão nas seções 4 e 6 do [guia visual](../../../../../docs/guia-visual.md). Uma animação é uma tira horizontal de quadros, com `quadros` no catálogo; quem a mostra é o `<SpriteAnimado>`.
- **Cores:** só as dos blocos `@theme static` do [tema.css](../tema.css), no máximo 16 por sprite e 8 por moldura ou ladrilho, sem contar o contorno.
- **Transparência:** só total ou nenhuma.

## O que muda com o jogador

Um desenho com `recolorido` no catálogo usa as cores-chave no lugar das cores da ficha, e o build faz as 10 cores e o cinza do eliminado:

| Tom | Cor-chave |
|---|---|
| profundo | `#330033` |
| sombra | `#660066` |
| base | `#990099` |
| claro | `#cc00cc` |
| listra | `#ff00ff` |
| sombra da listra | `#ff0080` |

Essas cores ficam fora da paleta de propósito e nunca aparecem na tela. Uma cor-chave num sprite sem `recolorido`, ou um `recolorido` sem cor-chave, quebra o build.

As `letras.png` usam só a da listra. Os `generico-*.png`, os ícones dos aprimoramentos personalizados, usam os quatro tons, com `recolorido: "icone"`: só as 10 cores, sem o cinza.

## Molduras e ladrilhos

- `moldura-<nome>.png`: um quadrado cortado em 9 fatias. No catálogo, `fatia` é o lado do canto, e `aneis`, a espessura da borda. O miolo e os lados esticam: o miolo precisa ser de uma cor só, e cada anel da borda também (o build não confere isso).
- `ladrilho-<nome>.png`: uma textura que se repete, de qualquer tamanho.

Com o `pnpm dev` rodando, salvar um PNG atualiza a página. Toda a arte aparece em `/nitidez/`.
