import type { Comando, Contexto } from "./comandos.ts";
import type { CodigoErro } from "./erros.ts";
import type { Estado, IdJogador } from "./estado.ts";
import {
	comParticipante,
	type EstadoEmRodada,
	emRodada,
	maiorApostaDa,
} from "./mesa.ts";
import { aumentoBloqueado } from "./resolucao.ts";
import { passarAVez, sairDaRodada } from "./rodada.ts";
import { esgotarVotacao } from "./votacao.ts";

export type LimitesDoAumento = { minimo: number; maximo: number };

/**
 * Os limites do novo total de um aumento (APO-12): pelo menos o valor mínimo
 * acima da maior aposta, até o teto (APO-07). Se falta menos que o mínimo
 * para o teto, o único aumento é até ele. Null se a maior aposta já é o teto:
 * ninguém mais aumenta (APO-10). Vale também para o máximo, que é o aumento
 * até o teto (APO-03).
 */
export function limitesDoAumento(
	maiorAposta: number,
	teto: number,
	valorMinimo: number,
): LimitesDoAumento | null {
	return maiorAposta < teto
		? { minimo: Math.min(maiorAposta + valorMinimo, teto), maximo: teto }
		: null;
}

type ComandoDeAposta = Extract<
	Comando,
	{ tipo: "PASSAR" | "COBRIR" | "AUMENTAR" | "MAXIMO" | "SAIR" }
>;

/**
 * As ações da vez na fase de apostas (APO-03), em turnos (APO-02). Depois do
 * prazo, nenhuma vale, mesmo que o TEMPO_ESGOTADO ainda não tenha chegado
 * (INA-01).
 */
export function agir(
	estado: Estado,
	comando: ComandoDeAposta,
	{ agora }: Contexto,
): Estado | CodigoErro {
	if (estado.fase !== "APOSTAS" || !emRodada(estado)) {
		return "FORA_DA_FASE";
	}
	const { rodada } = estado.mesa;
	const { idJogador } = comando;
	if (rodada.vez !== idJogador) {
		return "NAO_E_SUA_VEZ";
	}
	// INA-02: o alvo de uma votação não age até ela acabar.
	if (rodada.votacao !== null) {
		return "VOTACAO_ABERTA";
	}
	if (rodada.prazo !== null && agora >= rodada.prazo) {
		return "PRAZO_ESGOTADO";
	}
	if (
		(comando.tipo === "AUMENTAR" || comando.tipo === "MAXIMO") &&
		aumentoBloqueado(estado, idJogador)
	) {
		return "AUMENTO_BLOQUEADO";
	}
	const maiorAposta = maiorApostaDa(rodada);
	const limites = limitesDoAumento(
		maiorAposta,
		rodada.teto,
		estado.configuracao.valorMinimo,
	);
	switch (comando.tipo) {
		case "PASSAR":
			return maiorAposta === 0
				? apostar(estado, idJogador, 0, agora)
				: "ACAO_INDISPONIVEL";
		case "COBRIR":
			return maiorAposta > 0
				? apostar(estado, idJogador, maiorAposta, agora)
				: "ACAO_INDISPONIVEL";
		case "AUMENTAR":
			if (limites === null) {
				return "ACAO_INDISPONIVEL";
			}
			return Number.isInteger(comando.novoTotal) &&
				comando.novoTotal >= limites.minimo &&
				comando.novoTotal <= limites.maximo
				? aumentar(estado, idJogador, comando.novoTotal, agora)
				: "AUMENTO_INVALIDO";
		case "MAXIMO":
			return limites === null
				? "ACAO_INDISPONIVEL"
				: aumentar(estado, idJogador, limites.maximo, agora);
		case "SAIR":
			return sairDaRodada(estado, idJogador, agora);
	}
}

/**
 * INA-01: o tempo de quem tem a vez acabou, e ele sai da rodada. Com uma
 * votação aberta, o tempo que acabou é o dela (INA-02).
 */
export function esgotarTempo(
	estado: Estado,
	{ agora }: Contexto,
): Estado | CodigoErro {
	if (estado.fase !== "APOSTAS" || !emRodada(estado)) {
		return "FORA_DA_FASE";
	}
	const { vez, prazo, votacao } = estado.mesa.rodada;
	if (votacao !== null) {
		return esgotarVotacao(estado, votacao, agora);
	}
	return vez !== null && prazo !== null && agora >= prazo
		? sairDaRodada(estado, vez, agora)
		: "PRAZO_ABERTO";
}

/** Leva a aposta do jogador ao novo total, cobra a diferença e passa a vez. */
function apostar(
	estado: EstadoEmRodada,
	idJogador: IdJogador,
	novoTotal: number,
	agora: number,
): EstadoEmRodada {
	const { lugares, rodada } = estado.mesa;
	const antes = rodada.participantes.find(({ id }) => id === idJogador);
	const paga = novoTotal - (antes?.aposta ?? 0);
	return passarAVez(
		{
			...estado,
			mesa: {
				...estado.mesa,
				lugares: lugares.map((lugar) =>
					lugar.id === idJogador
						? { ...lugar, saldo: lugar.saldo - paga }
						: lugar,
				),
				rodada: comParticipante(rodada, idJogador, (participante) => ({
					...participante,
					aposta: novoTotal,
					agiu: true,
				})),
			},
		},
		idJogador,
		agora,
	);
}

/** Um aumento reabre a vez de quem já tinha agido (APO-06). */
function aumentar(
	estado: EstadoEmRodada,
	idJogador: IdJogador,
	novoTotal: number,
	agora: number,
): EstadoEmRodada {
	const { rodada } = estado.mesa;
	const reaberta = {
		...rodada,
		participantes: rodada.participantes.map((participante) => ({
			...participante,
			agiu: false,
		})),
	};
	return apostar(
		{ ...estado, mesa: { ...estado.mesa, rodada: reaberta } },
		idJogador,
		novoTotal,
		agora,
	);
}
