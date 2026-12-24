import type { Configuracao } from "./configuracao.ts";
import type {
	Estado,
	IdJogador,
	Lugar,
	Mesa,
	Participante,
	Rodada,
} from "./estado.ts";

/** Um estado durante a partida: a mesa existe. */
export type EstadoEmPartida = Estado & { mesa: Mesa };

/** O pote: a soma dos antes e das apostas da rodada. */
export function poteDa(rodada: Rodada): number {
	return rodada.participantes.reduce(
		(soma, { ante, aposta }) => soma + ante + aposta,
		0,
	);
}

/** A maior aposta da rodada, também de quem já saiu; 0 se ninguém aumentou. */
export function maiorApostaDa({ participantes }: Rodada): number {
	return Math.max(0, ...participantes.map(({ aposta }) => aposta));
}

/** Os ativos na rodada: quem não saiu, na ordem de ação. */
export function ativosDa({ participantes }: Rodada): Participante[] {
	return participantes.filter(({ saiu }) => !saiu);
}

/**
 * O começo de toda rodada: cobra o ante de cada um da ordem (APO-11), zera
 * as apostas, calcula o teto (APO-07) e dá a vez ao primeiro (ORD-03). Quem
 * está na ordem sempre consegue pagar: o saldo inicial é maior que o valor
 * mínimo (SALA-05). Sem aprimoramentos ativos, a rodada começa direto nas
 * apostas (PERS-08).
 */
export function comecarRodada(
	lugares: readonly Lugar[],
	ordem: readonly IdJogador[],
	numero: number,
	{ valorMinimo }: Configuracao,
): Mesa {
	const pagos = lugares.map((lugar) =>
		ordem.includes(lugar.id)
			? { ...lugar, saldo: lugar.saldo - valorMinimo }
			: lugar,
	);
	return {
		lugares: pagos,
		rodada: {
			numero,
			participantes: ordem.map((id) => ({
				id,
				ante: valorMinimo,
				aposta: 0,
				saiu: false,
				agiu: false,
			})),
			// APO-07: a menor pilha entre os ativos, fixa durante a fase.
			teto: Math.min(
				...pagos.filter(({ id }) => ordem.includes(id)).map((l) => l.saldo),
			),
			vez: ordem[0] ?? null,
		},
	};
}

/** Muda um participante da rodada. */
export function comParticipante(
	rodada: Rodada,
	id: IdJogador,
	mudar: (participante: Participante) => Participante,
): Rodada {
	return {
		...rodada,
		participantes: rodada.participantes.map((participante) =>
			participante.id === id ? mudar(participante) : participante,
		),
	};
}

/** O próximo ativo que ainda precisa agir, na ordem a partir de `depoisDe`. */
function proximoAAgir(
	{ participantes }: Rodada,
	depoisDe: IdJogador,
): IdJogador | null {
	const inicio = participantes.findIndex(({ id }) => id === depoisDe) + 1;
	const daVez = [
		...participantes.slice(inicio),
		...participantes.slice(0, inicio),
	].find(({ saiu, agiu }) => !saiu && !agiu);
	return daVez?.id ?? null;
}

/**
 * Depois de uma ação de quem tinha a vez: passa a vez ao próximo que ainda
 * precisa agir ou, se todos os ativos já igualaram a maior aposta, fecha a
 * fase de apostas (APO-06, APO-10).
 */
export function passarAVez(
	estado: EstadoEmPartida,
	quemAgiu: IdJogador,
): EstadoEmPartida {
	const { rodada } = estado.mesa;
	const vez = proximoAAgir(rodada, quemAgiu);
	return {
		...estado,
		fase: vez === null ? "AGUARDANDO_RODADA_REAL" : estado.fase,
		mesa: { ...estado.mesa, rodada: { ...rodada, vez } },
	};
}

/**
 * Tira um jogador da rodada, por qualquer motivo: o que ele pôs no pote fica
 * no pote (APO-11). Se for a vez dele, ela passa adiante; se sobrar um só
 * ativo, a rodada vai para a liquidação (APO-09).
 */
export function sairDaRodada(
	estado: EstadoEmPartida,
	id: IdJogador,
): EstadoEmPartida {
	const rodada = comParticipante(estado.mesa.rodada, id, (participante) => ({
		...participante,
		saiu: true,
	}));
	const depois = { ...estado, mesa: { ...estado.mesa, rodada } };
	if (ativosDa(rodada).length === 1) {
		return {
			...depois,
			fase: "LIQUIDACAO",
			mesa: { ...depois.mesa, rodada: { ...rodada, vez: null } },
		};
	}
	return rodada.vez === id ? passarAVez(depois, id) : depois;
}
