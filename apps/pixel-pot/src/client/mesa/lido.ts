import { useState } from "react";
import { guardarNoAparelho, lerDoAparelho } from "../sala/aparelho.ts";

/**
 * Se um aviso que abre sozinho já foi lido neste aparelho. Guarda só o último:
 * quem recarrega a página não o vê de novo, e quem ficou fora o vê ao voltar.
 */
export function useLidoNoAparelho(
	chave: string,
	/** De qual rodada é o aviso. */
	atual: string,
): { lido: boolean; marcar: () => void } {
	const [ultimo, setUltimo] = useState(() => lerDoAparelho(chave));
	return {
		lido: ultimo === atual,
		marcar: () => {
			guardarNoAparelho(chave, atual);
			setUltimo(atual);
		},
	};
}
