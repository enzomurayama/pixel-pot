import { type LimitesDoAumento, limitesDoAumento } from "./apostas.ts";
import type { Configuracao } from "./configuracao.ts";
import type { IdJogador } from "./estado.ts";
import type { VisaoJogador } from "./visao.ts";

/*
 * As pré-visualizações do modal de confirmação (CONF-03): funções puras
 * sobre a visão, que é tudo o que o cliente tem. Só mostram; quem decide é
 * o servidor (ARQ-02).
 */

export type SaldoPrevisto = { id: IdJogador; saldo: number };

/** O saldo de cada um depois de começar o jogo, já com o ante pago (APO-11). */
export function previaComecarJogo(
	visao: Pick<VisaoJogador, "jogadores">,
	{ saldoInicial, valorMinimo }: Configuracao,
): SaldoPrevisto[] {
	return visao.jogadores.map(({ id }) => ({
		id,
		saldo: saldoInicial - valorMinimo,
	}));
}

/** O que uma ação de aposta faz com o dinheiro de quem tem a vez. */
export type PreviaDeAposta = {
	/** A aposta na fase depois da ação, sem o ante (APO-12). */
	novoTotal: number;
	/** Quanto sai do saldo agora. */
	paga: number;
	/** O saldo depois da ação. */
	saldo: number;
};

/** As ações da vez (APO-03); null é uma ação que não dá para fazer agora. */
export type AcoesDeAposta = {
	passar: PreviaDeAposta | null;
	cobrir: PreviaDeAposta | null;
	/** Os limites do novo total; a prévia de cada valor é a `previaAumentar`. */
	aumentar: LimitesDoAumento | null;
	/** `allIn`: o teto é o saldo inteiro do jogador (APO-03). */
	maximo: (PreviaDeAposta & { allIn: boolean }) | null;
	sair: PreviaDeAposta;
};

/** A prévia de levar a aposta de quem vê ao novo total; null sem assento. */
export function previaAumentar(
	{ eu, mesa }: Pick<VisaoJogador, "eu" | "mesa">,
	novoTotal: number,
): PreviaDeAposta | null {
	const meu = mesa?.lugares.find(({ id }) => id === eu);
	if (meu === undefined) {
		return null;
	}
	const paga = novoTotal - meu.aposta;
	return { novoTotal, paga, saldo: meu.saldo - paga };
}

/** As ações de quem vê, se for a vez dele nas apostas; senão, null. */
export function acoesDeAposta(
	visao: Pick<VisaoJogador, "eu" | "mesa" | "fase" | "configuracao">,
): AcoesDeAposta | null {
	const { eu, mesa, fase, configuracao } = visao;
	if (fase !== "APOSTAS" || mesa === null || eu === null || mesa.vez !== eu) {
		return null;
	}
	const meu = mesa.lugares.find(({ id }) => id === eu);
	if (meu === undefined) {
		return null;
	}
	const semPagar = { novoTotal: meu.aposta, paga: 0, saldo: meu.saldo };
	const { maiorAposta, teto } = mesa;
	const aumentar = limitesDoAumento(
		maiorAposta,
		teto,
		configuracao.valorMinimo,
	);
	const maximo = aumentar && previaAumentar(visao, aumentar.maximo);
	return {
		passar: maiorAposta === 0 ? semPagar : null,
		cobrir: maiorAposta > 0 ? previaAumentar(visao, maiorAposta) : null,
		aumentar,
		maximo: maximo && { ...maximo, allIn: maximo.saldo === 0 },
		sair: semPagar,
	};
}
