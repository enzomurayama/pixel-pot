import { useState } from "react";
import { dinheiro } from "../dinheiro.ts";
import { Moldura } from "../pecas/Moldura.tsx";
import { Particulas } from "../pecas/Particulas.tsx";
import { Pilhas } from "../pecas/Pilhas.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { SpriteAnimado } from "../pecas/SpriteAnimado.tsx";
import type { Assento } from "./assentos.ts";
import { useChegadas } from "./fichasNoAr.ts";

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
			<div className="flex items-center gap-2 min-[404px]:gap-3 [--sombra:var(--color-feltro-fundo)]">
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
	return assentos.map(({ id, cor, situacao, aposta }) => ({
		id,
		cor: situacao === "ELIMINADO" ? ("eliminado" as const) : cor,
		valor: aposta,
	}));
}

function ValorDoPote({ valor }: { valor: number }) {
	return (
		<span className="flex shrink-0 items-center gap-2 leading-none">
			<MoedaDoPote />
			<span className="texto-contorno text-ouro-claro text-titulo tabular-nums">
				<span className="sr-only">Pote: </span>
				{dinheiro(valor)}
			</span>
		</span>
	);
}

/**
 * A moeda dá uma volta e solta faíscas quando as fichas chegam, e fica parada
 * no resto do tempo.
 */
function MoedaDoPote() {
	const vezes = useChegadas((chegadas) => chegadas.vezes);
	const [giradas, setGiradas] = useState(vezes);
	const girando = vezes > giradas;
	return (
		<span data-pote className="sombra relative block">
			<Sprite nome="moeda" caixa={10} className={girando ? "opacity-0" : ""} />
			{girando && (
				<Particulas key={`faíscas ${vezes}`} quantas={8} alcance={22} />
			)}
			{girando && (
				<SpriteAnimado
					key={vezes}
					nome="moeda-girando"
					caixa={10}
					porQuadro={80}
					aoAcabar={() => setGiradas(vezes)}
					className="absolute! top-0 left-0"
				/>
			)}
		</span>
	);
}
