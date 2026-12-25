/*
 * O que fica guardado no aparelho entre uma visita e outra. Sem localStorage
 * (bloqueado ou cheio), dura só esta aba.
 */

const emMemoria = new Map<string, string>();

export function lerDoAparelho(chave: string): string | null {
	try {
		const guardado = localStorage.getItem(chave);
		if (guardado !== null) {
			return guardado;
		}
	} catch {
		// Cai para a memória.
	}
	return emMemoria.get(chave) ?? null;
}

export function guardarNoAparelho(chave: string, valor: string): void {
	emMemoria.set(chave, valor);
	try {
		localStorage.setItem(chave, valor);
	} catch {
		// Fica só na memória.
	}
}

export function apagarDoAparelho(chave: string): void {
	emMemoria.delete(chave);
	try {
		localStorage.removeItem(chave);
	} catch {
		// Nada guardado no aparelho.
	}
}
