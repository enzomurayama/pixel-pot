import type { Comando } from "./comandos.ts";
import type { CodigoErro } from "./erros.ts";
import {
	type Estado,
	type IdJogador,
	MAXIMO_JOGADORES,
	TAMANHO_MAXIMO_APELIDO,
} from "./estado.ts";

type ResultadoLobby = Estado | CodigoErro;

/**
 * O apelido é guardado e comparado na forma NFC do Unicode, para que o mesmo
 * texto digitado em teclados diferentes conte como o mesmo apelido.
 */
function normalizar(apelido: string): string {
	return apelido.normalize("NFC");
}

/** SALA-02: de 1 a 16 caracteres, sem espaços no começo nem no fim. */
export function apelidoValido(apelido: string): boolean {
	const tamanho = Array.from(apelido).length;
	return (
		tamanho >= 1 &&
		tamanho <= TAMANHO_MAXIMO_APELIDO &&
		apelido.trim() === apelido
	);
}

/** SALA-02: único na sala, sem diferenciar maiúsculas de minúsculas. */
function apelidoEmUso(
	estado: Estado,
	apelido: string,
	ignorar?: IdJogador,
): boolean {
	const procurado = normalizar(apelido).toLowerCase();
	return estado.jogadores.some(
		(jogador) =>
			jogador.id !== ignorar &&
			normalizar(jogador.apelido).toLowerCase() === procurado,
	);
}

export function entrar(
	estado: Estado,
	comando: Extract<Comando, { tipo: "ENTRAR" }>,
): ResultadoLobby {
	if (estado.jogadores.some((jogador) => jogador.id === comando.idJogador)) {
		return "JOGADOR_JA_SENTADO";
	}
	if (estado.jogadores.length >= MAXIMO_JOGADORES) {
		return "SALA_CHEIA";
	}
	const apelido = normalizar(comando.apelido);
	if (!apelidoValido(apelido)) {
		return "APELIDO_INVALIDO";
	}
	if (apelidoEmUso(estado, apelido)) {
		return "APELIDO_EM_USO";
	}
	return {
		...estado,
		jogadores: [...estado.jogadores, { id: comando.idJogador, apelido }],
		// SALA-01: o primeiro a entrar é quem criou a sala e vira o líder.
		idLider: estado.idLider ?? comando.idJogador,
	};
}

export function trocarApelido(
	estado: Estado,
	comando: Extract<Comando, { tipo: "TROCAR_APELIDO" }>,
): ResultadoLobby {
	if (!estado.jogadores.some((jogador) => jogador.id === comando.idJogador)) {
		return "JOGADOR_INEXISTENTE";
	}
	const apelido = normalizar(comando.apelido);
	if (!apelidoValido(apelido)) {
		return "APELIDO_INVALIDO";
	}
	if (apelidoEmUso(estado, apelido, comando.idJogador)) {
		return "APELIDO_EM_USO";
	}
	return {
		...estado,
		jogadores: estado.jogadores.map((jogador) =>
			jogador.id === comando.idJogador ? { ...jogador, apelido } : jogador,
		),
	};
}
