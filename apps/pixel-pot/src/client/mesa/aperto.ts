import { type RefObject, useLayoutEffect, useRef } from "react";
import { type Borda, sentarNaBorda } from "./borda.ts";

/*
 * A mesa nunca rola (guia visual, seção 8): quando não cabe, ela aperta em
 * degraus, um de cada vez, até caber. A medida é feita no DOM, antes da
 * pintura, sem passar pelo React; o que cada degrau muda está no mesa.css.
 *
 * As caixas se acham pelo atributo: `data-mesa`, `data-borda` (os outros em
 * volta), `data-reserva` (a disposição de quando a borda não cabe),
 * `data-centro` (o lugar do pote), `data-pilhas` (as fichas do pote, no meio ou
 * na bandeja), `data-valores` (o saldo e a aposta do seu cartão, que com o
 * celular deitado fica fora da mesa) e `data-vez` (o assento de quem tem a vez).
 */

/**
 * Do mais leve ao último recurso: os espaços; os valores dos outros e o seu
 * cartão; os valores no menor tamanho; e, por fim, a lista dos outros rola.
 */
const DEGRAUS = [
	"mesa-apertada",
	"mesa-compacta",
	"mesa-minima",
	"mesa-transborda",
];

/** Com mais que isto, uma pilha esconderia a cor da vizinha de fileira. */
const MAIOR_JUNTA = 3;

/** Quanto o conteúdo pode passar da caixa por arredondamento, em px. */
const TOLERANCIA = 1;

const passaNaLargura = (caixa: HTMLElement) =>
	caixa.scrollWidth > caixa.clientWidth + TOLERANCIA;
const passaNaAltura = (caixa: HTMLElement) =>
	caixa.scrollHeight > caixa.clientHeight + TOLERANCIA;

/**
 * Aperta a mesa até caber, a cada mudança de conteúdo, de tamanho, de fonte ou
 * de densidade, que o pecas/pixel.ts escreve no estilo do :root.
 *
 * Se a lista dos outros rola, ela vai até quem tem a vez quando a vez muda ou
 * quando o lugar dele muda na lista. No meio disso, quem joga a rola para onde
 * quiser.
 */
export function useAperto(raiz: RefObject<HTMLElement | null>): void {
	const lugarMostrado = useRef("");
	// Sem dependências: todo render pode ter mudado o conteúdo.
	useLayoutEffect(() => {
		if (raiz.current !== null) {
			apertar(raiz.current);
			mostrarVez(raiz.current, lugarMostrado);
		}
	});

	useLayoutEffect(() => {
		const { current } = raiz;
		if (current === null) {
			return;
		}
		const medir = () => {
			apertar(current);
			mostrarVez(current, lugarMostrado);
		};
		const observador = new ResizeObserver(medir);
		observador.observe(current);
		const densidade = new MutationObserver(medir);
		densidade.observe(document.documentElement, {
			attributeFilter: ["style"],
		});
		document.fonts.addEventListener("loadingdone", medir);
		return () => {
			observador.disconnect();
			densidade.disconnect();
			document.fonts.removeEventListener("loadingdone", medir);
		};
	}, [raiz]);
}

function apertar(raiz: HTMLElement): void {
	const mesa = raiz.querySelector<HTMLElement>("[data-mesa]");
	const borda = raiz.querySelector<HTMLElement>("[data-borda]");
	const reserva = raiz.querySelector<HTMLElement>("[data-reserva]");
	const valores = raiz.querySelector<HTMLElement>("[data-valores]");
	if (mesa === null || borda === null || reserva === null) {
		return;
	}
	const rolagem = reserva.scrollTop;
	const comFoco = document.activeElement === reserva;
	reserva.style.maxHeight = "";
	reserva.removeAttribute("tabindex");

	/*
	 * Também conta o que passa para os lados: um assento mais largo que a
	 * coluna dele invade a vizinha. O seu cartão conta só na largura: as
	 * letras, com entrelinha 1, passam da altura da caixa sem cortar. No
	 * degrau mínimo, os números dele encolhem antes de a mesa desistir.
	 */
	const cabeNaMesa = () =>
		(valores === null ||
			!mesa.contains(valores) ||
			caberNoCartao(valores, mesa.classList.contains("mesa-minima"))) &&
		![mesa, borda, reserva].some(
			(caixa) => passaNaLargura(caixa) || passaNaAltura(caixa),
		);

	/** Desce os degraus até caber; false se só couber rolando. */
	const descer = (cabe: () => boolean): boolean => {
		mesa.classList.remove(...DEGRAUS);
		for (const degrau of DEGRAUS) {
			if (cabe()) {
				return true;
			}
			mesa.classList.add(degrau);
		}
		return false;
	};

	mostrar(borda, reserva);
	// A borda se posiciona antes de medir: as posições do degrau anterior
	// ficariam fora da caixa.
	if (!descer(() => posicionar(borda) && cabeNaMesa())) {
		mostrar(reserva, borda);
		if (!descer(cabeNaMesa)) {
			rolar(reserva, rolagem);
			// Escondida durante a medida, ela perdeu o foco de quem a rolava.
			if (comFoco) {
				reserva.focus({ preventScroll: true });
			}
		}
	}
	if (valores !== null && !mesa.contains(valores)) {
		caberNoCartao(valores, true);
	}
	// Fichas nunca encolhem: as pilhas que não cabem na largura se juntam, um
	// pixel da arte de cada vez, e, se ainda não couberem, somem.
	for (const pilhas of raiz.querySelectorAll<HTMLElement>("[data-pilhas]")) {
		pilhas.hidden = false;
		for (let junta = 0; junta <= MAIOR_JUNTA; junta++) {
			pilhas.style.setProperty("--junta", `calc(var(--u) * ${junta})`);
			if (!passaNaLargura(pilhas)) {
				break;
			}
		}
		pilhas.hidden = passaNaLargura(pilhas);
	}
}

