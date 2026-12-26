import { z } from "zod";
import { CONFIGURACAO_PADRAO, esquemaConfiguracao } from "./configuracao.ts";
import { esquemaCorFicha } from "./cores.ts";

/** Sobe a cada mudança no formato do Estado, ou nas tabelas da sala (ARQ-12). */
export const VERSAO_ESQUEMA = 16;

/** O estado inteiro é regravado a cada comando: o histórico tem um limite (ARQ-04). */
export const RODADAS_NO_HISTORICO = 20;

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
	"COMPRAS",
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

/** Uma votação aberta para tirar da rodada o jogador da vez (INA-02). */
export const esquemaVotacao = z.object({
	/** Diz a que votação um VOTAR pertence (CONF-04). */
	id: z.number().int().nonnegative(),
	alvo: z.string().min(1),
	/** O horário em que ela acaba, se nem todos votarem antes. */
	prazo: z.number().int().nonnegative(),
	/** O tempo que restava do turno do alvo, em milissegundos. */
	restante: z.number().int().nonnegative(),
	/** O mesmo, contado até o prazo original do turno (INA-05). */
	restanteOriginal: z.number().int().nonnegative(),
	/** Fixados na abertura; o voto é null até ser dado, e é secreto. */
	eleitores: z.array(
		z.object({
			id: z.string().min(1),
			voto: z.boolean().nullable(),
			/** 2 para quem tem o voto duplo (EFE-07, EFE-11). */
			peso: z.union([z.literal(1), z.literal(2)]),
		}),
	),
});

/** O que um jogador comprou, e contra quem, se o aprimoramento pede um alvo. */
export const esquemaCompra = z.object({
	aprimoramento: z.string().min(1),
	alvo: z.string().min(1).nullable(),
});

/** Uma compra resolvida (EFE-08), à vista de todos na revelação (APR-11). */
export const esquemaCompraRevelada = esquemaCompra.extend({
	comprador: z.string().min(1),
	situacao: z.enum([
		"VALE",
		/** Por um escudo, ou porque todos os alvos têm escudo ou espelho. */
		"ANULADA",
		/** Voltou para quem a comprou (EFE-06). */
		"REFLETIDA",
		"SABOTADA",
		/** O alvo ou o comprador saiu da rodada, ou não havia o que sabotar. */
		"SEM_EFEITO",
	]),
	/** Quem ela atinge, na ordem de ação; vazio se ninguém. */
	atingidos: z.array(z.string().min(1)),
});

/**
 * A fase de compras da rodada (APR-04). As escolhas são secretas até a
 * revelação (APR-09), e ficam aqui também depois que ela fecha.
 */
export const esquemaCompras = z.object({
	/** Diz a que fase um COMPRAR ou um NAO_COMPRAR pertence (CONF-04). */
	id: z.number().int().nonnegative(),
	/** O horário em que ela acaba (INA-01); null depois que ela fecha. */
	prazo: z.number().int().nonnegative().nullable(),
	/** Na ordem em que chegaram; a compra é null para quem não quis comprar. */
	escolhas: z.array(
		z.object({ id: z.string().min(1), compra: esquemaCompra.nullable() }),
	),
	/**
	 * O que aconteceu com cada compra, na ordem da sala (APR-15); null até a fase
	 * fechar (EFE-08).
	 */
	resolvidas: z.array(esquemaCompraRevelada).nullable(),
});

