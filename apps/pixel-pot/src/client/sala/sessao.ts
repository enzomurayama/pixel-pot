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
const chaveDoLink = (idSala: string) => `pixel-pot:link:${idSala}`;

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

/**
 * O token que este aparelho cria para o assento de um link (SALA-09). Fica
 * guardado antes de o código ser usado: se a conexão cair, ou a página
 * recarregar, antes da resposta, o pedido repetido leva o mesmo.
 */
export function tokenDoLink(idSala: string, codigo: string): string {
	const [doCodigo, guardado] = (lerDoAparelho(chaveDoLink(idSala)) ?? "").split(
		" ",
	);
	if (doCodigo === codigo && guardado !== undefined) {
		return guardado;
	}
	const token = crypto.randomUUID();
	guardarNoAparelho(chaveDoLink(idSala), `${codigo} ${token}`);
	return token;
}

export function esquecerTokenDoLink(idSala: string): void {
	apagarDoAparelho(chaveDoLink(idSala));
}