function mostrar(uma: HTMLElement, outra: HTMLElement): void {
	uma.hidden = false;
	outra.hidden = true;
}

/**
 * O saldo e a aposta do seu cartão cabem numa linha? Com `encolher`, os
 * números descem de tamanho até caberem.
 */
function caberNoCartao(valores: HTMLElement, encolher: boolean): boolean {
	delete valores.dataset.menor;
	for (const tamanho of encolher ? ["corpo", "legenda"] : []) {
		if (!passaNaLargura(valores)) {
			return true;
		}
		valores.dataset.menor = tamanho;
	}
	return !passaNaLargura(valores);
}

/** Mede os assentos e senta cada um na sua vaga; false se não couberem. */
function posicionar(borda: HTMLElement): boolean {
	const assentos = [...borda.querySelectorAll<HTMLElement>("li")];
	const centro = borda.querySelector<HTMLElement>("[data-centro]");
	const mesa = borda.parentElement;
	if (centro === null || mesa === null) {
		return false;
	}
	const estilo = getComputedStyle(borda);
	const px = (variavel: string) =>
		Number.parseFloat(estilo.getPropertyValue(variavel));
	const u = px("--u");
	const { paddingTop, paddingLeft } = getComputedStyle(mesa);
	const assento = {
		largura: Math.max(0, ...assentos.map((a) => a.offsetWidth)),
		altura: Math.max(0, ...assentos.map((a) => a.offsetHeight)),
	};
	const lugares = sentarNaBorda(assentos.length, {
		largura: borda.clientWidth,
		altura: borda.clientHeight,
		recuo: Math.max(
			0,
			Number.parseFloat(paddingTop) - Number.parseFloat(paddingLeft),
		),
		assento,
		seta: px("--e-vez"),
		folga: u * 2,
		pote: centro.hasChildNodes()
			? { largura: u * 30, altura: px("--text-titulo") + u * 6 }
			: null,
	});
	if (lugares === null) {
		return false;
	}
	aplicar(lugares, assentos, assento.largura, centro);
	return true;
}

/** Em pixels inteiros do aparelho, para o texto e a arte ficarem nítidos. */
function aplicar(
	{ vagas, centro: { x, y, largura, altura } }: Borda,
	assentos: readonly HTMLElement[],
	larguraDaVaga: number,
	centro: HTMLElement,
): void {
	const inteiro = (px: number) =>
		`${Math.round(px * devicePixelRatio) / devicePixelRatio}px`;
	for (const [i, vaga] of vagas.entries()) {
		const assento = assentos[i];
		if (assento !== undefined) {
			const folga = (larguraDaVaga - assento.offsetWidth) / 2;
			assento.style.left = inteiro(vaga.x + folga);
			assento.style.top = inteiro(vaga.y);
		}
	}
	centro.style.left = inteiro(x);
	centro.style.top = inteiro(y);
	centro.style.width = inteiro(largura);
	centro.style.height = inteiro(altura);
}

/**
 * O último recurso: a lista dos outros rola, e entra no Tab, para rolar pelo
 * teclado. Para ninguém achar que ela acaba ali, a altura corta um assento, a
 * 60% dele. Com o pote dentro da lista, o corte o esconderia: ela rola inteira.
 */
function rolar(lista: HTMLElement, rolagem: number): void {
	if (!passaNaAltura(lista)) {
		return;
	}
	lista.tabIndex = 0;
	const temPote =
		lista.querySelector("[data-centro]")?.hasChildNodes() ?? false;
	if (!temPote) {
		lista.scrollTop = 0;
		const topo = lista.getBoundingClientRect().top;
		const cortes = [...lista.querySelectorAll("li")]
			.map((assento) => {
				const { top, height } = assento.getBoundingClientRect();
				return top - topo + height * 0.6;
			})
			.filter((corte) => corte <= lista.clientHeight);
		if (cortes.length > 0) {
			lista.style.maxHeight = `${Math.floor(Math.max(...cortes))}px`;
		}
	}
	lista.scrollTop = rolagem;
}

/**
 * Rola a lista dos outros o mínimo para aparecer quem tem a vez, com a seta e o
 * tempo em cima dele (INA-06). Se nem isso couber, a seta e o nome vêm antes.
 * Não mexe na lista se ele continua no lugar já `mostrado`.
 */
function mostrarVez(raiz: HTMLElement, mostrado: RefObject<string>): void {
	const lista = raiz.querySelector<HTMLElement>("[data-reserva]");
	const assento = lista?.querySelector<HTMLElement>("[data-vez]");
	const seta = assento?.querySelector<HTMLElement>(".seta-acima");
	if (!lista || !assento || !seta || lista.hidden || !passaNaAltura(lista)) {
		mostrado.current = "";
		return;
	}
	const { textContent: nome } = assento.querySelector(".assento-nome") ?? {};
	const lugar = [nome, assento.offsetTop, lista.clientHeight].join();
	if (lugar === mostrado.current) {
		return;
	}
	mostrado.current = lugar;
	const { top, bottom } = lista.getBoundingClientRect();
	const acima = seta.getBoundingClientRect().top - top;
	const abaixo = assento.getBoundingClientRect().bottom - bottom;
	if (acima < 0) {
		lista.scrollTop += Math.floor(acima);
	} else if (abaixo > 0) {
		lista.scrollTop += Math.min(Math.ceil(abaixo), acima);
	}
}
