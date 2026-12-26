import { type LimitesDoAumento, limitesDoAumento } from "./apostas.ts";
import { type Aprimoramento, precoDe } from "./aprimoramentos.ts";
import { type ImpedimentoDaCompra, impedimentoDaCompra } from "./compras.ts";
import type { Configuracao } from "./configuracao.ts";
import type { CompraRevelada, IdJogador } from "./estado.ts";
import {
	fecharRodada,
	type Pagamentos,
	pagamentosDaVitoria,
	soDevolucoes,
	totalDe,
} from "./liquidacao.ts";
import { aprimoramentosAtivos } from "./personalizados.ts";
import type { VisaoJogador, VisaoLugar } from "./visao.ts";
import {
	custoDaVotacao,
	type ImpedimentoDaVotacao,
	impedimentoDaVotacao,
} from "./votacao.ts";

/*
 * As pré-visualizações do modal de confirmação (CONF-03): funções puras
 * sobre a visão, que é tudo o que o cliente tem. Só mostram; quem decide é
 * o servidor (ARQ-02). Até a revelação, o saldo dos outros é o que quem vê
 * conhece, sem as compras secretas.
 */

export type SaldoPrevisto = { id: IdJogador; saldo: number };

/** O que as prévias da mesa leem da visão. */
type VisaoDaMesa = Pick<VisaoJogador, "eu" | "mesa" | "configuracao">;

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

/** Um aprimoramento da fase de compras, com o que ele faz com o saldo. */
export type OpcaoDeCompra = {
	aprimoramento: Aprimoramento;
	preco: number;
	/** O saldo depois da compra; só vale sem impedimento. */
	saldo: number;
	/** Por que quem vê não pode comprar, ou null se pode (APR-18). */
	impedimento: ImpedimentoDaCompra | null;
};

export type PreviaDasCompras = {
	/** Todos os aprimoramentos ativos, na ordem da sala (APR-15). */
	opcoes: OpcaoDeCompra[];
	/** Quem pode ser o alvo dos de "um jogador", na ordem da mesa (APR-16). */
	alvos: IdJogador[];
};

/**
 * O que quem vê pode escolher na fase de compras; null se a escolha não cabe a
 * ele: fora da fase, já feita ou fora da partida.
 */
