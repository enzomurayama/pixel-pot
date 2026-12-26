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

type ResultadoLobby = Estado | CodigoErro;

/**
 * O apelido é guardado e comparado na forma NFC do Unicode, para que o mesmo
 * texto digitado em teclados diferentes conte como o mesmo apelido.
 */
function normalizar(apelido: string): string {
	return apelido.normalize("NFC");
}

/**
 * O que ocupa um caractere e não aparece na tela: controles, quebras de linha,
 * marcas de direção, espaços sem largura e os dois sinais vazios, do coreano
 * e do braille.
 */
const INVISIVEL =
	/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800]/u;
const INVISIVEIS = new RegExp(INVISIVEL, "gu");

/**
 * Um emoji com o que o completa: o tom de pele, a variação e a junção. As
 * teclas (1️⃣) e as bandeiras da Inglaterra, da Escócia e do País de Gales, que
 * têm letras escondidas, são casos à parte.
 */
const EMOJI =
	/[0-9#*]\ufe0f?\u20e3|\u{1f3f4}\u{e0067}\u{e0062}(?:\u{e0065}\u{e006e}\u{e0067}|\u{e0073}\u{e0063}\u{e0074}|\u{e0077}\u{e006c}\u{e0073})\u{e007f}|\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|\ufe0e|\ufe0f|\u200d)*/gu;

/**
 * SALA-02: de 1 a 12 caracteres, sem espaços no começo nem no fim, e sem
 * caracteres invisíveis, a não ser os que fazem parte de um emoji.
 */
export function apelidoValido(apelido: string): boolean {
	const tamanho = Array.from(apelido).length;
	return (
		tamanho >= 1 &&
		tamanho <= TAMANHO_MAXIMO_APELIDO &&
		apelido.trim() === apelido &&
		!INVISIVEL.test(apelido.replace(EMOJI, ""))
	);
}

/**
 * O que se vê de um apelido, para comparar dois: sem os invisíveis e com os
 * espaços seguidos como um só, que é como a tela os mostra.
 */
function naTela(apelido: string): string {
	return normalizar(apelido)
		.replace(INVISIVEIS, "")
		.replace(/\s+/gu, " ")
		.toLowerCase();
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
