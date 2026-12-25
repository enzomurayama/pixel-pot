import {
	apagarDoAparelho,
	guardarNoAparelho,
	lerDoAparelho,
} from "./aparelho.ts";

/*
 * O token da sessão de cada sala, guardado no aparelho (SALA-08). Nunca vai
 * na URL: só no RECONECTAR, a primeira mensagem da conexão.
 */

const chave = (idSala: string) => `pixel-pot:sessao:${idSala}`;

export function lerToken(idSala: string): string | null {
	return lerDoAparelho(chave(idSala));
}

export function guardarToken(idSala: string, token: string): void {
	guardarNoAparelho(chave(idSala), token);
}

/**
 * Só apaga o token que esta aba usa: outra aba do mesmo aparelho pode já ter
 * guardado um novo, de um link de reatribuição (SALA-09).
 */
export function apagarToken(idSala: string, desta: string | null): void {
	if (lerToken(idSala) === desta) {
		apagarDoAparelho(chave(idSala));
	}
}
