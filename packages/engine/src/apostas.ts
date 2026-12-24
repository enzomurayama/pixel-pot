import type { Comando } from "./comandos.ts";
import type { CodigoErro } from "./erros.ts";
import type { Estado, IdJogador } from "./estado.ts";
import {
	comParticipante,
	type EstadoEmPartida,
	maiorApostaDa,
	passarAVez,
	sairDaRodada,
} from "./mesa.ts";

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

/** As ações da vez na fase de apostas (APO-03), em turnos (APO-02). */
export function agir(
	estado: Estado,
	comando: ComandoDeAposta,
): Estado | CodigoErro {
	if (estado.fase !== "APOSTAS" || !emPartida(estado)) {
		return "FORA_DA_FASE";
	}
	const { rodada } = estado.mesa;
	const { idJogador } = comando;
	if (rodada.vez !== idJogador) {
		return "NAO_E_SUA_VEZ";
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
				? apostar(estado, idJogador, 0)
				: "ACAO_INDISPONIVEL";
		case "COBRIR":
			return maiorAposta > 0
				? apostar(estado, idJogador, maiorAposta)
				: "ACAO_INDISPONIVEL";
		case "AUMENTAR":
			if (limites === null) {
				return "ACAO_INDISPONIVEL";
			}
			return Number.isInteger(comando.novoTotal) &&
				comando.novoTotal >= limites.minimo &&
				comando.novoTotal <= limites.maximo
				? aumentar(estado, idJogador, comando.novoTotal)
				: "AUMENTO_INVALIDO";
		case "MAXIMO":
			return limites === null
				? "ACAO_INDISPONIVEL"
				: aumentar(estado, idJogador, limites.maximo);
		case "SAIR":
			return sairDaRodada(estado, idJogador);
	}
}

function emPartida(estado: Estado): estado is EstadoEmPartida {
	return estado.mesa !== null;
}

/** Leva a aposta do jogador ao novo total, cobra a diferença e passa a vez. */
function apostar(
	estado: EstadoEmPartida,
	idJogador: IdJogador,
	novoTotal: number,
): EstadoEmPartida {
	const { lugares, rodada } = estado.mesa;
	const antes = rodada.participantes.find(({ id }) => id === idJogador);
	const paga = novoTotal - (antes?.aposta ?? 0);
	return passarAVez(
		{
			...estado,
			mesa: {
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
	);
}

/** Um aumento reabre a vez de quem já tinha agido (APO-06). */
function aumentar(
	estado: EstadoEmPartida,
	idJogador: IdJogador,
	novoTotal: number,
): EstadoEmPartida {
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
	);
}
