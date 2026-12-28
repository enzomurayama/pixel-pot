import { expect, type Page } from "@playwright/test";
import {
	abrirAcao,
	comecar,
	confirmar,
	daVez,
	declarar,
	jogar,
	salaCom,
	semRolagem,
	semRolagemLateral,
	seuLugar,
	test,
} from "./ajuda.ts";

/** O que se mexeu na tela desde o último `vigiar`. */
type Movimento = {
	/** As fichas que apareceram a caminho do pote. */
	fichas: number;
	/** As propriedades que as animações mudaram. */
	propriedades: string[];
	/** Os deslocamentos, em pixels da arte. */
	passos: number[];
	/** Os efeitos do jogo que passaram: tremor, faíscas, piscar e aparecer. */
	efeitos: string[];
};

/** Anota, a cada quadro, o que se mexe na mesa e nos modais. */
async function vigiar(pagina: Page): Promise<void> {
	await pagina.evaluate(() => {
		const fichas = new Set<Element>();
		const propriedades = new Set<string>();
		const passos = new Set<number>();
		const efeitos = new Set<string>();
		Object.assign(window, {
			movimento: { fichas, propriedades, passos, efeitos },
		});
		const anotarPassos = (transform: string, u: number) => {
			const { m41, m42 } = new DOMMatrix(transform);
			passos.add(m41 / u).add(m42 / u);
		};
		const raiz = getComputedStyle(document.documentElement);
		const olhar = () => {
			const u = Number.parseFloat(raiz.getPropertyValue("--u"));
			for (const peca of document.querySelectorAll<HTMLElement>(
				"[data-movel]",
			)) {
				if (peca.dataset.movel === "ficha") {
					fichas.add(peca);
				}
				if (peca.style.transform !== "") {
					propriedades.add("transform");
					anotarPassos(peca.style.transform, u);
				}
			}
			for (const { effect, id } of document.getAnimations()) {
				const alvo = effect instanceof KeyframeEffect ? effect : null;
				const dentroDe = (seletor: string) =>
					Boolean(alvo?.target?.closest(seletor));
				if (id === "tremor") {
					efeitos.add("tremor");
				}
				if (dentroDe("[data-particulas]")) {
					efeitos.add("faíscas");
				}
				if (dentroDe("[data-vitoria]")) {
					const vezes = alvo?.getTiming().iterations;
					efeitos.add(vezes === 3 ? "piscar" : "aparecer");
				}
				if (
					alvo &&
					(id === "tremor" ||
						dentroDe(
							"[data-movel], [data-pote], [data-animado], [data-particulas], [data-vitoria]",
						))
				) {
					for (const quadro of alvo.getKeyframes()) {
						if (typeof quadro.transform === "string") {
							anotarPassos(quadro.transform, u);
						}
						for (const nome of Object.keys(quadro)) {
							propriedades.add(nome);
						}
					}
				}
			}
			requestAnimationFrame(olhar);
		};
		olhar();
	});
}

/** O que se mexeu, sem os campos de tempo dos quadros da animação. */
function movimento(pagina: Page): Promise<Movimento> {
	return pagina.evaluate(() => {
		const { fichas, propriedades, passos, efeitos } = (
			window as unknown as {
				movimento: {
					fichas: Set<Element>;
					propriedades: Set<string>;
					passos: Set<number>;
					efeitos: Set<string>;
				};
			}
		).movimento;
		const tempo = ["offset", "computedOffset", "easing", "composite"];
		return {
			fichas: fichas.size,
			propriedades: [...propriedades].filter((n) => !tempo.includes(n)).sort(),
			passos: [...passos],
			efeitos: [...efeitos].sort(),
		};
	});
}

/** Joga até a revelação, de olho na tela do Enzo. */
async function ateARevelacao(paginas: readonly Page[]): Promise<void> {
	const [enzo, ana] = paginas as [Page, Page];
	await ana.getByRole("button", { name: "Comprar", exact: true }).click();
	await ana
		.getByRole("button", { name: "Comprar Descarte e compra", exact: true })
		.click();
	await confirmar(ana.getByRole("alertdialog"), "Comprar");
	await confirmar(
		await abrirAcao(enzo, "Não comprar", "Não comprar nada?"),
		"Não comprar",
	);
	const primeiro = await daVez(paginas);
	await jogar(
		primeiro,
		await abrirAcao(primeiro, "Aumentar", "Aumentar para 20?"),
		"Aumentar para 20",
	);
	const segundo = await daVez(paginas);
	await jogar(
		segundo,
		await abrirAcao(segundo, "Cobrir 10", "Cobrir 10?"),
		"Cobrir 10",
	);
	await expect(
		enzo.getByRole("list", { name: "Efeitos a cumprir" }),
	).toBeVisible();
}

/** Algo se deslocou, só com o que não refaz o layout, e na grade da arte. */
function emPixelsInteiros({ propriedades, passos }: Movimento): void {
	expect(propriedades).toEqual(["opacity", "transform"]);
	expect(passos.length).toBeGreaterThan(5);
	for (const passo of passos) {
		expect(passo).toBeCloseTo(Math.round(passo), 2);
	}
}

