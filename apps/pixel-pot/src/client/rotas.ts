import { useMemo, useSyncExternalStore } from "react";

/** As duas telas do app: a inicial e a sala (`/s/:id`). */
export type Rota = { tela: "inicio" } | { tela: "sala"; idSala: string };

export function lerRota(caminho: string): Rota {
	const sala = /^\/s\/([^/]+)\/?$/.exec(caminho)?.[1];
	return sala === undefined
		? { tela: "inicio" }
		: { tela: "sala", idSala: decodificar(sala) };
}

/** Um link cortado (`/s/%E0`) vira um id inválido, não um erro na tela. */
function decodificar(trecho: string): string {
	try {
		return decodeURIComponent(trecho);
	} catch {
		return trecho;
	}
}

export function caminhoDaSala(idSala: string): string {
	return `/s/${encodeURIComponent(idSala)}`;
}

/**
 * SALA-09: o link que liga um aparelho a um assento. O código vai no
 * fragmento, que o navegador não manda ao servidor nem deixa nos logs.
 */
export function caminhoDoAssento(idSala: string, codigo: string): string {
	return `${caminhoDaSala(idSala)}#r=${codigo}`;
}

/** O código de reatribuição no fragmento da URL, ou null. */
export function lerCodigo(fragmento: string): string | null {
	return /^#r=([A-Za-z0-9_-]{1,64})$/.exec(fragmento)?.[1] ?? null;
}

const ouvintes = new Set<() => void>();

export function navegar(caminho: string): void {
	history.pushState(null, "", caminho);
	for (const ouvinte of ouvintes) {
		ouvinte();
	}
}

function assinar(ouvinte: () => void): () => void {
	ouvintes.add(ouvinte);
	window.addEventListener("popstate", ouvinte);
	return () => {
		ouvintes.delete(ouvinte);
		window.removeEventListener("popstate", ouvinte);
	};
}

/** O roteador mínimo: a rota da URL atual, atualizada a cada navegação. */
export function useRota(): Rota {
	const caminho = useSyncExternalStore(assinar, () => location.pathname);
	return useMemo(() => lerRota(caminho), [caminho]);
}
