import { animate } from "motion";
import { type RefObject, useLayoutEffect } from "react";
import { useMovimentoReduzido } from "./consulta.ts";

/*
 * Os deslocamentos (VIS-03): uma mola do Motion diz quanto do caminho já foi, e
 * a peça anda em pixels inteiros da arte (--u), que são inteiros no aparelho:
 * a arte não borra no meio do caminho. Só `transform` e `opacity` mudam
 * (VIS-02). Quem se desloca leva `data-movel`, para o encaixe.ts não medir a
 * tela a cada quadro.
 */

export type Ponto = { x: number; y: number };

/** O múltiplo do pixel da arte mais perto de uma distância, em px do CSS. */
export function naGrade(distancia: number, u: number): number {
	return Math.round(distancia / u) * u;
}

/** O pixel da arte agora, em px do CSS (pecas/pixel.ts). */
export function pixelDaArte(): number {
	const raiz = getComputedStyle(document.documentElement);
	return Number.parseFloat(raiz.getPropertyValue("--u"));
}

/**
 * Leva a peça de um ponto a outro, medidos a partir do lugar dela. Devolve o
 * que interrompe o caminho.
 */
export function deslocar(
	peca: HTMLElement,
	{
		de,
		ate,
		segundos,
		atraso = 0,
		aoChegar,
	}: {
		de: Ponto;
		ate: Ponto;
		segundos: number;
		/** Em segundos. */
		atraso?: number;
		aoChegar: () => void;
	},
): () => void {
	const u = pixelDaArte();
	const por = (parte: number) => {
		const x = naGrade(de.x + (ate.x - de.x) * parte, u);
		const y = naGrade(de.y + (ate.y - de.y) * parte, u);
		peca.style.transform = `translate(${x}px, ${y}px)`;
	};
	por(0);
	const mola = animate(0, 1, {
		type: "spring",
		visualDuration: segundos,
		bounce: 0,
		delay: atraso,
		// O fim da mola é lento: a peça chega logo que falta pouco.
		restDelta: 0.02,
		restSpeed: 0.5,
		onUpdate: por,
		onComplete: aoChegar,
	});
	return () => mola.stop();
}

/** Quanto dura o aparecer e o sumir, em ms. */
const FADE = 200;

/**
 * Uma peça que entra na tela: vem da esquerda e aparece. Com menos movimento,
 * só aparece. De fora da rolagem, à esquerda, ela não cria barra nenhuma.
 */
export function useEntrada(
	ref: RefObject<HTMLElement | null>,
	/** Em segundos. */
	atraso: number,
): void {
	const reduzido = useMovimentoReduzido();
	useLayoutEffect(() => {
		const peca = ref.current;
		if (peca === null) {
			return;
		}
		const aparecer = peca.animate([{ opacity: 0 }, { opacity: 1 }], {
			duration: FADE,
			delay: atraso * 1000,
			fill: "backwards",
		});
		const parado = () => {
			peca.style.transform = "";
		};
		const parar = reduzido
			? parado
			: deslocar(peca, {
					de: { x: -24 * pixelDaArte(), y: 0 },
					ate: { x: 0, y: 0 },
					segundos: 0.3,
					atraso,
					aoChegar: parado,
				});
		return () => {
			aparecer.cancel();
			parar();
			parado();
		};
	}, [ref, atraso, reduzido]);
}