/** Todos põem tudo numa rodada só: a Ana é eliminada, e o Enzo vence. */
async function ateOFim(paginas: readonly Page[]): Promise<void> {
	const [enzo] = paginas as [Page];
	const primeiro = await daVez(paginas);
	await jogar(
		primeiro,
		await abrirAcao(primeiro, "All-in 490", "Ir all-in?"),
		"Aumentar para 500",
	);
	const segundo = await daVez(paginas);
	await jogar(
		segundo,
		await abrirAcao(segundo, "Cobrir 490", "Cobrir 490?"),
		"Cobrir 490",
	);
	await declarar(enzo, ["Enzo"], async () => {});
	await expect(
		enzo.getByRole("heading", { name: "Fim da partida" }),
	).toBeVisible();
}

/** Espera tudo o que se mexe acabar. */
async function parar(pagina: Page): Promise<void> {
	await expect(pagina.locator('[data-movel="ficha"]')).toHaveCount(0);
	await expect
		.poll(() =>
			pagina.evaluate(
				() =>
					[...document.querySelectorAll<HTMLElement>("[data-movel]")].filter(
						(peca) => peca.style.transform !== "",
					).length,
			),
		)
		.toBe(0);
}

test("VIS-03: as fichas vão ao pote e as cartas da revelação entram, em pixels inteiros da arte, só com transform e opacity", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"], {
		catalogo: true,
	});
	const enzo = paginas[0] as Page;
	await vigiar(enzo);
	await comecar(enzo, paginas);

	// O ante dos dois, e depois uma ficha por aposta.
	await expect.poll(async () => (await movimento(enzo)).fichas).toBe(2);
	await parar(enzo);
	await semRolagem(enzo);
	await ateARevelacao(paginas);
	await expect.poll(async () => (await movimento(enzo)).fichas).toBe(4);
	await parar(enzo);

	const visto = await movimento(enzo);
	emPixelsInteiros(visto);
	// Na revelação e no pote.
	expect(visto.efeitos).toEqual(["faíscas"]);

	// Quem recarrega não vê as fichas de novo.
	await enzo.getByRole("button", { name: "Continuar" }).click();
	await enzo.reload();
	await expect(seuLugar(enzo)).toBeVisible();
	await vigiar(enzo);
	await enzo.getByRole("button", { name: "Ver compras" }).click();
	await expect(
		enzo.getByRole("list", { name: "Efeitos a cumprir" }),
	).toBeVisible();
	expect((await movimento(enzo)).fichas).toBe(0);
});

test("VIS-02: a tela treme na eliminação, a vitória pisca e solta faíscas, sem criar rolagem", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"]);
	const [, ana] = paginas as [Page, Page];
	await comecar(paginas[0] as Page, paginas);
	await vigiar(ana);
	await ateOFim(paginas);
	await expect
		.poll(async () => (await movimento(ana)).efeitos)
		.toEqual(["faíscas", "piscar", "tremor"]);
	await semRolagemLateral(ana);
	emPixelsInteiros(await movimento(ana));

	// Quem recarrega vê a vitória, mas a eliminação já passou.
	await ana.reload();
	await vigiar(ana);
	await expect(
		ana.getByRole("heading", { name: "Fim da partida" }),
	).toBeVisible();
	expect((await movimento(ana)).efeitos).not.toContain("tremor");
});

test.describe("com menos movimento", () => {
	test.use({ contextOptions: { reducedMotion: "reduce" } });

	test("VIS-03: com a opção de menos movimento, nada se desloca, só aparece e some", async ({
		browser,
	}) => {
		const { paginas } = await salaCom(browser, ["Enzo", "Ana"], {
			catalogo: true,
		});
		const enzo = paginas[0] as Page;
		await vigiar(enzo);
		await comecar(enzo, paginas);
		await expect.poll(async () => (await movimento(enzo)).fichas).toBe(2);
		await ateARevelacao(paginas);
		await parar(enzo);
		const { propriedades, passos, efeitos } = await movimento(enzo);
		expect(propriedades).toEqual(["opacity"]);
		expect(passos).toEqual([]);
		expect(efeitos).toEqual([]);
		await expect(enzo.locator("[data-animado]")).toHaveCount(0);
	});

	test("VIS-02: com a opção de menos movimento, nada treme nem pisca, e não há faíscas", async ({
		browser,
	}) => {
		const { paginas } = await salaCom(browser, ["Enzo", "Ana"]);
		const [, ana] = paginas as [Page, Page];
		await comecar(paginas[0] as Page, paginas);
		await vigiar(ana);
		await ateOFim(paginas);
		await expect
			.poll(async () => (await movimento(ana)).efeitos)
			.toEqual(["aparecer"]);
		const { propriedades, passos } = await movimento(ana);
		expect(propriedades).toEqual(["opacity"]);
		expect(passos).toEqual([]);
	});
});
