import type { Catalogo } from "../src/client/arte/catalogo.ts";
import { type Imagem, imagemVazia } from "./imagem.ts";

/** Um catálogo só com o que o teste usa. */
export const catalogoCom = (partes: Partial<Catalogo>): Catalogo => ({
	sprites: {},
	molduras: {},
	ladrilhos: {},
	...partes,
});

/** Uma imagem com uns pixels pintados: `[x, y, "#rrggbb", alfa?]`. */
export function desenho(
	largura: number,
	altura: number,
	pixels: [x: number, y: number, cor: string, alfa?: number][] = [],
): Imagem {
	const imagem = imagemVazia(largura, altura);
	for (const [x, y, cor, alfa = 255] of pixels) {
		const rgb = Number.parseInt(cor.slice(1), 16);
		imagem.dados.set(
			[rgb >> 16, (rgb >> 8) & 255, rgb & 255, alfa],
			(y * largura + x) * 4,
		);
	}
	return imagem;
}
