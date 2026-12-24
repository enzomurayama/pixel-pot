const formato = new Intl.NumberFormat("pt-BR");

/** Um valor como o jogo o mostra: "1.250". */
export function dinheiro(valor: number): string {
	return formato.format(valor);
}

/**
 * Um inteiro digitado, com ou sem os pontos de milhar; null se não for um.
 * O ponto só vale separando milhares: "2.5" não é 25.
 */
export function inteiroDigitado(texto: string): number | null {
	const limpo = texto.trim();
	return /^(\d+|\d{1,3}(\.\d{3})+)$/.test(limpo)
		? Number(limpo.replaceAll(".", ""))
		: null;
}
