import { type Browser, expect, type Page, test } from "@playwright/test";
import { PNG } from "pngjs";

/*
 * A nitidez da arte (VIS-02, E-47 do roteiro): em qualquer densidade de tela,
 * cada pixel da arte tem o mesmo número inteiro de pixels do aparelho. A
 * página é a apps/pixel-pot/nitidez, com um build só dela.
 */

const TELAS = [
	{ nome: "celular em pé", width: 390, height: 844 },
	{ nome: "celular deitado", width: 844, height: 390 },
	{ nome: "tablet", width: 820, height: 1180 },
	{ nome: "notebook", width: 1366, height: 768 },
];

const DENSIDADES = [1, 2, 2.625, 3];

/** As duas cores do xadrez de teste, na ordem das casas. */
const [CLARA, ESCURA] = ["fef3c0", "143464"];

/** A arte de teste: o lado do sprite e a borda da moldura, em pixels da arte. */
const LADO = 16;
const BORDA = 4;

type Caixa = { x: number; y: number; largura: number; altura: number };

for (const tela of TELAS) {
	for (const densidade of DENSIDADES) {
		test(`VIS-02 ${tela.nome}, densidade ${densidade}: todo pixel da arte tem o mesmo tamanho`, async ({
			playwright,
			browserName,
			baseURL,
		}) => {
			const { width, height } = tela;
			/*
			 * No Chromium, a densidade entra pela linha de comando, como num
			 * aparelho: a emulação do `deviceScaleFactor` faz o layout em px do
			 * CSS e amplia depois, o que o Chrome de verdade não faz.
			 */
			const noChromium = browserName === "chromium";
			const navegador: Browser = await playwright[browserName].launch(
				noChromium
					? {
							args: [
								`--force-device-scale-factor=${densidade}`,
								`--window-size=${width},${height}`,
							],
						}
					: {},
			);
			try {
				const pagina = await navegador.newPage(
					noChromium
						? { viewport: null }
						: { viewport: { width, height }, deviceScaleFactor: densidade },
				);
				await pagina.goto(baseURL ?? "", { waitUntil: "networkidle" });
				await pagina.evaluate(() => document.fonts.ready);
				expect(
					await pagina.evaluate(() => [
						innerWidth,
						innerHeight,
						devicePixelRatio,
					]),
				).toEqual([width, height, densidade]);

				const k = await pixelDaArte(pagina, densidade);
				expect(Number.isInteger(k)).toBe(true);
				expect(await conferir(pagina, "[data-xadrez]", densidade, k)).toEqual(
					Array(5).fill("nítido"),
				);
				expect(await conferir(pagina, "[data-moldura]", densidade, k)).toEqual(
					Array(4).fill("nítido"),
				);
			} finally {
				await navegador.close();
			}
		});
	}
}

/** O --u da página em pixels do aparelho, sem o ruído da divisão. */
async function pixelDaArte(pagina: Page, densidade: number): Promise<number> {
	const u = await pagina.evaluate(() =>
		Number.parseFloat(
			getComputedStyle(document.documentElement).getPropertyValue("--u"),
		),
	);
	return Math.round(u * densidade * 1e6) / 1e6;
}

/** Confere no print, uma a uma, as peças de um seletor. */
async function conferir(
	pagina: Page,
	seletor: string,
	densidade: number,
	k: number,
): Promise<string[]> {
	const pecas = pagina.locator(seletor);
	for (const peca of await pecas.all()) {
		await expect(peca).toBeInViewport({ ratio: 1 });
	}
	const caixas = await pecas.evaluateAll((elementos): Caixa[] =>
		elementos.map((elemento) => {
			const { x, y, width, height } = elemento.getBoundingClientRect();
			return { x, y, largura: width, altura: height };
		}),
	);
	const print = PNG.sync.read(await pagina.screenshot());
	return caixas.map((caixa) =>
		seletor === "[data-xadrez]"
			? xadrezNitido(print, caixa, densidade, k)
			: molduraNitida(print, caixa, densidade, k),
	);
}

function corEm(print: PNG, x: number, y: number): string {
	const i = (y * print.width + x) * 4;
	return print.data.toString("hex", i, i + 3);
}

/** O xadrez inteiro: cada casa com k×k pixels. */
function xadrezNitido(
	print: PNG,
	{ x, y }: Caixa,
	densidade: number,
	k: number,
): string {
	return melhorOrigem(x * densidade, y * densidade, (origemX, origemY) => {
		let errados = 0;
		for (let j = 0; j < LADO * k; j++) {
			for (let i = 0; i < LADO * k; i++) {
				const casa = Math.floor(i / k) + Math.floor(j / k);
				if (corEm(print, origemX + i, origemY + j) !== corDaCasa(casa)) {
					errados++;
				}
			}
		}
		return errados;
	});
}

/** A borda da moldura: xadrez nos cantos e faixas de k pixels nos lados. */
function molduraNitida(
	print: PNG,
	{ x, y, largura, altura }: Caixa,
	densidade: number,
	k: number,
): string {
	return melhorOrigem(x * densidade, y * densidade, (origemX, origemY) => {
		// A largura e a altura também vão para a grade: até 1 pixel de diferença.
		const larguras = perto(largura * densidade);
		const alturas = perto(altura * densidade);
		return Math.min(
			...larguras.flatMap((l) =>
				alturas.map((a) => {
					let errados = 0;
					for (let j = 0; j < a; j++) {
						for (let i = 0; i < l; i++) {
							const coluna = Math.floor(Math.min(i, l - 1 - i) / k);
							const linha = Math.floor(Math.min(j, a - 1 - j) / k);
							if (coluna >= BORDA && linha >= BORDA) {
								continue;
							}
							const casa =
								coluna < BORDA && linha < BORDA
									? coluna + linha
									: Math.min(coluna, linha);
							if (corEm(print, origemX + i, origemY + j) !== corDaCasa(casa)) {
								errados++;
							}
						}
					}
					return errados;
				}),
			),
		);
	});
}

const corDaCasa = (casa: number) => (casa % 2 === 0 ? CLARA : ESCURA);

/** Os inteiros mais perto de um valor. */
const perto = (valor: number) => [Math.floor(valor), Math.ceil(valor)];

/**
 * O encaixe leva a origem da peça a um dos pixels em volta da posição do
 * layout; numa dessas origens, nenhum pixel pode estar errado.
 */
function melhorOrigem(
	x: number,
	y: number,
	errados: (origemX: number, origemY: number) => number,
): string {
	const minimo = Math.min(
		...perto(x).flatMap((ox) => perto(y).map((oy) => errados(ox, oy))),
	);
	return minimo === 0 ? "nítido" : `${minimo} pixels errados`;
}
