import { CORES_FICHA } from "@pixel-pot/engine";
import type { Recolorido } from "../src/client/arte/catalogo.ts";

/** Os tokens de cor do tema: o nome, sem `--color-`, e o valor `#rrggbb`. */
export type Tema = ReadonlyMap<string, string>;

/**
 * Lê a paleta do `tema.css`, o único lugar com os valores das cores
 * (VIS-04). Só contam os blocos `@theme static`, os do tema final: os
 * provisórios das telas do Marco 1 ficam fora da arte.
 */
export function lerTema(css: string): Tema {
	const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, "");
	const blocos = semComentarios.matchAll(/@theme static\s*\{([^}]*)\}/g);
	return new Map(
		Array.from(blocos)
			.flatMap(([, bloco = ""]) => [
				...bloco.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6})\s*;/gi),
			])
			.map(([, nome = "", valor = ""]) => [nome, valor.toLowerCase()]),
	);
}

/**
 * As cores-chave: magentas que não existem na paleta e nunca aparecem na
 * tela. A rampa da ficha, do mais escuro ao mais claro, e as listras, com a
 * sombra delas.
 */
export const CHAVES = {
	profundo: "#330033",
	sombra: "#660066",
	base: "#990099",
	claro: "#cc00cc",
	listra: "#ff00ff",
	"listra-sombra": "#ff0080",
} as const;

type Chave = keyof typeof CHAVES;

/** O token do tema que entra no lugar de cada cor-chave. */
type Troca = Partial<Record<Chave, string>>;

const listrasDe = (cor: string): Troca =>
	// As listras são de marfim; na ficha branca, vermelhas.
	cor === "branco"
		? {
				listra: "ficha-vermelho-base",
				"listra-sombra": "ficha-vermelho-sombra",
			}
		: { listra: "marfim", "listra-sombra": "marfim-escuro" };

const rampaDe = (cor: string): Troca => ({
	profundo: `ficha-${cor}-profundo`,
	sombra: `ficha-${cor}-sombra`,
	base: `ficha-${cor}-base`,
	claro: `ficha-${cor}-claro`,
});

/** As variações de cada jeito de recolorir, pelo nome que o cliente usa. */
export const VARIACOES: Record<Recolorido, Record<string, Troca>> = {
	icone: Object.fromEntries(CORES_FICHA.map((cor) => [cor, rampaDe(cor)])),
	jogador: {
		...Object.fromEntries(
			CORES_FICHA.map((cor) => [cor, { ...rampaDe(cor), ...listrasDe(cor) }]),
		),
		// O cinza de quem foi eliminado é liso: as listras somem na rampa.
		eliminado: {
			profundo: "cinza-profundo",
			sombra: "cinza-sombra",
			base: "cinza",
			claro: "cinza-claro",
			listra: "cinza",
			"listra-sombra": "cinza-sombra",
		},
	},
	letra: {
		normal: { listra: "marfim" },
		eliminado: { listra: "cinza-brilho" },
	},
};

/** De cada cor-chave de uma variação para a cor do tema, em `#rrggbb`. */
export function trocasDaVariacao(
	tema: Tema,
	recolorido: Recolorido,
	variacao: string,
): Map<string, string> {
	const troca = VARIACOES[recolorido][variacao] ?? {};
	return new Map(
		Object.entries(troca).map(([chave, token]) => {
			const cor = tema.get(token);
			if (cor === undefined) {
				throw new Error(`tema.css não tem a cor --color-${token}`);
			}
			return [CHAVES[chave as Chave], cor];
		}),
	);
}
