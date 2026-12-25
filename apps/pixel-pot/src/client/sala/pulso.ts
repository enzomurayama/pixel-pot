import { OFFLINE_DEPOIS } from "@pixel-pot/engine";

/** De quanto em quanto tempo o app dá sinal de vida, em ms (ARQ-09). */
export const INTERVALO_PING = 12_000;

/**
 * O que fazer a cada batida. Sem resposta há mais de 30 s, a conexão pode
 * estar morta, e o servidor já conta a pessoa como offline: uma conexão nova
 * avisa na hora que ela voltou. Com a página escondida, espera ela voltar: o
 * navegador atrasa os relógios, e a pessoa ficaria indo e vindo.
 */
export function batida(
	agora: number,
	/** O horário da última resposta ou, antes dela, o da abertura. */
	ultimaResposta: number,
	escondida: boolean,
): "ping" | "reconectar" | "nada" {
	if (agora - ultimaResposta <= OFFLINE_DEPOIS) {
		return "ping";
	}
	return escondida ? "nada" : "reconectar";
}
