const formato = new Intl.NumberFormat("pt-BR");

/** Um valor como o jogo o mostra: "1.250". */
export function dinheiro(valor: number): string {
	return formato.format(valor);
}
