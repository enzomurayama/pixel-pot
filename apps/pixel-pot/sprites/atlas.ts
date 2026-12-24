import type { Catalogo } from "../src/client/arte/catalogo.ts";
import type { LugarNoAtlas, Sprites } from "../src/client/arte/sprites.ts";
import { type Tema, trocasDaVariacao, VARIACOES } from "./cores.ts";
import { copiar, type Imagem, imagemVazia, trocarCores } from "./imagem.ts";

/**
 * O espaço transparente em volta de cada quadro no atlas: ao ampliar, a
 * borda de um nunca pega pixels do vizinho.
 */
const FOLGA = 2;

/** Os sprites ficam em prateleiras, uma em cima da outra, até esta largura. */
const LARGURA = 512;

/**
 * Junta num atlas os quadros de todos os sprites, em todas as cores, e diz
 * onde cada um ficou.
 */
export function montarAtlas(
	catalogo: Catalogo,
	arte: ReadonlyMap<string, Imagem>,
	tema: Tema,
): { atlas: Imagem; sprites: Sprites } {
	const sprites: Sprites = {};
	const quadros: { imagem: Imagem; corte: number; lugar: LugarNoAtlas }[] = [];
	for (const [nome, entrada] of Object.entries(catalogo.sprites)) {
		const imagem = arte.get(`${nome}.png`) as Imagem;
		const { recolorido } = entrada;
		const variacoes = recolorido
			? Object.keys(VARIACOES[recolorido]).map((variacao) => ({
					variacao,
					imagem: trocarCores(
						imagem,
						trocasDaVariacao(tema, recolorido, variacao),
					),
				}))
			: [{ variacao: "unica", imagem }];
		sprites[nome] = {
			lado: imagem.altura,
			lugares: Object.fromEntries(
				variacoes.map(({ variacao, imagem }) => [
					variacao,
					Array.from({ length: entrada.quadros ?? 1 }, (_, corte) => {
						const lugar: LugarNoAtlas = [0, 0];
						quadros.push({ imagem, corte, lugar });
						return lugar;
					}),
				]),
			),
		};
	}

	// Os mais altos primeiro, para cada prateleira ter uma altura só.
	quadros.sort((a, b) => b.imagem.altura - a.imagem.altura);
	let x = FOLGA;
	let y = FOLGA;
	let altura = 0;
	for (const { imagem, lugar } of quadros) {
		const lado = imagem.altura;
		if (x + lado + FOLGA > LARGURA) {
			x = FOLGA;
			y += altura + FOLGA;
			altura = 0;
		}
		lugar[0] = x;
		lugar[1] = y;
		x += lado + FOLGA;
		altura = Math.max(altura, lado);
	}
	const atlas = imagemVazia(LARGURA, y + altura + FOLGA);
	for (const { imagem, corte, lugar } of quadros) {
		const lado = imagem.altura;
		copiar(
			imagem,
			{ x: corte * lado, y: 0, largura: lado, altura: lado },
			atlas,
			...lugar,
		);
	}
	return { atlas, sprites };
}
