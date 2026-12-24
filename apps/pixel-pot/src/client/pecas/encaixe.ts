import { type RefObject, useLayoutEffect } from "react";

/*
 * O encaixe na grade do aparelho (E-47): o --u é inteiro em pixels da tela,
 * mas a origem de um sprite pode cair no meio de um pixel, como quando ele é
 * centrado numa caixa de largura ímpar, e uma coluna sairia mais larga.
 * Depois do layout, cada peça é deslocada pela fração que falta. As leituras
 * vêm todas antes das escritas, num só quadro.
 *
 * O deslocamento é por margem, e não por `translate`: o navegador já leva as
 * caixas do layout para a grade do aparelho, e um `translate` quebrado
 * desfaria isso e borraria a arte. Pelo mesmo motivo, nada em volta de uma
 * peça parada pode ter um `translate` quebrado, como o de -50% para centrar.
 */

/**
 * O navegador guarda posições em 1/64 de px. Duas peças juntas, no mesmo meio
 * pixel, podem dar 0,49 e 0,5: com esta folga, vão para o mesmo lado.
 */
const RUIDO = 0.06;

/** Quanto somar a uma posição, em px do CSS, para ela cair num pixel. */
export function sobraAte(posicao: number, densidade: number): number {
	return Math.floor(posicao * densidade + 0.5 + RUIDO) / densidade - posicao;
}

/** Cada peça e a caixa que diz o lugar dela; também o tamanho, na moldura. */
const pecas = new Map<HTMLElement, { caixa: HTMLElement; esticar: boolean }>();

let agendado = false;

/** Pede um encaixe para o próximo quadro; vários pedidos viram um só. */
function agendar(): void {
	if (!agendado) {
		agendado = true;
		requestAnimationFrame(() => {
			agendado = false;
			encaixar();
		});
	}
}

function encaixar(): void {
	const densidade = devicePixelRatio;
	const medidas = Array.from(pecas, ([peca, { caixa, esticar }]) => {
		const { left, top, right, bottom } = caixa.getBoundingClientRect();
		const x = sobraAte(left, densidade);
		const y = sobraAte(top, densidade);
		return {
			peca,
			esticar,
			x,
			y,
			largura: right + sobraAte(right, densidade) - (left + x),
			altura: bottom + sobraAte(bottom, densidade) - (top + y),
		};
	});
	for (const { peca, esticar, x, y, largura, altura } of medidas) {
		peca.style.margin = `${y}px 0 0 ${x}px`;
		if (esticar) {
			peca.style.width = `${largura}px`;
			peca.style.height = `${altura}px`;
		}
	}
}

// Uma caixa que muda de tamanho empurra as vizinhas.
const observador =
	typeof ResizeObserver === "undefined" ? null : new ResizeObserver(agendar);

/**
 * Encaixa a peça na grade enquanto ela está na tela. A caixa, que não se
 * move, é de onde sai a medida: a peça fica dentro dela. Com `esticar`, a
 * peça também fica do tamanho da caixa, em pixels inteiros.
 */
export function useEncaixe(
	caixa: RefObject<HTMLElement | null>,
	peca: RefObject<HTMLElement | null>,
	esticar = false,
): void {
	useLayoutEffect(() => {
		const daCaixa = caixa.current;
		const daPeca = peca.current;
		if (daCaixa === null || daPeca === null) {
			return;
		}
		const observados = [daCaixa, daCaixa.parentElement, document.body];
		pecas.set(daPeca, { caixa: daCaixa, esticar });
		for (const elemento of observados) {
			if (elemento !== null) {
				observador?.observe(elemento);
			}
		}
		agendar();
		return () => {
			pecas.delete(daPeca);
			observador?.unobserve(daCaixa);
		};
	}, [caixa, peca, esticar]);
	// A cada mudança na peça, o lugar dela pode ter mudado também.
	useLayoutEffect(agendar);
}

if (typeof window !== "undefined") {
	window.addEventListener("resize", agendar);
	document.fonts?.ready.then(agendar);
}
