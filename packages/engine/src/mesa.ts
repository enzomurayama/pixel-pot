import { aprimoramentosAtivos } from "./aprimoramentos.ts";
import type { Configuracao } from "./configuracao.ts";
import type {
	Estado,
	IdJogador,
	Lugar,
	Mesa,
	Participante,
	ResultadoVotacao,
	Rodada,
} from "./estado.ts";
import { prazoDoTurno } from "./prazos.ts";

/** Um estado com uma rodada em andamento: há mesa, e a partida não acabou. */
export type EstadoEmRodada = Estado & { mesa: Mesa & { rodada: Rodada } };

export function emRodada(estado: Estado): estado is EstadoEmRodada {
	return estado.mesa !== null && estado.mesa.rodada !== null;
}

/** O pote: a soma dos antes e das apostas da rodada. */
export function poteDa(rodada: Rodada): number {
	return rodada.participantes.reduce(
		(soma, { ante, aposta }) => soma + ante + aposta,
		0,
	);
}

/** A maior aposta da rodada, também de quem já saiu; 0 se ninguém aumentou. */
export function maiorApostaDa({ participantes }: Rodada): number {
	return Math.max(0, ...participantes.map(({ aposta }) => aposta));
}

/** Os ativos na rodada: quem não saiu, na ordem de ação. */
export function ativosDa({ participantes }: Rodada): Participante[] {
	return participantes.filter(({ saiu }) => !saiu);
}

/**
 * O começo de toda rodada: cobra o ante de cada um da ordem (APO-11), zera as
 * apostas e abre a fase de compras (APR-04) ou, sem aprimoramentos ativos, a
 * de apostas (PERS-08). Quem está na ordem sempre consegue pagar: o saldo
 * inicial é maior que o valor mínimo (SALA-05).
 */
export function comecarRodada(
	{ configuracao, versao }: Pick<Estado, "configuracao" | "versao">,
	lugares: readonly Lugar[],
	ordem: readonly IdJogador[],
	numero: number,
	agora: number,
): { fase: "COMPRAS" | "APOSTAS"; lugares: Lugar[]; rodada: Rodada } {
	const { valorMinimo } = configuracao;
	const pagos = lugares.map((lugar) =>
		ordem.includes(lugar.id)
			? { ...lugar, saldo: lugar.saldo - valorMinimo }
			: lugar,
	);
	const rodada: Rodada = {
		numero,
		participantes: ordem.map((id) => ({
			id,
			ante: valorMinimo,
			aposta: 0,
			saiu: false,
			agiu: false,
		})),
		compras: null,
		teto: 0,
		vez: null,
		prazo: null,
		prazoOriginal: null,
		votacao: null,
		votacaoFeita: false,
	};
	if (aprimoramentosAtivos(configuracao).length === 0) {
		return {
			fase: "APOSTAS",
			lugares: pagos,
			rodada: comApostasAbertas(rodada, pagos, configuracao, agora),
		};
	}
	return {
		fase: "COMPRAS",
		lugares: pagos,
		rodada: {
			...rodada,
			compras: {
				// Começar uma rodada sempre sobe a versão: o número não se repete.
				id: versao,
				prazo: prazoDoTurno(configuracao, agora),
				escolhas: [],
				resolvidas: null,
			},
		},
	};
}

/**
 * O começo das apostas: calcula o teto (APO-07) e dá a vez ao primeiro que
 * continua na rodada (ORD-03), com o tempo do turno contando (INA-01).
 */
export function comApostasAbertas(
	rodada: Rodada,
	lugares: readonly Lugar[],
	configuracao: Configuracao,
	agora: number,
): Rodada {
	const ativos = ativosDa(rodada).map(({ id }) => id);
	const prazo = prazoDoTurno(configuracao, agora);
	return {
		...rodada,
		// APO-07: a menor pilha entre os ativos, fixa durante a fase.
		teto: Math.min(
			...lugares.filter(({ id }) => ativos.includes(id)).map((l) => l.saldo),
		),
		vez: ativos[0] ?? null,
		prazo,
		prazoOriginal: prazo,
	};
}

/** Fecha a votação aberta, se houver, e guarda o resultado (INA-02). */
export function comVotacaoEncerrada<M extends EstadoEmRodada["mesa"]>(
	mesa: M,
	resultado: ResultadoVotacao["resultado"],
): M {
	const { votacao } = mesa.rodada;
	return votacao === null
		? mesa
		: {
				...mesa,
				rodada: { ...mesa.rodada, votacao: null },
				ultimaVotacao: { id: votacao.id, alvo: votacao.alvo, resultado },
			};
}

/** Muda um participante da rodada. */
export function comParticipante(
	rodada: Rodada,
	id: IdJogador,
	mudar: (participante: Participante) => Participante,
): Rodada {
	return {
		...rodada,
		participantes: rodada.participantes.map((participante) =>
			participante.id === id ? mudar(participante) : participante,
		),
	};
}
