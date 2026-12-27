import {
	CODIGO_FECHAMENTO,
	OFFLINE_DEPOIS,
	VISITANTES_DEMAIS,
} from "@pixel-pot/engine";

/** De quanto em quanto tempo o app dá sinal de vida, em ms (ARQ-09). */
export const INTERVALO_PING = 12_000;

/** Quanto espera para voltar o visitante que não coube na sala, em ms. */
export const ESPERA_DO_VISITANTE = 60_000;

/**
 * Quanto espera entre as tentativas de reconectar, em ms. O turno de quem está
 * offline dura 10 s (INA-05), e o padrão do PartySocket chega a esperar isso
 * mesmo com a rede já de volta.
 */
export const ESPERA_PARA_RECONECTAR = {
	minReconnectionDelay: 1_000,
	maxReconnectionDelay: 2_000,
};

const codigosFinais = new Set<number>(Object.values(CODIGO_FECHAMENTO));

/**
 * Como voltar depois de a conexão fechar. Os códigos próprios do protocolo
 * encerram a sala: não há o que reconectar. O visitante que não coube espera,
 * porque cada volta tira outro, e eles ficariam se revezando sem parar; quem
 * tem um assento a recuperar volta logo (SALA-08).
 */
export function comoVoltar(
	codigo: number,
	pedeAssento: boolean,
): "logo" | "depois" | "nunca" {
	if (codigosFinais.has(codigo)) {
		return "nunca";
	}
	return codigo === VISITANTES_DEMAIS && !pedeAssento ? "depois" : "logo";
}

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
