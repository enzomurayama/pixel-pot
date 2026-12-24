/**
 * VEN-07: a única função de arredondamento do engine. Todos os valores são
 * inteiros: a parte de um pote dividido e os valores de efeitos vão PARA_BAIXO;
 * os preços vão ao MAIS_PROXIMO, com ,5 para cima (PERS-12). A conta é feita
 * com inteiros, sem passar por frações.
 */
export function arredondar(
	numerador: number,
	divisor: number,
	modo: "PARA_BAIXO" | "MAIS_PROXIMO",
): number {
	const resto = numerador % divisor;
	const paraBaixo = (numerador - resto) / divisor;
	return modo === "MAIS_PROXIMO" && resto * 2 >= divisor
		? paraBaixo + 1
		: paraBaixo;
}
