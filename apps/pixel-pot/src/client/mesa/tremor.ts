import type { IdJogador, VisaoMesa } from "@pixel-pot/engine";
import { useEffect, useRef } from "react";
import { useMovimentoReduzido } from "../pecas/consulta.ts";
import { pixelDaArte } from "../pecas/movimento.ts";

/** Os eliminados de uma partida, na última vez em que a mesa foi vista. */
export type EliminadosVistos = { partida: number; ids: readonly IdJogador[] };

export function verEliminados({
	partida,
	lugares,
}: Pick<VisaoMesa, "partida" | "lugares">): EliminadosVistos {
	return {
		partida,
		ids: lugares
			.filter(({ situacao }) => situacao === "ELIMINADO")
			.map(({ id }) => id),
	};
}

/** Alguém foi eliminado entre uma vista e a seguinte da mesma partida. */
export function alguemCaiu(
	antes: EliminadosVistos,
	agora: EliminadosVistos,
): boolean {
	return (
		antes.partida === agora.partida &&
		agora.ids.some((id) => !antes.ids.includes(id))
	);
}

/** Onde a tela está a cada passo, em pixels da arte: cada vez menos. */
const PASSOS = [
	[-3, 0],
	[3, -1],
	[-2, 1],
	[2, 0],
	[-1, -1],
	[1, 0],
	[0, 0],
] as const;

/** Cada passo, em ms. */
const PASSO = 50;

/**
 * A tela treme quando alguém é eliminado (VIS-02): a mesa e o modal que
 * estiver aberto por cima dela. Com menos movimento, nada treme.
 */
export function useTremor(mesa: VisaoMesa): void {
	const reduzido = useMovimentoReduzido();
	const visto = useRef<EliminadosVistos | null>(null);
	useEffect(() => {
		const agora = verEliminados(mesa);
		const antes = visto.current;
		visto.current = agora;
		if (antes === null || reduzido || !alguemCaiu(antes, agora)) {
			return;
		}
		// O modal do fim da rodada abre junto, e só está na tela no quadro seguinte.
		requestAnimationFrame(() => {
			const pixel = pixelDaArte();
			for (const tela of document.querySelectorAll(
				"[data-treme], [role=dialog], [role=alertdialog]",
			)) {
				tela.animate(
					PASSOS.map(([x, y]) => ({
						transform: `translate(${x * pixel}px, ${y * pixel}px)`,
						easing: "steps(1, end)",
					})),
					{ duration: PASSO * PASSOS.length, id: "tremor" },
				);
			}
		});
	}, [mesa, reduzido]);
}
