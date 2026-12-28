import { z } from "zod";
import { CATALOGO } from "../aprimoramentos.ts";
import { esquemaConfiguracao } from "../configuracao.ts";
import { esquemaCorFicha } from "../cores.ts";
import type { CodigoErro } from "../erros.ts";
import {
	esquemaCompra,
	esquemaCompraRevelada,
	esquemaResultadoRodada,
	esquemaResultadoVotacao,
	esquemaRodadaDoHistorico,
	FASES,
	MAXIMO_JOGADORES,
} from "../estado.ts";
import {
	esquemaPersonalizado,
	LIMITES_DO_PERSONALIZADO,
} from "../personalizados.ts";
import type { VisaoJogador, VisaoMesa } from "../visao.ts";

/*
 * Mensagens entre o cliente e o servidor, separadas das regras. Uma mudança
 * incompatível aqui sobe a VERSAO_PROTOCOLO (ARQ-10), não a VERSAO_ESQUEMA.
 */

/** Versão do protocolo de mensagens entre o cliente e o servidor (ARQ-10). */
export const VERSAO_PROTOCOLO = 21;

/**
 * O id da sala no link de convite: 128 bits aleatórios em base64url, com 22
 * caracteres (SALA-12).
 */
export const esquemaIdSala = z.string().regex(/^[A-Za-z0-9_-]{22}$/);

/**
 * O sinal de vida do cliente (ARQ-09). A Cloudflare responde ao PING com o
 * PONG sem acordar o servidor, e por isso os dois são textos fixos.
 */
export const PING = "ping";
export const PONG = "pong";

/** Sem sinal por mais que isto, o jogador está offline (ARQ-09), em ms. */
export const OFFLINE_DEPOIS = 30_000;

/** O parâmetro da URL do WebSocket com a versão do protocolo (`?v=<versão>`). */
export const PARAMETRO_VERSAO = "v";

/**
 * Códigos de fechamento do WebSocket, na faixa das aplicações (4000–4999).
 * Com qualquer um deles, o cliente para de reconectar.
 */
export const CODIGO_FECHAMENTO = {
	/** A versão do protocolo do cliente não é a do servidor: recarregar (ARQ-10). */
	VERSAO_INCOMPATIVEL: 4001,
	/** A sala expirou ou nunca existiu. */
	SALA_INDISPONIVEL: 4004,
} as const;

/**
 * O fechamento de um visitante que não coube na sala: o "tente mais tarde" do
 * WebSocket. Fora da faixa acima, porque o cliente reconecta, mas sem pressa.
 */
export const VISITANTES_DEMAIS = 1013;

/** O comando como o cliente o envia: sem o idJogador, que o servidor sabe. */
export const esquemaComandoCliente = z.discriminatedUnion("tipo", [
	z.object({ tipo: z.literal("ENTRAR"), apelido: z.string() }),
	z.object({ tipo: z.literal("TROCAR_APELIDO"), apelido: z.string() }),
	// Aqui só o formato: as faixas da SALA-15 são regra do engine.
	z.object({
		tipo: z.literal("CONFIGURAR_SALA"),
		configuracao: z.object({
			valorMinimo: z.number(),
			saldoInicial: z.number(),
			tempoTurno: z.number(),
			custoVotacao: z.number(),
			aprimoramentos: z
				.array(z.string())
				.max(CATALOGO.length + LIMITES_DO_PERSONALIZADO.porSala),
			// Um por um, para o log não guardar qualquer coisa; o que eles são
			// entre si, como o nome repetido, também é do engine.
			personalizados: z
				.array(esquemaPersonalizado)
				.max(LIMITES_DO_PERSONALIZADO.porSala),
		}),
	}),
	z.object({ tipo: z.literal("COMECAR_JOGO") }),
	z.object({ tipo: z.literal("SAIR_DA_SALA") }),
	z.object({
		tipo: z.literal("COMPRAR"),
		compras: z.number().int().nonnegative(),
		aprimoramento: z.string(),
		alvo: z.string().nullable(),
	}),
	z.object({
		tipo: z.literal("NAO_COMPRAR"),
		compras: z.number().int().nonnegative(),
	}),
	z.object({ tipo: z.literal("PASSAR") }),
	z.object({ tipo: z.literal("COBRIR") }),
	z.object({ tipo: z.literal("AUMENTAR"), novoTotal: z.number() }),
	z.object({ tipo: z.literal("MAXIMO") }),
	z.object({ tipo: z.literal("SAIR") }),
	z.object({ tipo: z.literal("ABRIR_VOTACAO") }),
	z.object({
		tipo: z.literal("VOTAR"),
		votacao: z.number().int().nonnegative(),
		sim: z.boolean(),
	}),
	z.object({ tipo: z.literal("INICIAR_RODADA_REAL") }),
	z.object({
		tipo: z.literal("DECLARAR_VENCEDORES"),
		vencedores: z.array(z.string()).max(MAXIMO_JOGADORES),
	}),
	z.object({ tipo: z.literal("ANULAR_RODADA") }),
	z.object({ tipo: z.literal("NOVA_PARTIDA") }),
	z.object({ tipo: z.literal("ELIMINAR_JOGADOR"), jogador: z.string() }),
	z.object({
		tipo: z.literal("DECLARAR_VENCEDOR_PARTIDA"),
		jogador: z.string(),
	}),
	z.object({ tipo: z.literal("REMOVER_JOGADOR"), jogador: z.string() }),
	z.object({ tipo: z.literal("PASSAR_LIDERANCA"), jogador: z.string() }),
	z.object({ tipo: z.literal("ASSUMIR_LIDERANCA") }),
]);

