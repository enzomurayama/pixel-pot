import { z } from "zod";
import { CONFIGURACAO_PADRAO, esquemaConfiguracao } from "./configuracao.ts";
import { esquemaCorFicha } from "./cores.ts";

/** Sobe a cada mudança no formato do Estado (ARQ-12). */
export const VERSAO_ESQUEMA = 4;

/** A sala aceita de 2 a 10 jogadores (SALA-03). */
export const MAXIMO_JOGADORES = 10;

/** O jogo só começa com 2 jogadores conectados (SALA-11). */
export const MINIMO_CONECTADOS = 2;

/** O apelido tem de 1 a 12 caracteres (SALA-02). */
export const TAMANHO_MAXIMO_APELIDO = 12;

export const esquemaJogador = z.object({
	id: z.string().min(1),
	apelido: z.string().min(1),
	/** Sorteada ao entrar, sem repetir na sala, e fixa (VIS-07). */
	cor: esquemaCorFicha,
});

/**
 * As fases da sala e da rodada (seção 5.1 da especificação). O sorteio é
 * imediato, dentro do comando que começa o jogo, e por isso não aparece.
 */
export const FASES = [
	"LOBBY",
	"APOSTAS",
	"AGUARDANDO_RODADA_REAL",
	"LIQUIDACAO",
] as const;

export type Fase = (typeof FASES)[number];

const esquemaDinheiro = z.number().int().nonnegative();

/** O lugar de um jogador na mesa: o saldo dele na partida. */
export const esquemaLugar = z.object({
	id: z.string().min(1),
	saldo: esquemaDinheiro,
});

/** Quem começou a rodada, com o que pôs no pote. */
export const esquemaParticipante = z.object({
	id: z.string().min(1),
	ante: esquemaDinheiro,
	/** O total apostado na fase de apostas, sem o ante (APO-12). */
	aposta: esquemaDinheiro,
	/** Saiu da rodada; o que pôs no pote fica no pote. */
	saiu: z.boolean(),
	/** Já agiu desde o último aumento (APO-06). */
	agiu: z.boolean(),
});

export const esquemaRodada = z.object({
	/** A primeira rodada da partida é a 1. */
	numero: z.number().int().positive(),
	/** Na ordem de ação desta rodada: o primeiro age primeiro (ORD-03). */
	participantes: z.array(esquemaParticipante),
	/** O máximo da aposta de cada um, fixo durante a fase (APO-07). */
	teto: esquemaDinheiro,
	/** De quem é a vez na fase de apostas; null fora dela. */
	vez: z.string().min(1).nullable(),
});

export const esquemaMesa = z.object({
	/** Na ordem sorteada, em que todos se sentam na vida real (ORD-01). */
	lugares: z.array(esquemaLugar),
	rodada: esquemaRodada,
});

export const esquemaEstado = z.object({
	versaoEsquema: z.literal(VERSAO_ESQUEMA),
	idSala: z.string().min(1),
	versao: z.number().int().nonnegative(),
	fase: z.enum(FASES),
	jogadores: z.array(esquemaJogador).max(MAXIMO_JOGADORES),
	idLider: z.string().min(1).nullable(),
	configuracao: esquemaConfiguracao,
	/** Quantas partidas já começaram na sala; 0 antes da primeira (ARQ-04). */
	partida: z.number().int().nonnegative(),
	/** Só existe durante a partida. */
	mesa: esquemaMesa.nullable(),
});

export type IdJogador = string;
export type Jogador = z.infer<typeof esquemaJogador>;
export type Lugar = z.infer<typeof esquemaLugar>;
export type Participante = z.infer<typeof esquemaParticipante>;
export type Rodada = z.infer<typeof esquemaRodada>;
export type Mesa = z.infer<typeof esquemaMesa>;
export type Estado = z.infer<typeof esquemaEstado>;

/** O estado de uma sala recém-criada: a configuração padrão, sem jogadores. */
export function estadoInicial(idSala: string): Estado {
	return {
		versaoEsquema: VERSAO_ESQUEMA,
		idSala,
		versao: 0,
		fase: "LOBBY",
		jogadores: [],
		idLider: null,
		configuracao: CONFIGURACAO_PADRAO,
		partida: 0,
		mesa: null,
	};
}
