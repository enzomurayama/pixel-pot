import { type LimitesDoAumento, limitesDoAumento } from "./apostas.ts";
import type { Configuracao } from "./configuracao.ts";
import type { IdJogador, Valor } from "./estado.ts";
import { dividirPote, fecharRodada } from "./liquidacao.ts";
import type { VisaoJogador, VisaoLugar } from "./visao.ts";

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
	sair: PreviaDeSair;
};

/**
 * O último a sair fecha a rodada no mesmo comando (APO-09): o saldo já é o de
 * depois da liquidação, com o ante da próxima rodada pago se ele continua.
 */
export type PreviaDeSair = PreviaDeAposta & {
	/** Quem vence na hora, por ser o único que resta. */
	vencedor: IdJogador | null;
	/** Fica abaixo do valor mínimo e sai da partida (ELI-01). */
	eliminado: boolean;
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
		sair: { ...semPagar, ...depoisDeSair(visao, meu) },
	};
}

function depoisDeSair(
	visao: Pick<VisaoJogador, "mesa" | "configuracao">,
	meu: VisaoLugar,
): Pick<PreviaDeSair, "saldo" | "vencedor" | "eliminado"> {
	const [outro, ...demais] = (visao.mesa?.lugares ?? []).filter(
		({ id, situacao }) => id !== meu.id && situacao === "ATIVO",
	);
	if (outro === undefined || demais.length > 0) {
		return { saldo: meu.saldo, vencedor: null, eliminado: false };
	}
	const depois = previaDeclararVencedores(visao, [outro.id]).find(
		({ id }) => id === meu.id,
	);
	return {
		saldo: depois?.saldo ?? meu.saldo,
		vencedor: outro.id,
		eliminado: depois?.eliminado ?? false,
	};
}

/** Como fica cada um depois da liquidação. */
export type SaldoDaLiquidacao = SaldoPrevisto & {
	/** Quanto recebe: a parte do pote ou, na anulação, a devolução. */
	recebe: number;
	/** Fica abaixo do valor mínimo e sai da partida (ELI-01). */
	eliminado: boolean;
};

/**
 * O saldo de cada um depois de declarar estes vencedores (VEN-02, VEN-04).
 * Se a partida continua, já com o ante da próxima rodada pago, que é cobrado
 * no mesmo comando.
 */
export function previaDeclararVencedores(
	visao: Pick<VisaoJogador, "mesa" | "configuracao">,
	vencedores: readonly IdJogador[],
): SaldoDaLiquidacao[] {
	const { mesa } = visao;
	return mesa === null || vencedores.length === 0
		? []
		: previaDaLiquidacao(visao, dividirPote(mesa.pote, vencedores, mesa.ordem));
}

/** O saldo de cada um depois de anular a rodada (VEN-06), como acima. */
export function previaAnularRodada(
	visao: Pick<VisaoJogador, "mesa" | "configuracao">,
): SaldoDaLiquidacao[] {
	const { mesa, configuracao } = visao;
	const apostas = (mesa?.lugares ?? []).filter(({ id }) =>
		mesa?.ordem.includes(id),
	);
	return previaDaLiquidacao(
		visao,
		apostas.map(({ id, aposta }) => ({
			id,
			valor: configuracao.valorMinimo + aposta,
		})),
	);
}

function previaDaLiquidacao(
	{ mesa, configuracao }: Pick<VisaoJogador, "mesa" | "configuracao">,
	recebidos: readonly Valor[],
): SaldoDaLiquidacao[] {
	if (mesa === null) {
		return [];
	}
	const { valorMinimo } = configuracao;
	const { saldos, eliminados, proximaOrdem } = fecharRodada(
		{
			lugares: mesa.lugares.map(({ id, saldo, situacao }) => ({
				id,
				saldo,
				eliminado: situacao === "ELIMINADO",
			})),
			ordem: mesa.ordem,
			valorMinimo,
		},
		recebidos,
	);
	return saldos.map(({ id, saldo }) => ({
		id,
		saldo: proximaOrdem.includes(id) ? saldo - valorMinimo : saldo,
		recebe: recebidos.find((recebido) => recebido.id === id)?.valor ?? 0,
		eliminado: eliminados.includes(id),
	}));
}
