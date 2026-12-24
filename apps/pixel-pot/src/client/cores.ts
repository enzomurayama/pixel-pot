import type { CorFicha } from "@pixel-pot/engine";

/**
 * O fundo na cor de ficha de cada jogador (VIS-07). O Tailwind só gera as
 * classes que encontra escritas por inteiro, por isso a tabela.
 */
export const fundoDaFicha: Record<CorFicha, string> = {
	vermelho: "bg-ficha-vermelho-base",
	ouro: "bg-ficha-ouro-base",
	lima: "bg-ficha-lima-base",
	verde: "bg-ficha-verde-base",
	ciano: "bg-ficha-ciano-base",
	azul: "bg-ficha-azul-base",
	roxo: "bg-ficha-roxo-base",
	rosa: "bg-ficha-rosa-base",
	marrom: "bg-ficha-marrom-base",
	branco: "bg-ficha-branco-base",
};
