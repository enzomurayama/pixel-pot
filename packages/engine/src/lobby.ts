import type { Comando } from "./comandos.ts";
import type { CodigoErro } from "./erros.ts";
import {
	type Estado,
	type IdJogador,
	MAXIMO_JOGADORES,
	TAMANHO_MAXIMO_APELIDO,
} from "./estado.ts";

type ResultadoLobby = Estado | CodigoErro;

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
	const procurado = apelido.toLowerCase();
	return estado.jogadores.some(
		(jogador) =>
			jogador.id !== ignorar && jogador.apelido.toLowerCase() === procurado,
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
	if (!apelidoValido(comando.apelido)) {
		return "APELIDO_INVALIDO";
	}
	if (apelidoEmUso(estado, comando.apelido)) {
		return "APELIDO_EM_USO";
	}
	return {
		...estado,
		jogadores: [
			...estado.jogadores,
			{ id: comando.idJogador, apelido: comando.apelido },
		],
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
	if (!apelidoValido(comando.apelido)) {
		return "APELIDO_INVALIDO";
	}
	if (apelidoEmUso(estado, comando.apelido, comando.idJogador)) {
		return "APELIDO_EM_USO";
	}
	return {
		...estado,
		jogadores: estado.jogadores.map((jogador) =>
			jogador.id === comando.idJogador
				? { ...jogador, apelido: comando.apelido }
				: jogador,
		),
	};
}
