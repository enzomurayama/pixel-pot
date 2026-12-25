import { OFFLINE_DEPOIS } from "@pixel-pot/engine";

/** De quanto em quanto tempo o app dá sinal de vida, em ms (ARQ-09). */
export const INTERVALO_PING = 12_000;

/**
 * O que fazer a cada batida. Sem resposta há mais de 30 s, a conexão pode
 * estar morta, e o servidor conta a pessoa como offline: uma conexão nova
 * avisa na hora que ela voltou, e um ping, que não o acorda, não. Com a página
 * escondida, espera ela voltar: o navegador atrasa os relógios, e a pessoa
 * ficaria indo e vindo.
 */
export function batida({
	agora,
	ultimoSinal,
	offline,
	escondida,
}: {
	agora: number;
	/** O envio do último ping respondido ou, antes dele, a abertura. */
	ultimoSinal: number;
	/** O servidor já disse que quem olha está offline. */
	offline: boolean;
	escondida: boolean;
}): "ping" | "reconectar" | "nada" {
	if (!offline && agora - ultimoSinal <= OFFLINE_DEPOIS) {
		return "ping";
	}
	return escondida ? "nada" : "reconectar";
}
