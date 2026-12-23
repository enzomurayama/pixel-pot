import { z } from "zod";
import type { CodigoErro } from "../erros.ts";
import type { VisaoJogador } from "../visao.ts";

/*
 * Mensagens entre o cliente e o servidor, separadas das regras. Uma mudança
 * incompatível aqui sobe a VERSAO_PROTOCOLO (ARQ-10), não a VERSAO_ESQUEMA.
 */

/** O comando como o cliente o envia: sem o idJogador, que o servidor sabe. */
export const esquemaComandoCliente = z.discriminatedUnion("tipo", [
	z.object({ tipo: z.literal("ENTRAR"), apelido: z.string() }),
	z.object({ tipo: z.literal("TROCAR_APELIDO"), apelido: z.string() }),
]);

/** Cliente → servidor: um comando com idComando e versao (CONF-04). */
export const esquemaMensagemCliente = z.object({
	tipo: z.literal("COMANDO"),
	idComando: z.uuid(),
	versao: z.number().int().nonnegative(),
	comando: esquemaComandoCliente,
});

const codigosErro = [
	"VERSAO_ANTIGA",
	"APELIDO_INVALIDO",
	"APELIDO_EM_USO",
	"SALA_CHEIA",
	"JOGADOR_JA_SENTADO",
	"JOGADOR_INEXISTENTE",
	"MENSAGEM_INVALIDA",
] as const satisfies readonly CodigoErro[];

// Falha a compilação se faltar um código de erro do engine na lista acima.
const _todosOsCodigos: [
	Exclude<CodigoErro, (typeof codigosErro)[number]>,
] extends [never]
	? true
	: false = true;

export const esquemaVisao = z.object({
	idSala: z.string(),
	versao: z.number().int().nonnegative(),
	fase: z.literal("LOBBY"),
	eu: z.string().nullable(),
	idLider: z.string().nullable(),
	jogadores: z.array(z.object({ id: z.string(), apelido: z.string() })),
}) satisfies z.ZodType<VisaoJogador>;

/** Servidor → cliente. */
export const esquemaMensagemServidor = z.discriminatedUnion("tipo", [
	/** A visão inteira de quem recebe, a cada mudança (ARQ-07). */
	z.object({ tipo: z.literal("VISAO"), visao: esquemaVisao }),
	/** Um comando recusado, só para quem o enviou. */
	z.object({
		tipo: z.literal("ERRO"),
		idComando: z.string().nullable(),
		erro: z.enum(codigosErro),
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