/** Cliente → servidor. */
export const esquemaMensagemCliente = z.discriminatedUnion("tipo", [
	/** Um comando, com idComando e versao (CONF-04). */
	z.object({
		tipo: z.literal("COMANDO"),
		idComando: z.uuid(),
		versao: z.number().int().nonnegative(),
		comando: esquemaComandoCliente,
	}),
	/**
	 * A primeira mensagem de quem já tem assento: o token da sessão volta ao
	 * mesmo lugar (SALA-08). O token nunca vai na URL.
	 */
	z.object({
		tipo: z.literal("RECONECTAR"),
		token: z.string().min(1).max(64).optional(),
		/**
		 * O código de uso único do link de reatribuição (SALA-09) e o token que o
		 * aparelho criou para o assento. Se a resposta se perder numa queda, o
		 * mesmo pedido, repetido, devolve o assento a ele.
		 */
		link: z
			.object({
				codigo: z.string().min(1).max(64),
				token: z.string().min(32).max(64),
			})
			.optional(),
	}),
	/**
	 * Um link novo para o assento de um jogador (SALA-09). Não é um comando do
	 * engine: o código é segredo, e não pode ir para o log.
	 */
	z.object({ tipo: z.literal("REATRIBUIR_ASSENTO"), jogador: z.string() }),
]);

const codigosErro = [
	"VERSAO_ANTIGA",
	"APELIDO_INVALIDO",
	"APELIDO_EM_USO",
	"SALA_CHEIA",
	"JOGADOR_JA_SENTADO",
	"JOGADOR_INEXISTENTE",
	"SALA_TRAVADA",
	"FORA_DA_FASE",
	"SO_O_LIDER",
	"CONFIGURACAO_INVALIDA",
	"POUCOS_CONECTADOS",
	"NAO_E_SUA_VEZ",
	"ACAO_INDISPONIVEL",
	"AUMENTO_INVALIDO",
	"AUMENTO_BLOQUEADO",
	"PRAZO_ESGOTADO",
	"PRAZO_ABERTO",
	"VENCEDOR_INVALIDO",
	"VOTACAO_ABERTA",
	"VOTACAO_JA_FEITA",
	"SALDO_NAO_COBRE_VOTACAO",
	"ALVO_NAO_ABRE_VOTACAO",
	"VOTACAO_ENCERRADA",
	"NAO_E_ELEITOR",
	"VOTO_JA_DADO",
	"COMPRAS_ENCERRADAS",
	"JA_ESCOLHEU",
	"APRIMORAMENTO_INDISPONIVEL",
	"SALDO_NAO_COBRE_COMPRA",
	"ALVO_INVALIDO",
	"JOGADOR_FORA_DA_PARTIDA",
	"JOGADOR_FORA_DA_SALA",
	"LIDER_NAO_SE_REMOVE",
	"NOVO_LIDER_DESCONECTADO",
	"LIDER_PRESENTE",
	"MENSAGEM_INVALIDA",
	"SESSAO_INVALIDA",
	"CODIGO_INVALIDO",
	"APARELHO_COM_ASSENTO",
	"LINK_BLOQUEADO",
] as const satisfies readonly CodigoErro[];

