import { PNG } from "pngjs";

/** Uma imagem em RGBA de 8 bits, linha por linha. */
export type Imagem = { largura: number; altura: number; dados: Uint8Array };

/**
 * Lê os pixels crus de um PNG. O pngjs não aplica o perfil de cor (os chunks
 * iCCP, gAMA e sRGB), que mudaria os valores da paleta.
 */
export function lerPng(arquivo: Uint8Array): Imagem {
	const { width, height, data } = PNG.sync.read(Buffer.from(arquivo));
	return { largura: width, altura: height, dados: data };
}

/** Grava um PNG sem perfil de cor, para nenhum navegador "corrigir" a arte. */
export function gravarPng({ largura, altura, dados }: Imagem): Uint8Array {
	const png = new PNG({ width: largura, height: altura });
	png.data.set(dados);
	return PNG.sync.write(png);
}

export function imagemVazia(largura: number, altura: number): Imagem {
	return { largura, altura, dados: new Uint8Array(largura * altura * 4) };
}

/** A cor de um pixel, em `#rrggbb`; null se é transparente. */
export function corEm(imagem: Imagem, x: number, y: number): string | null {
	const i = (y * imagem.largura + x) * 4;
	const [r = 0, g = 0, b = 0, a = 0] = imagem.dados.subarray(i, i + 4);
	return a === 0
		? null
		: `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Copia um pedaço de uma imagem para outra. */
export function copiar(
	origem: Imagem,
	corte: { x: number; y: number; largura: number; altura: number },
	destino: Imagem,
	x: number,
	y: number,
): void {
	for (let linha = 0; linha < corte.altura; linha++) {
		const de = ((corte.y + linha) * origem.largura + corte.x) * 4;
		destino.dados.set(
			origem.dados.subarray(de, de + corte.largura * 4),
			((y + linha) * destino.largura + x) * 4,
		);
	}
}

/** A mesma imagem com cada pixel repetido num quadrado de `vezes` de lado. */
export function ampliar(imagem: Imagem, vezes: number): Imagem {
	const { largura, altura, dados } = imagem;
	const maior = imagemVazia(largura * vezes, altura * vezes);
	for (let y = 0; y < maior.altura; y++) {
		for (let x = 0; x < maior.largura; x++) {
			const de = (Math.floor(y / vezes) * largura + Math.floor(x / vezes)) * 4;
			maior.dados.set(dados.subarray(de, de + 4), (y * maior.largura + x) * 4);
		}
	}
	return maior;
}

/** A mesma imagem com umas cores no lugar de outras (`#rrggbb`). */
export function trocarCores(
	imagem: Imagem,
	trocas: ReadonlyMap<string, string>,
): Imagem {
	const dados = Uint8Array.from(imagem.dados);
	for (let y = 0; y < imagem.altura; y++) {
		for (let x = 0; x < imagem.largura; x++) {
			const nova = trocas.get(corEm(imagem, x, y) ?? "");
			if (nova !== undefined) {
				const rgb = Number.parseInt(nova.slice(1), 16);
				dados.set(
					[rgb >> 16, (rgb >> 8) & 255, rgb & 255],
					(y * imagem.largura + x) * 4,
				);
			}
		}
	}
	return { ...imagem, dados };
}
