/*
 * O token da sessão de cada sala, guardado no aparelho (SALA-08). Nunca vai
 * na URL: só no RECONECTAR, a primeira mensagem da conexão.
 */

const chave = (idSala: string) => `pixel-pot:sessao:${idSala}`;

export function lerToken(idSala: string): string | null {
	try {
		return localStorage.getItem(chave(idSala));
	} catch {
		return null;
	}
}

export function guardarToken(idSala: string, token: string): void {
	try {
		localStorage.setItem(chave(idSala), token);
	} catch {
		// Sem armazenamento (aba anônima cheia): o assento dura só esta aba.
	}
}

export function apagarToken(idSala: string): void {
	try {
		localStorage.removeItem(chave(idSala));
	} catch {
		// Nada guardado.
	}
}
