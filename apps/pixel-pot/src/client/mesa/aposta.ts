import type { VisaoJogador } from "@pixel-pot/engine";

/**
 * APO-13: a aposta que a tela mostra é tudo o que o jogador pôs no pote na
 * rodada, com o ante, para ela ser igual ao que saiu do saldo. O engine conta
 * a aposta da fase de apostas sem o ante, que é o valor mínimo (APO-11), e só
 * a tela soma os dois.
 */
export function comAnte(
	{ configuracao }: Pick<VisaoJogador, "configuracao">,
	aposta: number,
): number {
	return configuracao.valorMinimo + aposta;
}

/** O caminho de volta: um total que a tela mostra, como o engine o conta. */
export function semAnte(
	{ configuracao }: Pick<VisaoJogador, "configuracao">,
	total: number,
): number {
	return total - configuracao.valorMinimo;
}
