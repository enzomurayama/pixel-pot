import type { Estado, IdJogador, Rodada } from "./estado.ts";
import { pagarPote } from "./liquidacao.ts";
import {
	ativosDa,
	comParticipante,
	comVotacaoEncerrada,
	type EstadoEmRodada,
} from "./mesa.ts";
import { prazoDoTurno } from "./prazos.ts";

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
 * precisa agir, com um prazo novo, ou, se todos os ativos já igualaram a maior
 * aposta, fecha a fase de apostas (APO-06, APO-10, INA-01). Uma votação ainda
 * aberta contra ele é cancelada (INA-02).
 */
export function passarAVez(
	estado: EstadoEmRodada,
	quemAgiu: IdJogador,
	agora: number,
): EstadoEmRodada {
	const mesa = comVotacaoEncerrada(estado.mesa, "CANCELADA");
	const { rodada } = mesa;
	const vez = proximoAAgir(rodada, quemAgiu);
	const prazo = vez === null ? null : prazoDoTurno(estado.configuracao, agora);
	return {
		...estado,
		fase: vez === null ? "AGUARDANDO_RODADA_REAL" : estado.fase,
		mesa: {
			...mesa,
			rodada: {
				...rodada,
				vez,
				prazo,
				prazoOriginal: prazo,
				votacaoFeita: false,
			},
		},
	};
}

/**
 * Tira um jogador da rodada, por qualquer motivo: o que ele pôs no pote fica
 * no pote (APO-11). Se for a vez dele, ela passa adiante; se sobrar um só
 * ativo, ele vence na hora, sem rodada real (APO-09).
 */
export function sairDaRodada(
	estado: EstadoEmRodada,
	id: IdJogador,
	agora: number,
): Estado {
	const rodada = comParticipante(estado.mesa.rodada, id, (participante) => ({
		...participante,
		saiu: true,
	}));
	const depois = { ...estado, mesa: { ...estado.mesa, rodada } };
	const [ativo, ...outros] = ativosDa(rodada);
	if (ativo !== undefined && outros.length === 0) {
		return pagarPote(depois, "VITORIA_AUTOMATICA", [ativo.id], agora);
	}
	return rodada.vez === id ? passarAVez(depois, id, agora) : depois;
}