// Falha a compilação se faltar um código de erro do engine na lista acima.
const _todosOsCodigos: [
	Exclude<CodigoErro, (typeof codigosErro)[number]>,
] extends [never]
	? true
	: false = true;

const esquemaVisaoJogador = z.object({
	id: z.string(),
	apelido: z.string(),
	cor: esquemaCorFicha,
});

const esquemaVisaoMesa = z.object({
	partida: z.number().int().positive(),
	rodada: z.number().int().positive(),
	lugares: z.array(
		z.object({
			id: z.string(),
			saldo: z.number(),
			aposta: z.number(),
			situacao: z.enum(["ATIVO", "SAIU", "ELIMINADO"]),
		}),
	),
	ordem: z.array(z.string()),
	pote: z.number(),
	compras: z
		.object({
			id: z.number().int().nonnegative(),
			prazo: z.number(),
			escolheram: z.array(z.string()),
		})
		.nullable(),
	minhaCompra: esquemaCompra.nullable(),
	comprasReveladas: z.array(esquemaCompraRevelada).nullable(),
	efeitosACumprir: z.array(
		z.object({
			aprimoramento: z.string(),
			compradores: z.array(z.string()),
			alvo: z.string().nullable(),
			participantes: z.array(z.string()),
		}),
	),
	aumentoBloqueado: z.boolean(),
	vez: z.string().nullable(),
	prazo: z.number().nullable(),
	votacao: z
		.object({
			id: z.number().int().nonnegative(),
			alvo: z.string(),
			prazo: z.number(),
			eleitor: z.boolean(),
			votou: z.boolean(),
		})
		.nullable(),
	votacaoFeita: z.boolean(),
	ultimaVotacao: esquemaResultadoVotacao.nullable(),
	teto: z.number(),
	maiorAposta: z.number(),
	ultimaRodada: esquemaResultadoRodada.nullable(),
	historico: z.array(esquemaRodadaDoHistorico),
	vencedores: z.array(z.string()),
	removidos: z.array(esquemaVisaoJogador),
}) satisfies z.ZodType<VisaoMesa>;

export const esquemaVisao = z.object({
	idSala: z.string(),
	versao: z.number().int().nonnegative(),
	fase: z.enum(FASES),
	eu: z.string().nullable(),
	idLider: z.string().nullable(),
	jogadores: z.array(esquemaVisaoJogador.extend({ conectado: z.boolean() })),
	podeAssumirLideranca: z.boolean(),
	configuracao: esquemaConfiguracao,
	mesa: esquemaVisaoMesa.nullable(),
}) satisfies z.ZodType<VisaoJogador>;

/** Servidor → cliente. */
export const esquemaMensagemServidor = z.discriminatedUnion("tipo", [
	/**
	 * A visão inteira de quem recebe, a cada mudança (ARQ-07), com a hora do
	 * servidor: os prazos da visão são dela, e não do relógio do celular.
	 */
	z.object({
		tipo: z.literal("VISAO"),
		agora: z.number().int(),
		visao: esquemaVisao,
	}),
	/** Um comando recusado, só para quem o enviou. */
	z.object({
		tipo: z.literal("ERRO"),
		idComando: z.string().nullable(),
		erro: z.enum(codigosErro),
	}),
	/** O token da sessão, só para quem acabou de ganhar um assento (SALA-08). */
	z.object({ tipo: z.literal("SESSAO"), token: z.string() }),
	/** O código do link de reatribuição, só para o líder que o pediu (SALA-09). */
	z.object({
		tipo: z.literal("CODIGO_ASSENTO"),
		jogador: z.string(),
		codigo: z.string(),
	}),
	/** A versão do protocolo do cliente é outra: recarregar a página (ARQ-10). */
	z.object({
		tipo: z.literal("VERSAO_INCOMPATIVEL"),
		versaoServidor: z.number().int(),
	}),
	/** A sala expirou (ARQ-12) ou nunca existiu: "esta sala expirou, crie outra". */
	z.object({
		tipo: z.literal("SALA_INDISPONIVEL"),
		motivo: z.enum(["SALA_EXPIRADA", "SALA_INEXISTENTE"]),
	}),
]);

export type ComandoCliente = z.infer<typeof esquemaComandoCliente>;
export type MensagemCliente = z.infer<typeof esquemaMensagemCliente>;
export type MensagemServidor = z.infer<typeof esquemaMensagemServidor>;