export function previaDasCompras({
	eu,
	mesa,
	configuracao,
}: Pick<
	VisaoJogador,
	"eu" | "mesa" | "configuracao"
>): PreviaDasCompras | null {
	const meu = mesa?.lugares.find(({ id }) => id === eu);
	if (
		mesa === null ||
		mesa.compras === null ||
		meu?.situacao !== "ATIVO" ||
		mesa.compras.escolheram.includes(meu.id)
	) {
		return null;
	}
	const { valorMinimo } = configuracao;
	return {
		opcoes: aprimoramentosAtivos(configuracao).map((aprimoramento) => {
			const preco = precoDe(aprimoramento, valorMinimo);
			return {
				aprimoramento,
				preco,
				saldo: meu.saldo - preco,
				impedimento: impedimentoDaCompra(meu.saldo, aprimoramento, valorMinimo),
			};
		}),
		alvos: mesa.lugares
			.filter(({ id, situacao }) => id !== eu && situacao !== "ELIMINADO")
			.map(({ id }) => id),
	};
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

/**
 * As ações de quem vê, se for a vez dele nas apostas; senão, null. Com o turno
 * pausado por uma votação, também null (INA-02).
 */
export function acoesDeAposta(
	visao: Pick<VisaoJogador, "eu" | "mesa" | "fase" | "configuracao">,
): AcoesDeAposta | null {
	const { eu, mesa, fase, configuracao } = visao;
	if (fase !== "APOSTAS" || mesa === null || eu === null || mesa.vez !== eu) {
		return null;
	}
	const meu = mesa.lugares.find(({ id }) => id === eu);
	if (meu === undefined || mesa.votacao !== null) {
		return null;
	}
	const semPagar = { novoTotal: meu.aposta, paga: 0, saldo: meu.saldo };
	const { maiorAposta, teto } = mesa;
	const aumentar = mesa.aumentoBloqueado
		? null
		: limitesDoAumento(maiorAposta, teto, configuracao.valorMinimo);
	const maximo = aumentar && previaAumentar(visao, aumentar.maximo);
	return {
		passar: maiorAposta === 0 ? semPagar : null,
		cobrir: maiorAposta > 0 ? previaAumentar(visao, maiorAposta) : null,
		aumentar,
		maximo: maximo && { ...maximo, allIn: maximo.saldo === 0 },
		sair: { ...semPagar, ...previaSair(visao, meu) },
	};
}

function previaSair(
	visao: VisaoDaMesa,
	meu: VisaoLugar,
): Pick<PreviaDeSair, "saldo" | "vencedor" | "eliminado"> {
	const { saldos, vencedor } = previaDaSaida(visao, {
		...meu,
		situacao: "SAIU",
	});
	const depois = saldos.find(({ id }) => id === meu.id);
	return {
		saldo: depois?.saldo ?? meu.saldo,
		vencedor,
		eliminado: depois?.eliminado ?? false,
	};
}

/** O que abrir uma votação faz com o dinheiro de quem a abre (INA-02). */
export type PreviaDaVotacao = {
	/** O jogador da vez, contra quem ela seria. */
	alvo: IdJogador;
	custo: number;
	/** O saldo depois de pagar o custo; só vale sem impedimento. */
	saldo: number;
	/** Por que quem vê não pode abrir agora, ou null se pode. */
	impedimento: ImpedimentoDaVotacao | null;
};

/**
 * A prévia de abrir uma votação contra o jogador da vez, ou null se ela não
 * cabe a quem vê: fora das apostas, na própria vez ou fora da partida.
 */
export function previaAbrirVotacao({
	eu,
	mesa,
	fase,
	configuracao,
}: Pick<
	VisaoJogador,
	"eu" | "mesa" | "fase" | "configuracao"
>): PreviaDaVotacao | null {
	const meu = mesa?.lugares.find(({ id }) => id === eu);
	if (
		fase !== "APOSTAS" ||
		mesa === null ||
		mesa.vez === null ||
		mesa.vez === eu ||
		meu === undefined ||
		meu.situacao === "ELIMINADO"
	) {
		return null;
	}
	const custo = custoDaVotacao(configuracao);
	return {
		alvo: mesa.vez,
		custo,
		saldo: meu.saldo - custo,
		impedimento: impedimentoDaVotacao(mesa, meu, custo),
	};
}

/** Como fica cada um depois da liquidação. */
export type SaldoDaLiquidacao = SaldoPrevisto & {
	/**
	 * Quanto recebe: a parte do pote, o seguro e o bônus ou, na anulação, a
	 * devolução.
	 */
	recebe: number;
	/** Fica abaixo do valor mínimo e sai da partida (ELI-01). */
	eliminado: boolean;
	/** A partida acaba, e ele vence, sozinho ou com outros (ELI-08). */
	vence: boolean;
};

/**
 * O saldo de cada um depois de declarar estes vencedores (VEN-02, VEN-04).
 * Se a partida continua, já com o ante da próxima rodada pago, que é cobrado
 * no mesmo comando. Conta os seguros e os bônus já revelados (EFE-01, EFE-02).
 */
export function previaDeclararVencedores(
	visao: VisaoDaMesa,
	vencedores: readonly IdJogador[],
): SaldoDaLiquidacao[] {
	return vencedores.length === 0
		? []
		: previaDaLiquidacao(visao, pagamentosPrevistos(visao, vencedores));
}

/**
 * As compras que quem vê conhece: todas depois da revelação e, antes dela, só
 * a dele, como se ninguém a tivesse sabotado (CONF-03, EFE-09).
 */
function comprasConhecidas({ eu, mesa }: VisaoDaMesa): CompraRevelada[] {
	if (mesa?.comprasReveladas) {
		return mesa.comprasReveladas;
	}
	return mesa?.minhaCompra && eu !== null
		? [
				{
					...mesa.minhaCompra,
					comprador: eu,
					situacao: "VALE",
					atingidos: [eu],
				},
			]
		: [];
}

/** O que cada um recebe se estes vencerem a rodada (APR-13). */
export function pagamentosPrevistos(
	visao: VisaoDaMesa,
	vencedores: readonly IdJogador[],
): Pagamentos {
	const { mesa, configuracao } = visao;
	if (mesa === null) {
		return soDevolucoes([]);
	}
	const { pote, ordem, lugares } = mesa;
	return pagamentosDaVitoria(
		configuracao,
		{
			pote,
			ordem,
			perdedores: lugares
				.filter(
					({ id, situacao }) =>
						situacao === "ATIVO" &&
						ordem.includes(id) &&
						!vencedores.includes(id),
				)
				.map(({ id, aposta }) => ({
					id,
					valor: configuracao.valorMinimo + aposta,
				})),
		},
		vencedores,
		comprasConhecidas(visao),
	);
}

/** O saldo de cada um depois de anular a rodada (VEN-06), como acima. */
export function previaAnularRodada(visao: VisaoDaMesa): SaldoDaLiquidacao[] {
	return previaDaLiquidacao(visao, devolucoes(visao));
}

/** O ante e a aposta de cada um que pagou a rodada (VEN-06). */
function devolucoes({ mesa, configuracao }: VisaoDaMesa): Pagamentos {
	return soDevolucoes(
		(mesa?.lugares ?? [])
			.filter(({ id }) => mesa?.ordem.includes(id))
			.map(({ id, aposta }) => ({
				id,
				valor: configuracao.valorMinimo + aposta,
			})),
	);
}

/**
 * O saldo de cada um depois de declarar o vencedor da partida: a rodada é
 * anulada antes, e não há próximo ante (ELI-07).
 */
export function previaDeclararVencedorDaPartida(
	visao: VisaoDaMesa,
	vencedor: IdJogador,
): SaldoDaLiquidacao[] {
	return previaDaLiquidacao(visao, devolucoes(visao), vencedor);
}

/** O que acontece quando alguém deixa a rodada (APO-09). */
export type PreviaDaSaida = {
	/** O saldo de cada um que continua na sala. */
	saldos: SaldoDaLiquidacao[];
	/** Quem vence a rodada na hora, por ser o único que resta. */
	vencedor: IdJogador | null;
};

/** A prévia de eliminar um jogador: o saldo dele sai do jogo (ELI-06). */
export function previaEliminar(
	visao: VisaoDaMesa,
	jogador: IdJogador,
): PreviaDaSaida {
	const lugar = visao.mesa?.lugares.find(({ id }) => id === jogador);
	return previaDaSaida(
		visao,
		lugar && { ...lugar, saldo: 0, situacao: "ELIMINADO" },
	);
}

/** A prévia de alguém deixar a sala, sem ele na lista (INA-04, SALA-16). */
export function previaRemover(
	visao: VisaoDaMesa,
	jogador: IdJogador,
): PreviaDaSaida {
	const { saldos, vencedor } = previaEliminar(visao, jogador);
	return { saldos: saldos.filter(({ id }) => id !== jogador), vencedor };
}

/** A mesa com o lugar de quem saiu já mudado, e a rodada fechada se acabou. */
function previaDaSaida(
	visao: VisaoDaMesa,
	quemSaiu: VisaoLugar | undefined,
): PreviaDaSaida {
	if (visao.mesa === null) {
		return { saldos: [], vencedor: null };
	}
	const lugares = visao.mesa.lugares.map((lugar) =>
		lugar.id === quemSaiu?.id ? quemSaiu : lugar,
	);
	const [ativo, ...outros] = lugares.filter(
		({ id, situacao }) =>
			situacao === "ATIVO" && visao.mesa?.ordem.includes(id),
	);
	if (ativo !== undefined && outros.length === 0) {
		const depois = { ...visao, mesa: { ...visao.mesa, lugares } };
		return {
			saldos: previaDeclararVencedores(depois, [ativo.id]),
			vencedor: ativo.id,
		};
	}
	return {
		saldos: lugares.map(({ id, saldo }) => ({
			id,
			saldo,
			recebe: 0,
			eliminado: false,
			vence: false,
		})),
		vencedor: null,
	};
}

function previaDaLiquidacao(
	{ mesa, configuracao }: VisaoDaMesa,
	pagamentos: Pagamentos,
	vencedorDaPartida?: IdJogador,
): SaldoDaLiquidacao[] {
	if (mesa === null) {
		return [];
	}
	const { valorMinimo } = configuracao;
	const { saldos, eliminados, vencedores, proximaOrdem } = fecharRodada(
		{
			lugares: mesa.lugares.map(({ id, saldo, situacao }) => ({
				id,
				saldo,
				eliminado: situacao === "ELIMINADO",
			})),
			ordem: mesa.ordem,
			valorMinimo,
		},
		pagamentos,
		vencedorDaPartida,
	);
	return saldos.map(({ id, saldo }) => ({
		id,
		saldo: proximaOrdem.includes(id) ? saldo - valorMinimo : saldo,
		recebe: totalDe(pagamentos, id),
		eliminado: eliminados.includes(id),
		vence: vencedores.includes(id),
	}));
}
