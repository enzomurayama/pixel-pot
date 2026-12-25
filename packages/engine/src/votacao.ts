import type { Comando, Contexto } from "./comandos.ts";
import type { Configuracao } from "./configuracao.ts";
import type { CodigoErro } from "./erros.ts";
import type { Estado, IdJogador, Votacao } from "./estado.ts";
import {
	comParticipante,
	comVotacaoEncerrada,
	type EstadoEmRodada,
	emRodada,
} from "./mesa.ts";
import { pesoDoVoto } from "./resolucao.ts";
import { sairDaRodada } from "./rodada.ts";

/*
 * A votação para tirar da rodada (INA-02): paga, contra o jogador da vez,
 * com o turno dele pausado até ela acabar.
 */

/** Quanto dura uma votação em que nem todos votam, em milissegundos. */
export const DURACAO_VOTACAO = 20_000;

/** SALA-10: o custo é guardado em múltiplos do valor mínimo. */
export function custoDaVotacao({
	valorMinimo,
	custoVotacao,
}: Configuracao): number {
	return valorMinimo * custoVotacao;
}

/** O que impede de abrir uma votação quem está na partida e não é o alvo. */
export type ImpedimentoDaVotacao = Extract<
	CodigoErro,
	"VOTACAO_ABERTA" | "VOTACAO_JA_FEITA" | "SALDO_NAO_COBRE_VOTACAO"
>;

/**
 * Por que não dá para abrir uma votação agora, ou null. É a mesma conta no
 * engine e na pré-visualização: o saldo, depois do custo, precisa cobrir o que
 * falta da aposta até o teto, também de quem já saiu da rodada.
 */
export function impedimentoDaVotacao(
	mesa: { votacao: unknown; votacaoFeita: boolean; teto: number },
	quemAbre: { saldo: number; aposta: number },
	custo: number,
): ImpedimentoDaVotacao | null {
	if (mesa.votacao !== null) {
		return "VOTACAO_ABERTA";
	}
	if (mesa.votacaoFeita) {
		return "VOTACAO_JA_FEITA";
	}
	return quemAbre.saldo - custo >= mesa.teto - quemAbre.aposta
		? null
		: "SALDO_NAO_COBRE_VOTACAO";
}

/** Abre a votação contra quem tem a vez: cobra o custo e pausa o turno. */
export function abrirVotacao(
	estado: Estado,
	{ idJogador }: Extract<Comando, { tipo: "ABRIR_VOTACAO" }>,
	{ agora, conectados }: Contexto,
): Estado | CodigoErro {
	if (estado.fase !== "APOSTAS" || !emRodada(estado)) {
		return "FORA_DA_FASE";
	}
	const { lugares, rodada } = estado.mesa;
	const { vez, prazo, prazoOriginal } = rodada;
	const quemAbre = lugares.find(
		({ id, eliminado }) => id === idJogador && !eliminado,
	);
	if (quemAbre === undefined) {
		return "JOGADOR_FORA_DA_PARTIDA";
	}
	if (vez === null || vez === idJogador) {
		return "ALVO_NAO_ABRE_VOTACAO";
	}
	const custo = custoDaVotacao(estado.configuracao);
	const aposta =
		rodada.participantes.find(({ id }) => id === idJogador)?.aposta ?? 0;
	const impedimento = impedimentoDaVotacao(
		rodada,
		{ saldo: quemAbre.saldo, aposta },
		custo,
	);
	if (impedimento !== null) {
		return impedimento;
	}
	// INA-01: o turno já acabou, mesmo que o alarme ainda não tenha disparado.
	if (prazo === null || agora >= prazo) {
		return "PRAZO_ESGOTADO";
	}
	const votacao: Votacao = {
		// Abrir sempre sobe a versão: o número não se repete na sala.
		id: estado.versao,
		alvo: vez,
		prazo: agora + DURACAO_VOTACAO,
		restante: prazo - agora,
		restanteOriginal: (prazoOriginal ?? prazo) - agora,
		eleitores: lugares
			.filter(
				({ id, eliminado }) =>
					!eliminado && (id === idJogador || conectados.includes(id)),
			)
			.map(({ id }) => ({
				id,
				voto: id === idJogador ? true : null,
				peso: pesoDoVoto(estado, id),
			})),
	};
	return apurarSeTodosVotaram(
		{
			...estado,
			mesa: {
				...estado.mesa,
				lugares: lugares.map((lugar) =>
					lugar.id === idJogador
						? { ...lugar, saldo: lugar.saldo - custo }
						: lugar,
				),
				rodada: {
					...rodada,
					prazo: null,
					prazoOriginal: null,
					votacao,
					votacaoFeita: true,
				},
			},
		},
		agora,
	);
}

