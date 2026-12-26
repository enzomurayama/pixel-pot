import type { Comando, Contexto } from "./comandos.ts";
import { esquemaConfiguracao } from "./configuracao.ts";
import { CORES_FICHA, type CorFicha } from "./cores.ts";
import type { CodigoErro } from "./erros.ts";
import {
	type Estado,
	type IdJogador,
	MAXIMO_JOGADORES,
	TAMANHO_MAXIMO_APELIDO,
} from "./estado.ts";
import { novoSorteio } from "./sorteio.ts";
import { naTela, normalizar, textoValido } from "./texto.ts";

type ResultadoLobby = Estado | CodigoErro;

/** SALA-02: de 1 a 12 caracteres, com a limpeza de todo texto digitado. */
export function apelidoValido(apelido: string): boolean {
	return textoValido(apelido, TAMANHO_MAXIMO_APELIDO);
}

/**
 * SALA-02: único na sala, sem diferenciar maiúsculas de minúsculas nem o que
 * a tela não mostra.
 */
function apelidoEmUso(
	estado: Estado,
	apelido: string,
	ignorar?: IdJogador,
): boolean {
	const procurado = naTela(apelido);
	return estado.jogadores.some(
		(jogador) =>
			jogador.id !== ignorar && naTela(jogador.apelido) === procurado,
	);
}

/** VIS-07: sorteia uma das cores de ficha que ninguém tem na sala. */
function sortearCor(estado: Estado, contexto: Contexto): CorFicha | undefined {
	const usadas = new Set(estado.jogadores.map((jogador) => jogador.cor));
	const livres = CORES_FICHA.filter((cor) => !usadas.has(cor));
	return livres[novoSorteio(contexto.semente ?? 0).inteiro(livres.length)];
}

export function entrar(
	estado: Estado,
	comando: Extract<Comando, { tipo: "ENTRAR" }>,
	contexto: Contexto,
): ResultadoLobby {
	// SALA-07: a sala é travada durante a partida.
	if (estado.fase !== "LOBBY") {
		return "SALA_TRAVADA";
	}
	if (estado.jogadores.some((jogador) => jogador.id === comando.idJogador)) {
		return "JOGADOR_JA_SENTADO";
	}
	const cor = sortearCor(estado, contexto);
	if (estado.jogadores.length >= MAXIMO_JOGADORES || cor === undefined) {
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
		jogadores: [...estado.jogadores, { id: comando.idJogador, apelido, cor }],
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
	// SALA-02: o apelido não muda durante a partida.
	if (estado.fase !== "LOBBY") {
		return "FORA_DA_FASE";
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

/** SALA-04 a SALA-06 e SALA-15: o líder define a configuração no lobby. */
export function configurarSala(
	estado: Estado,
	comando: Extract<Comando, { tipo: "CONFIGURAR_SALA" }>,
): ResultadoLobby {
	if (comando.idJogador !== estado.idLider) {
		return "SO_O_LIDER";
	}
	if (estado.fase !== "LOBBY") {
		return "FORA_DA_FASE";
	}
	const configuracao = esquemaConfiguracao.safeParse(comando.configuracao);
	if (!configuracao.success) {
		return "CONFIGURACAO_INVALIDA";
	}
	return { ...estado, configuracao: configuracao.data };
}
