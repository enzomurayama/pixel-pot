import { z } from "zod";
import { esquemaCorFicha } from "./cores.ts";

/** Sobe a cada mudança no formato do Estado (ARQ-12). */
export const VERSAO_ESQUEMA = 2;

/** A sala aceita de 2 a 10 jogadores (SALA-03). */
export const MAXIMO_JOGADORES = 10;

/** O apelido tem de 1 a 12 caracteres (SALA-02). */
export const TAMANHO_MAXIMO_APELIDO = 12;

export const esquemaJogador = z.object({
	id: z.string().min(1),
	apelido: z.string().min(1),
	/** Sorteada ao entrar, sem repetir na sala, e fixa (VIS-07). */
	cor: esquemaCorFicha,
});

export const esquemaEstado = z.object({
	versaoEsquema: z.literal(VERSAO_ESQUEMA),
	idSala: z.string().min(1),
	versao: z.number().int().nonnegative(),
	fase: z.literal("LOBBY"),
	jogadores: z.array(esquemaJogador).max(MAXIMO_JOGADORES),
	idLider: z.string().min(1).nullable(),
});

export type IdJogador = string;
export type Jogador = z.infer<typeof esquemaJogador>;
export type Estado = z.infer<typeof esquemaEstado>;

/** O estado de uma sala recém-criada, ainda sem jogadores. */
export function estadoInicial(idSala: string): Estado {
	return {
		versaoEsquema: VERSAO_ESQUEMA,
		idSala,
		versao: 0,
		fase: "LOBBY",
		jogadores: [],
		idLider: null,
	};
}
