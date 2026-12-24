import { z } from "zod";

/**
 * As 10 cores de ficha, uma por jogador da sala (VIS-07). São uma a uma as
 * vagas da sala: com até 10 jogadores (SALA-03), sempre sobra uma cor livre.
 */
export const CORES_FICHA = [
	"vermelho",
	"ouro",
	"lima",
	"verde",
	"ciano",
	"azul",
	"roxo",
	"rosa",
	"marrom",
	"branco",
] as const;

export const esquemaCorFicha = z.enum(CORES_FICHA);

export type CorFicha = (typeof CORES_FICHA)[number];
