import { z } from "zod";
import { CONFIGURACAO_PADRAO, esquemaConfiguracao } from "./configuracao.ts";
import { esquemaCorFicha } from "./cores.ts";

/** Sobe a cada mudança no formato do Estado (ARQ-12). */
export const VERSAO_ESQUEMA = 7;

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
 * As fases da sala e da rodada (seção 5.1 da especificação). O sorteio e a
 * liquidação começam e terminam dentro de um comando, e por isso nenhum
 * estado fica neles.
 */
export const FASES = [
	"LOBBY",
	"APOSTAS",
	"AGUARDANDO_RODADA_REAL",
	"RODADA_REAL",
	"FIM",
] as const;

export type Fase = (typeof FASES)[number];

const esquemaDinheiro = z.number().int().nonnegative();

/** Quanto um jogador recebeu. */
const esquemaValor = z.object({
	id: z.string().min(1),
	valor: esquemaDinheiro,
});

/** O lugar de um jogador na mesa, também depois de eliminado (ELI-05). */
export const esquemaLugar = z.object({
	id: z.string().min(1),
	/** O de quem foi eliminado por saldo fica parado com ele (ELI-01). */
	saldo: esquemaDinheiro,
	eliminado: z.boolean(),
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
	/** O horário em que o turno da vez acaba (INA-01); null sem turno. */
	prazo: z.number().int().nonnegative().nullable(),
});

/**
 * O que aconteceu na última rodada que acabou. A liquidação termina no mesmo
 * comando que a começa: sem isto, as telas não teriam o que mostrar.
 */
export const esquemaResultadoRodada = z.object({
	numero: z.number().int().positive(),
	tipo: z.enum(["VITORIA", "EMPATE", "VITORIA_AUTOMATICA", "ANULADA"]),
	/** Os vencedores com a parte do pote ou, na anulada, as devoluções. */
	recebidos: z.array(esquemaValor),
	/** Quem ficou abaixo do valor mínimo nesta liquidação (ELI-01). */
	eliminados: z.array(z.string().min(1)),
});

export const esquemaMesa = z.object({
	/** Na ordem sorteada, em que todos se sentam na vida real (ORD-01). */
	lugares: z.array(esquemaLugar),
	/** Null só no FIM. */
	rodada: esquemaRodada.nullable(),
	/** Null até a primeira rodada acabar. */
	ultimaRodada: esquemaResultadoRodada.nullable(),
	/** Os vencedores da partida; vazio até o FIM. */
	vencedores: z.array(z.string().min(1)),
	/**
	 * Quem saiu da sala nesta partida, tirado pelo líder (INA-04) ou por conta
	 * própria (SALA-16): os resultados ainda o citam.
	 */
	removidos: z.array(esquemaJogador),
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
export type Valor = z.infer<typeof esquemaValor>;
export type Lugar = z.infer<typeof esquemaLugar>;
export type Participante = z.infer<typeof esquemaParticipante>;
export type Rodada = z.infer<typeof esquemaRodada>;
export type ResultadoRodada = z.infer<typeof esquemaResultadoRodada>;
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
