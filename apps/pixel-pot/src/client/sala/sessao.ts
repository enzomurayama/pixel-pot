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

export function apagarToken(idSala: string): void {
	apagarDoAparelho(chave(idSala));
}
