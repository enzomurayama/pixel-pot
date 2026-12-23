/*
 * O token da sessão de cada sala, guardado no aparelho (SALA-08). Nunca vai
 * na URL: só no RECONECTAR, a primeira mensagem da conexão.
 */

const chave = (idSala: string) => `pixel-pot:sessao:${idSala}`;

/** Sem localStorage (bloqueado ou cheio), o token dura só esta aba. */
const emMemoria = new Map<string, string>();

export function lerToken(idSala: string): string | null {
	try {
		const guardado = localStorage.getItem(chave(idSala));
		if (guardado !== null) {
			return guardado;
		}
	} catch {
		// Cai para a memória.
	}
	return emMemoria.get(idSala) ?? null;
}

export function guardarToken(idSala: string, token: string): void {
	emMemoria.set(idSala, token);
	try {
		localStorage.setItem(chave(idSala), token);
	} catch {
		// Fica só na memória.
	}
}

export function apagarToken(idSala: string): void {
	emMemoria.delete(idSala);
	try {
		localStorage.removeItem(chave(idSala));
	} catch {
		// Nada guardado no aparelho.
	}
}