/**
 * O voto de um eleitor, uma vez só (CONF-01). O que diz se ele chegou a tempo
 * é a votação, e não a versao do estado (CONF-04).
 */
export function votar(
	estado: Estado,
	comando: Extract<Comando, { tipo: "VOTAR" }>,
	{ agora }: Contexto,
): Estado | CodigoErro {
	if (!emRodada(estado)) {
		return "VOTACAO_ENCERRADA";
	}
	const { votacao } = estado.mesa.rodada;
	if (
		votacao === null ||
		votacao.id !== comando.votacao ||
		agora >= votacao.prazo
	) {
		return "VOTACAO_ENCERRADA";
	}
	const eleitor = votacao.eleitores.find(({ id }) => id === comando.idJogador);
	if (eleitor === undefined) {
		return "NAO_E_ELEITOR";
	}
	if (eleitor.voto !== null) {
		return "VOTO_JA_DADO";
	}
	const eleitores = votacao.eleitores.map((outro) =>
		outro === eleitor ? { ...outro, voto: comando.sim } : outro,
	);
	return apurarSeTodosVotaram(comEleitores(estado, votacao, eleitores), agora);
}

/** O tempo da votação acabou: quem não votou conta como "não". */
export function esgotarVotacao(
	estado: EstadoEmRodada,
	votacao: Votacao,
	agora: number,
): Estado | CodigoErro {
	return agora >= votacao.prazo
		? apurar(estado, votacao, agora)
		: "PRAZO_ABERTO";
}

/**
 * Quem deixa a sala ou a partida no meio da votação deixa de contar, com o
 * voto que tiver dado; se só faltava ele, ela acaba.
 */
export function tirarEleitor(
	estado: Estado,
	id: IdJogador,
	agora: number,
): Estado {
	if (!emRodada(estado) || estado.mesa.rodada.votacao === null) {
		return estado;
	}
	const { votacao } = estado.mesa.rodada;
	// Aos 20 s o resultado já estava decidido, mesmo com o alarme atrasado.
	if (agora >= votacao.prazo) {
		return apurar(estado, votacao, agora);
	}
	const eleitores = votacao.eleitores.filter((eleitor) => eleitor.id !== id);
	return apurarSeTodosVotaram(comEleitores(estado, votacao, eleitores), agora);
}

function comEleitores(
	estado: EstadoEmRodada,
	votacao: Votacao,
	eleitores: Votacao["eleitores"],
): EstadoEmRodada {
	const { mesa } = estado;
	return {
		...estado,
		mesa: {
			...mesa,
			rodada: { ...mesa.rodada, votacao: { ...votacao, eleitores } },
		},
	};
}

function apurarSeTodosVotaram(estado: EstadoEmRodada, agora: number): Estado {
	const { votacao } = estado.mesa.rodada;
	return votacao?.eleitores.every(({ voto }) => voto !== null)
		? apurar(estado, votacao, agora)
		: estado;
}

/**
 * Passa com mais da metade dos votos possíveis, e não só dos dados, cada um com
 * o seu peso (EFE-11). Se
 * passar, o alvo sai da rodada com as apostas de volta, sem o ante; se
 * falhar, o turno dele continua com o tempo que restava.
 */
function apurar(
	estado: EstadoEmRodada,
	{ alvo, eleitores, restante, restanteOriginal }: Votacao,
	agora: number,
): Estado {
	const total = (dos: Votacao["eleitores"]) =>
		dos.reduce((soma, { peso }) => soma + peso, 0);
	const sims = total(eleitores.filter(({ voto }) => voto === true));
	if (sims * 2 <= total(eleitores)) {
		const mesa = comVotacaoEncerrada(estado.mesa, "FALHOU");
		return {
			...estado,
			mesa: {
				...mesa,
				rodada: {
					...mesa.rodada,
					prazo: agora + restante,
					prazoOriginal: agora + restanteOriginal,
				},
			},
		};
	}
	const mesa = comVotacaoEncerrada(estado.mesa, "PASSOU");
	const aposta =
		mesa.rodada.participantes.find(({ id }) => id === alvo)?.aposta ?? 0;
	return sairDaRodada(
		{
			...estado,
			mesa: {
				...mesa,
				lugares: mesa.lugares.map((lugar) =>
					lugar.id === alvo ? { ...lugar, saldo: lugar.saldo + aposta } : lugar,
				),
				rodada: comParticipante(mesa.rodada, alvo, (participante) => ({
					...participante,
					aposta: 0,
				})),
			},
		},
		alvo,
		agora,
	);
}
