import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMovimentoReduzido } from "./consulta.ts";
import { pixelDaArte } from "./movimento.ts";
import { vooDaParticula } from "./particulas.ts";
import { u } from "./Sprite.tsx";
import { SpriteAnimado } from "./SpriteAnimado.tsx";

/** Quanto cada quadro da faísca fica na tela, em ms: 6 quadros. */
const POR_QUADRO = 110;
const DURACAO = POR_QUADRO * 6;

/**
 * Faíscas que saem do meio da caixa em volta, que precisa ser `relative`, uma
 * vez só (VIS-02). Com menos movimento, não há nenhuma.
 */
export function Particulas({
	atraso = 0,
	...voo
}: {
	quantas: number;
	/** Até onde vão, em pixels da arte. */
	alcance: number;
	/** Em ms. */
	atraso?: number;
}) {
	const reduzido = useMovimentoReduzido();
	const [voando, setVoando] = useState(false);
	// Só ficam na tela enquanto voam: montadas junto com um modal, elas
	// atrasariam a abertura dele num celular lento.
	useEffect(() => {
		const sair = setTimeout(() => setVoando(true), atraso);
		const acabar = setTimeout(() => setVoando(false), atraso + DURACAO);
		return () => {
			clearTimeout(sair);
			clearTimeout(acabar);
		};
	}, [atraso]);
	return voando && !reduzido ? <Faiscas {...voo} /> : null;
}

function Faiscas({ quantas, alcance }: { quantas: number; alcance: number }) {
	const grupo = useRef<HTMLSpanElement>(null);
	useLayoutEffect(() => {
		const pixel = pixelDaArte();
		const voos = Array.from(grupo.current?.children ?? []).map((faisca, i) =>
			faisca.animate(
				vooDaParticula(i, quantas, alcance).map(({ x, y }) => ({
					transform: `translate(${x * pixel}px, ${y * pixel}px)`,
					// Um pulo por instante: entre dois, ela borraria.
					easing: "steps(1, end)",
				})),
				{ duration: DURACAO, fill: "forwards" },
			),
		);
		return () => {
			for (const voo of voos) {
				voo.cancel();
			}
		};
	}, [quantas, alcance]);

	const meio = `calc(50% - ${u(8)})`;
	return (
		<span
			ref={grupo}
			aria-hidden
			data-particulas
			className="pointer-events-none absolute inset-0 z-10 block"
		>
			{Array.from({ length: quantas }, (_, i) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: a ordem não muda
					key={i}
					className="absolute block"
					style={{ top: meio, left: meio }}
				>
					<SpriteAnimado nome="faisca" porQuadro={POR_QUADRO} />
				</span>
			))}
		</span>
	);
}
