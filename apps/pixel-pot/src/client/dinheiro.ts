const formato = new Intl.NumberFormat("pt-BR");

/** Um valor como o jogo o mostra: "1.250". */
export function dinheiro(valor: number): string {
	return formato.format(valor);
}

/**
 * Um múltiplo digitado, inteiro ou com uma casa depois da vírgula ou do ponto,
 * como o teclado do celular escrever: "2,5"; null se não for um.
 */
export function multiploDigitado(texto: string): number | null {
	const limpo = texto.trim();
	return /^\d+[.,]\d$/.test(limpo)
		? Number(limpo.replace(",", "."))
		: inteiroDigitado(limpo);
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
