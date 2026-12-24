import { dinheiro } from "../dinheiro.ts";
import { Moldura } from "../pecas/Moldura.tsx";
import { Pilhas } from "../pecas/Pilhas.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import type { Assento } from "./assentos.ts";

type Props = { valor: number; assentos: readonly Assento[] };

/** O pote no meio da mesa: o valor direto no feltro e, em cima, as pilhas. */
export function PoteNoMeio({ valor, assentos }: Props) {
	return (
		<div className="pote">
			<div>
				<ValorDoPote valor={valor} />
			</div>
			<div data-pilhas>
				<Pilhas pilhas={pilhasDe(assentos)} />
			</div>
		</div>
	);
}

/**
 * No celular em pé, o meio da mesa é estreito: o pote vai para uma bandeja de
 * mogno, como a do crupiê, no trilho de cima da mesa.
 */
export function Bandeja({ valor, assentos }: Props) {
	return (
		<Moldura
			nome="bandeja"
			espaco={null}
			className="bandeja sombra-grande min-w-0"
		>
			<div className="flex items-center gap-3 [--sombra:var(--color-feltro-fundo)]">
				<span data-pilhas className="flex min-w-0">
					<Pilhas pilhas={pilhasDe(assentos)} pequenas />
				</span>
				<ValorDoPote valor={valor} />
			</div>
		</Moldura>
	);
}

/** Uma pilha da cor de cada um que pôs dinheiro no pote (VIS-07). */
function pilhasDe(assentos: readonly Assento[]) {
	return assentos.map(({ id, cor, situacao, noPote }) => ({
		id,
		cor: situacao === "ELIMINADO" ? ("eliminado" as const) : cor,
		valor: noPote,
	}));
}

function ValorDoPote({ valor }: { valor: number }) {
	return (
		<span className="flex shrink-0 items-center gap-2 leading-none">
			<Sprite nome="moeda" caixa={10} className="sombra" />
			<span className="texto-contorno text-ouro-claro text-titulo tabular-nums">
				<span className="sr-only">Pote: </span>
				{dinheiro(valor)}
			</span>
		</span>
	);
}
