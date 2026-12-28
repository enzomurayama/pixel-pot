import { readdirSync, readFileSync } from "node:fs";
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

const pastaDosSons = new URL(
	"../apps/pixel-pot/src/client/som/arquivos/",
	import.meta.url,
);

/** Anota os sons que saem de verdade do aparelho, pelo conteúdo do arquivo. */
async function escutar(pagina: Page): Promise<void> {
	await pagina.addInitScript(() => {
		const tocados: number[] = [];
		Object.assign(window, { tocados });
		const somas = new WeakMap<AudioBuffer, number>();
		const { decodeAudioData } = BaseAudioContext.prototype;
		BaseAudioContext.prototype.decodeAudioData = async function (dados) {
			const soma = new Uint8Array(dados).reduce(
				(s, b, i) => s + b * (i % 97),
				0,
			);
			const som = await decodeAudioData.call(this, dados);
			somas.set(som, soma);
			return som;
		};
		const { start } = AudioBufferSourceNode.prototype;
		AudioBufferSourceNode.prototype.start = function (...quando) {
			const soma = this.buffer && somas.get(this.buffer);
			if (soma) {
				tocados.push(soma);
			}
			start.apply(this, quando);
		};
	});
	await pagina.reload();
	// O áudio só destrava com um toque na página.
	await pagina.getByRole("heading", { name: "Pixel Pot" }).click();
}

const nomePelaSoma = new Map(
	readdirSync(pastaDosSons).map((arquivo) => [
		readFileSync(new URL(arquivo, pastaDosSons)).reduce(
			(s, b, i) => s + b * (i % 97),
			0,
		),
		arquivo.replace(".wav", ""),
	]),
);

/** Os sons que tocaram desde a última vez que a página abriu, na ordem. */
async function ouvidos(pagina: Page): Promise<(string | undefined)[]> {
	const somas = await pagina.evaluate(
		() => (window as unknown as { tocados: number[] }).tocados,
	);
	return somas.map((soma) => nomePelaSoma.get(soma));
}

test("VIS-04: cada som toca no evento certo e só nos celulares certos", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"], {
		catalogo: true,
	});
	const [enzo, ana] = paginas as [Page, Page];
	for (const pagina of paginas) {
		await escutar(pagina);
		await expect(pagina.getByRole("button", { name: "Som" })).toBeVisible();
	}
	await comecar(enzo, paginas);
	await ateARevelacao(paginas);
	const daMesa = ["revelacao", "efeito"];
	for (const pagina of paginas) {
		const compra = pagina === ana ? ["compra"] : [];
		await expect
			.poll(() => ouvidos(pagina))
			.toEqual([...compra, "sua-vez", "aposta", ...daMesa]);
	}
});

test("VIS-04: o botão desliga o som e lembra a escolha depois de recarregar", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"]);
	const [enzo, ana] = paginas as [Page, Page];
	for (const pagina of paginas) {
		await escutar(pagina);
	}
	const botao = ana.getByRole("button", { name: "Som" });
	await expect(botao).toHaveAttribute("aria-pressed", "true");
	await botao.click();
	await expect(botao).toHaveAttribute("aria-pressed", "false");
	await ana.reload();
	await expect(botao).toHaveAttribute("aria-pressed", "false");

	await comecar(enzo, paginas);
	await ateOFim(paginas);
	await expect
		.poll(() => ouvidos(enzo))
		.toEqual(["sua-vez", "aposta", "eliminacao", "vitoria-partida"]);
	expect(await ouvidos(ana)).toEqual([]);
});

test("VIS-04: o fim do prazo avisa só o jogador da vez, uma vez, e o app sair por ele não toca", async ({
	browser,
}, { project }) => {
	test.skip(project.name !== "celular", "a espera de um turno basta uma vez");
	const { paginas } = await salaCom(browser, ["Enzo", "Ana", "Beto"]);
	const [enzo] = paginas as [Page];
	await enzo.getByRole("button", { name: "Configurar" }).click();
	const configurar = enzo.getByRole("dialog", { name: "Configurar" });
	await configurar.getByLabel(/tempo/i).fill("15");
	await configurar.getByRole("button", { name: "Salvar" }).click();
	await expect(configurar).toHaveCount(0);
	for (const pagina of paginas) {
		await escutar(pagina);
	}
	await comecar(enzo, paginas);
	const lento = await daVez(paginas);
	await expect(lento.getByText("Você saiu da rodada")).toBeVisible({
		timeout: 20_000,
	});
	expect(await ouvidos(lento)).toEqual(["sua-vez", "prazo-acabando"]);
	const seguinte = await daVez(paginas);
	await expect.poll(() => ouvidos(seguinte)).toEqual(["sua-vez"]);
	for (const pagina of paginas) {
		if (pagina !== lento && pagina !== seguinte) {
			expect(await ouvidos(pagina)).toEqual([]);
		}
	}
});

test("seção 10: a tela fica acesa na sala à vista, do lobby ao fim, e a tela inicial não pede", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"]);
	const [enzo, ana] = paginas as [Page, Page];
	/** Muda o que a página diz de estar à vista, como ao trocar de app. */
	const ficar = (visivel: boolean) =>
		ana.evaluate(
			(estado) => {
				Object.defineProperty(document, "visibilityState", {
					configurable: true,
					get: () => estado,
				});
				document.dispatchEvent(new Event("visibilitychange"));
			},
			visivel ? "visible" : "hidden",
		);
	const travas = () =>
		ana.evaluate(() => {
			const { travas } = window as unknown as { travas: WakeLockSentinel[] };
			return travas.map(({ released }) => (released ? "solta" : "ativa"));
		});
	// O navegador do teste não tem tela: a trava é de mentira.
	await ana.addInitScript(() => {
		const travas: { released: boolean }[] = [];
		Object.assign(window, { travas });
		Object.defineProperty(navigator, "wakeLock", {
			value: {
				async request() {
					const trava = {
						released: false,
						async release() {
							trava.released = true;
						},
					};
					travas.push(trava);
					return trava;
				},
			},
		});
	});

	await ana.reload();
	await expect.poll(travas).toEqual(["ativa"]);

	// Some: o navegador solta a trava. Volta: o app pede outra.
	await ficar(false);
	await ana.evaluate(() => {
		const { travas } = window as unknown as { travas: { released: boolean }[] };
		for (const trava of travas) {
			trava.released = true;
		}
	});
	expect(await travas()).toEqual(["solta"]);
	await ficar(true);
	await expect.poll(travas).toEqual(["solta", "ativa"]);

	// A partida inteira segue com a mesma trava, até o fim.
	await comecar(enzo, paginas);
	await ateOFim(paginas);
	await expect(
		ana.getByRole("heading", { name: "Fim da partida" }),
	).toBeVisible();
	expect(await travas()).toEqual(["solta", "ativa"]);

	// Ao sair da sala, a tela inicial a solta e não pede outra.
	await ana.getByRole("button", { name: "Sair da sala" }).click();
	await ana
		.getByRole("alertdialog")
		.getByRole("button", { name: "Sair da sala" })
		.click();
	await expect(ana.getByRole("button", { name: /criar/i })).toBeVisible();
	await ana.getByRole("heading").first().click();
	expect(await travas()).toEqual(["solta", "solta"]);
});
