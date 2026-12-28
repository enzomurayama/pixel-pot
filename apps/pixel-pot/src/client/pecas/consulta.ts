import { useCallback, useSyncExternalStore } from "react";

/** Uma consulta de mídia, para o que muda de lugar na tela com ela. */
export function useConsulta(consulta: string): boolean {
	const assinar = useCallback(
		(avisar: () => void) => {
			const lista = matchMedia(consulta);
			lista.addEventListener("change", avisar);
			return () => lista.removeEventListener("change", avisar);
		},
		[consulta],
	);
	return useSyncExternalStore(assinar, () => matchMedia(consulta).matches);
}

/** O aparelho pede menos movimento: nada se desloca, só aparece e some. */
export function useMovimentoReduzido(): boolean {
	return useConsulta("(prefers-reduced-motion: reduce)");
}