export const esquemaRodada = z.object({
	/** A primeira rodada da partida é a 1. */
	numero: z.number().int().positive(),
	/** Na ordem de ação desta rodada: o primeiro age primeiro (ORD-03). */
	participantes: z.array(esquemaParticipante),
	/** Null se nenhum aprimoramento está ativo (PERS-08). */
	compras: esquemaCompras.nullable(),
	/**
	 * O máximo da aposta de cada um, fixo durante a fase de apostas (APO-07); 0
	 * antes dela.
	 */
	teto: esquemaDinheiro,
	/** De quem é a vez na fase de apostas; null fora dela. */
	vez: z.string().min(1).nullable(),
	/**
	 * O horário em que o turno da vez acaba (INA-01); null sem turno, ou com ele
	 * pausado por uma votação.
	 */
	prazo: z.number().int().nonnegative().nullable(),
	/**
	 * O horário em que ele acabaria com o jogador da vez conectado: desconectado,
	 * o prazo é mais curto (INA-05). Null quando o prazo é null.
	 */
	prazoOriginal: z.number().int().nonnegative().nullable(),
	votacao: esquemaVotacao.nullable(),
	/** Já houve uma votação no turno da vez: só pode uma (INA-02). */
	votacaoFeita: z.boolean(),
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
	/** O que cada seguro tirou do pote antes da divisão (EFE-02). */
	seguros: z.array(esquemaValor),
	/** O que o banco pagou a mais a cada vencedor (EFE-01). */
	bonus: z.array(esquemaValor),
	/** Quem ficou abaixo do valor mínimo nesta liquidação (ELI-01). */
	eliminados: z.array(z.string().min(1)),
	/** As da rodada, à vista de todos, mesmo sem ter havido revelação (APR-11). */
	compras: z.array(esquemaCompraRevelada),
});

/**
 * Uma rodada que acabou, para o histórico da partida (ARQ-04). Tudo aqui é
 * público: as compras já foram reveladas (APR-11).
 */
export const esquemaRodadaDoHistorico = esquemaResultadoRodada.extend({
	/** O que cada um pôs no pote e quem saiu da rodada, na ordem de ação. */
	apostas: z.array(esquemaParticipante.omit({ agiu: true })),
	/** Quem o líder eliminou durante a rodada (ELI-06). */
	eliminadosPeloLider: z.array(z.string().min(1)),
	/** Quem saiu da sala durante a rodada (INA-04, SALA-16). */
	removidos: z.array(z.string().min(1)),
});

/** Como acabou uma votação, sem os votos nem quem a abriu (INA-02). */
export const esquemaResultadoVotacao = z.object({
	id: z.number().int().nonnegative(),
	alvo: z.string().min(1),
	resultado: z.enum(["PASSOU", "FALHOU", "CANCELADA"]),
});

export const esquemaMesa = z.object({
	/** Na ordem sorteada, em que todos se sentam na vida real (ORD-01). */
	lugares: z.array(esquemaLugar),
	/** Null só no FIM. */
	rodada: esquemaRodada.nullable(),
	/** Null até a primeira rodada acabar. */
	ultimaRodada: esquemaResultadoRodada.nullable(),
	/** As últimas rodadas que acabaram, da mais antiga à mais recente. */
	historico: z.array(esquemaRodadaDoHistorico).max(RODADAS_NO_HISTORICO),
	/** Null até a primeira votação da partida acabar. */
	ultimaVotacao: esquemaResultadoVotacao.nullable(),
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
	/** Os jogadores conectados na última vez em que o servidor olhou (ARQ-09). */
	conectados: z.array(z.string().min(1)),
	/** Null com o líder conectado, ou numa sala vazia (LID-02). */
	ausenciaDoLider: z
		.object({
			/** Quando o servidor notou que ele caiu. */
			desde: z.number().int().nonnegative(),
			/** Já se passaram 2 min: outro jogador pode assumir a liderança. */
			liberada: z.boolean(),
		})
		.nullable(),
	/** O horário da próxima verificação de presença; null sem ninguém conectado. */
	verificacao: z.number().int().nonnegative().nullable(),
});

export type IdJogador = string;
export type Jogador = z.infer<typeof esquemaJogador>;
export type Valor = z.infer<typeof esquemaValor>;
export type Lugar = z.infer<typeof esquemaLugar>;
export type Participante = z.infer<typeof esquemaParticipante>;
export type Compra = z.infer<typeof esquemaCompra>;
export type CompraRevelada = z.infer<typeof esquemaCompraRevelada>;
export type Votacao = z.infer<typeof esquemaVotacao>;
export type ResultadoVotacao = z.infer<typeof esquemaResultadoVotacao>;
export type Rodada = z.infer<typeof esquemaRodada>;
export type ResultadoRodada = z.infer<typeof esquemaResultadoRodada>;
export type RodadaDoHistorico = z.infer<typeof esquemaRodadaDoHistorico>;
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
		conectados: [],
		ausenciaDoLider: null,
		verificacao: null,
	};
}
