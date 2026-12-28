import { type ReactNode, useLayoutEffect, useRef } from "react";
import { useMovimentoReduzido } from "../pecas/consulta.ts";

/** Cada piscada, em ms. São no máximo 3 por segundo, por segurança (WCAG). */
const PISCADA = 400;

/**
 * Quem venceu, que pisca três vezes ao aparecer (VIS-02). Com menos movimento,
 * só aparece.
 */
export function Vitoria({
	className,
	children,
}: {
	className?: string;
	children: ReactNode;
}) {
	const reduzido = useMovimentoReduzido();
	const frase = useRef<HTMLParagraphElement>(null);
	useLayoutEffect(() => {
		const animacao = reduzido
			? frase.current?.animate([{ opacity: 0 }, { opacity: 1 }], 300)
			: frase.current?.animate(
					[
						{ opacity: 1, easing: "steps(1, end)" },
						{ opacity: 0.2, easing: "steps(1, end)", offset: 0.5 },
						{ opacity: 1 },
					],
					{ duration: PISCADA, iterations: 3 },
				);
		return () => animacao?.cancel();
	}, [reduzido]);
	return (
		<p ref={frase} data-vitoria className={className}>
			{children}
		</p>
	);
}
