/*
 * O tamanho do pixel da arte e dos textos, sempre um número inteiro de
 * pixels do aparelho (guia visual, seção 4; ADR-0001). Num Android de
 * densidade 2,625, 2 px do CSS seriam 5,25 pixels da tela, e os pixels da
 * arte sairiam com larguras desiguais: ali o --u vale 5/2,625 = 1,905 px.
 */

/** O valor em px do CSS mais perto do alvo que é inteiro no aparelho. */
export function inteiroNoAparelho(alvo: number, densidade: number): number {
	return Math.max(1, Math.round(alvo * densidade)) / densidade;
}

/** O que muda com o tamanho da tela (guia visual, seção 4). */
export type Tela = {
	/** O alvo do pixel da arte, em px do CSS. */
	alvo: 2 | 3 | 4;
	/** Tela de notebook, em que os nomes têm no mínimo 28 px. */
	larga: boolean;
	densidade: number;
};

/** O tamanho da Jersey 10 em que cada pixel da fonte tem 1 px do CSS. */
const GRADE_DA_FONTE = 28 / 3;

/**
 * As variáveis do tema.css que dependem da densidade: o --u e os tamanhos
 * de texto, cada um com o seu número de px por pixel da fonte. Os nomes têm
 * 2 pixels da fonte por pixel da arte no celular e crescem com ela.
 */
export function variaveisDoPixel({
	alvo,
	larga,
	densidade,
}: Tela): Record<string, string> {
	const inteiro = (px: number) => inteiroNoAparelho(px, densidade);
	const texto = (px: number) => `${GRADE_DA_FONTE * inteiro(px)}px`;
	return {
		"--u": `${inteiro(alvo)}px`,
		"--text-legenda": texto(2),
		"--text-nome": texto(larga ? Math.max(3, alvo) : alvo),
		"--text-corpo": texto(3),
		"--text-titulo": texto(4),
		"--text-numero": texto(6),
	};
}

/* Os mesmos pontos de quebra do --u no tema.css. */
const MONITOR = "(min-width: 1024px) and (min-height: 1000px)";
const TABLET = "(min-width: 768px) and (min-height: 760px)";
const LARGA = "(min-width: 1024px)";

/**
 * Calcula as variáveis no :root antes da primeira pintura e de novo quando
 * muda o ponto de quebra ou a densidade: o zoom do navegador, ou a janela
 * arrastada para outro monitor. O zoom de pinça não muda a densidade.
 */
export function manterPixelInteiro(): void {
	const raiz = document.documentElement;
	const aplicar = () => {
		const tela: Tela = {
			alvo: matchMedia(MONITOR).matches
				? 4
				: matchMedia(TABLET).matches
					? 3
					: 2,
			larga: matchMedia(LARGA).matches,
			densidade: devicePixelRatio,
		};
		for (const [nome, valor] of Object.entries(variaveisDoPixel(tela))) {
			raiz.style.setProperty(nome, valor);
		}
	};
	const seguirDensidade = () => {
		// A consulta vale para uma densidade só: a cada mudança, uma nova.
		matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener(
			"change",
			() => {
				aplicar();
				seguirDensidade();
			},
			{ once: true },
		);
	};
	aplicar();
	seguirDensidade();
	for (const consulta of [MONITOR, TABLET, LARGA]) {
		matchMedia(consulta).addEventListener("change", aplicar);
	}
}
