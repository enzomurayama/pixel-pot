import type { Comando, Contexto } from "./comandos.ts";
import type { CodigoErro } from "./erros.ts";
import type { Estado, IdJogador } from "./estado.ts";
import { type EstadoEmRodada, emRodada } from "./mesa.ts";
import type { Prazo } from "./prazos.ts";

/*
 * A presença (ARQ-09): quem está conectado vem do contexto de cada comando. O
 * estado guarda o que o servidor notou por último, e o que isso muda: o prazo
 * do turno (INA-05) e a ausência do líder (LID-02).
 */

/** INA-05: o máximo que resta do turno de quem está desconectado, em ms. */
const TURNO_DESCONECTADO = 10_000;

/** LID-02: quanto o líder fica offline até poder ser substituído, em ms. */
export const AUSENCIA_DO_LIDER = 120_000;

/** ARQ-09: de quanto em quanto tempo a presença é verificada, em ms. */
const INTERVALO_VERIFICACAO = 30_000;

/**
 * Atualiza a presença depois de um comando; `antes` é o estado de antes dele. O
 * prazo do turno vem depois, no `comPrazoDaPresenca`.
 */
export function comPresenca(
	antes: Estado,
	estado: Estado,
	{ agora, conectados: comConexao }: Contexto,
): Estado {
	// Os visitantes também têm conexão, e só conta quem tem assento.
	const conectados = estado.jogadores
		.map(({ id }) => id)
		.filter((id) => comConexao.includes(id));
	return {
		...estado,
		conectados,
		ausenciaDoLider: ausenciaDoLider(antes, estado, conectados, agora),
		verificacao: conectados.length > 0 ? agora + INTERVALO_VERIFICACAO : null,
	};
}

function ausenciaDoLider(
	antes: Estado,
	{ idLider, ausenciaDoLider: atual }: Estado,
	conectados: readonly IdJogador[],
	agora: number,
): Estado["ausenciaDoLider"] {
	if (idLider === null || conectados.includes(idLider)) {
		return null;
	}
	// A ausência de um líder não passa para o seguinte.
	const dele = antes.idLider === idLider ? atual : null;
	return dele ?? { desde: agora, liberada: false };
}

/**
 * INA-05: quem está desconectado tem no máximo mais 10 s, e quem volta antes
 * de eles acabarem recupera o prazo original.
 */
export function comPrazoDaPresenca(estado: Estado, agora: number): Estado {
	if (!emRodada(estado)) {
		return estado;
	}
	const { vez, prazo, prazoOriginal } = estado.mesa.rodada;
	// Com uma votação aberta, o turno está pausado; ela o devolve ao acabar.
	if (vez === null || prazo === null || agora >= prazo) {
		return estado;
	}
	return comPrazo(
		estado,
		estado.conectados.includes(vez)
			? prazoOriginal
			: Math.min(prazo, agora + TURNO_DESCONECTADO),
	);
}

function comPrazo(estado: EstadoEmRodada, prazo: number | null): Estado {
	const { mesa } = estado;
	return { ...estado, mesa: { ...mesa, rodada: { ...mesa.rodada, prazo } } };
}

/**
 * Se o comando só mexe na presença, e não no jogo: por isso não sobe a versao,
 * e os modais abertos continuam valendo (CONF-04).
 */
export function soPresenca(
	estado: Estado,
	{ tipo }: Comando,
	contexto: Contexto,
): boolean {
	return (
		tipo === "VERIFICAR_PRESENCA" ||
		tipo === "LIDER_OFFLINE" ||
		(tipo === "TEMPO_ESGOTADO" && devolverTurno(estado, contexto) !== null)
	);
}

/** LID-02: o líder está offline há 2 min, e outro pode assumir. */
export function liberarLideranca(
	estado: Estado,
	{ agora }: Contexto,
): Estado | CodigoErro {
	const { ausenciaDoLider: ausencia } = estado;
	return ausencia !== null && agora >= ausencia.desde + AUSENCIA_DO_LIDER
		? { ...estado, ausenciaDoLider: { ...ausencia, liberada: true } }
		: "PRAZO_ABERTO";
}

/**
 * INA-05: os 10 s acabaram, mas quem tem a vez já voltou, e o servidor só está
 * notando agora: o turno dele continua, com o prazo original. Null se não é o
 * caso, e o tempo acabou mesmo.
 */
export function devolverTurno(
	estado: Estado,
	{ agora, conectados }: Contexto,
): Estado | null {
	if (!emRodada(estado)) {
		return null;
	}
	const { vez, prazo, prazoOriginal } = estado.mesa.rodada;
	const voltou =
		vez !== null &&
		conectados.includes(vez) &&
		!estado.conectados.includes(vez);
	return voltou &&
		prazo !== null &&
		agora >= prazo &&
		prazoOriginal !== null &&
		agora < prazoOriginal
		? comPrazo(estado, prazoOriginal)
		: null;
}

/** Se a presença mudou alguma coisa além do horário da próxima verificação. */
export function presencaMudou(antes: Estado, depois: Estado): boolean {
	const relevante = ({ conectados, ausenciaDoLider, mesa }: Estado) =>
		JSON.stringify([conectados, ausenciaDoLider, mesa?.rodada?.prazo]);
	return relevante(antes) !== relevante(depois);
}

/**
 * LID-02: o primeiro que confirmar vira o líder, também se já foi eliminado.
 * O líder que acabou de voltar continua líder, mesmo que ninguém ainda tenha
 * notado.
 */
export function assumirLideranca(
	estado: Estado,
	{ idJogador }: Extract<Comando, { tipo: "ASSUMIR_LIDERANCA" }>,
	{ conectados }: Contexto,
): Estado | CodigoErro {
	const { jogadores, idLider, ausenciaDoLider } = estado;
	if (!jogadores.some(({ id }) => id === idJogador)) {
		return "JOGADOR_FORA_DA_SALA";
	}
	return idLider !== null &&
		ausenciaDoLider?.liberada &&
		!conectados.includes(idLider) &&
		idLider !== idJogador
		? { ...estado, idLider: idJogador }
		: "LIDER_PRESENTE";
}

/** Os prazos da presença, cada um com o comando do sistema que ele gera. */
export function prazosDaPresenca({
	ausenciaDoLider,
	verificacao,
}: Estado): Prazo[] {
	return [
		...(ausenciaDoLider !== null && !ausenciaDoLider.liberada
			? [
					{
						horario: ausenciaDoLider.desde + AUSENCIA_DO_LIDER,
						tipo: "LIDER_OFFLINE" as const,
					},
				]
			: []),
		...(verificacao !== null
			? [{ horario: verificacao, tipo: "VERIFICAR_PRESENCA" as const }]
			: []),
	];
}
