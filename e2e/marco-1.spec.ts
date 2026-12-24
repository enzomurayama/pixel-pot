import {
	type Browser,
	expect,
	type Locator,
	type Page,
	test,
} from "@playwright/test";

/** Um aparelho novo, com o viewport do projeto e nada guardado. */
async function aparelho(browser: Browser) {
	const contexto = await browser.newContext();
	return contexto.newPage();
}

async function criarSala(pagina: Page): Promise<string> {
	await pagina.goto("/");
	await pagina.getByRole("button", { name: "Criar sala" }).click();
	await expect(pagina).toHaveURL(/\/s\/[A-Za-z0-9_-]{22}$/);
	return pagina.getByLabel("Link de convite").inputValue();
}

async function entrar(pagina: Page, apelido: string) {
	await pagina.getByLabel("Entrar na sala").fill(apelido);
	await pagina.getByRole("button", { name: "Entrar" }).click();
}

function jogadores(pagina: Page) {
	return pagina.getByRole("list", { name: "Jogadores" }).getByRole("listitem");
}

/** A cor de ficha de cada jogador do lobby, na ordem da lista (VIS-07). */
function coresDeFicha(pagina: Page) {
	return jogadores(pagina)
		.locator("[data-cor]")
		.evaluateAll((elementos) =>
			elementos.map((elemento) => elemento.getAttribute("data-cor")),
		);
}

test("Marco 1: dois aparelhos criam a sala, entram com o apelido e veem o lobby", async ({
	browser,
}) => {
	const enzo = await aparelho(browser);
	const ana = await aparelho(browser);

	const link = await criarSala(enzo);
	await entrar(enzo, "Enzo");
	await expect(jogadores(enzo)).toHaveText([/Enzo.*líder.*você/]);

	// Ana abre o link como visitante: vê quem já sentou e o campo para entrar.
	await ana.goto(link);
	await expect(jogadores(ana)).toHaveText([/Enzo.*líder/]);
	await entrar(ana, "Ana");

	// Os dois veem o lobby em tempo real, cada um com o próprio assento.
	await expect(jogadores(ana)).toHaveText([/Enzo.*líder/, /Ana.*você/]);
	await expect(jogadores(enzo)).toHaveText([/Enzo.*líder.*você/, /Ana/]);
	await expect(jogadores(enzo).nth(1)).not.toContainText("você");
	// VIS-07: cada um com a sua cor de ficha, a mesma nos dois aparelhos.
	const cores = await coresDeFicha(enzo);
	expect(new Set(cores).size).toBe(2);
	expect(await coresDeFicha(ana)).toEqual(cores);
});

test("SALA-02: o campo aceita um apelido de 12 caracteres e recusa um de 13", async ({
	browser,
}) => {
	const pagina = await aparelho(browser);
	await criarSala(pagina);

	await pagina.getByLabel("Entrar na sala").fill("B".repeat(13));
	await expect(pagina.getByText("use até 12 caracteres")).toBeVisible();
	await expect(pagina.getByRole("button", { name: "Entrar" })).toBeDisabled();

	await entrar(pagina, "B".repeat(12));
	await expect(jogadores(pagina)).toHaveText([/^B{12}/]);
});

test("SALA-02: trocar o apelido aparece para todos, e um apelido em uso é recusado só para quem tentou", async ({
	browser,
}) => {
	const enzo = await aparelho(browser);
	const ana = await aparelho(browser);
	const link = await criarSala(enzo);
	await entrar(enzo, "Enzo");
	await ana.goto(link);
	await entrar(ana, "Ana");
	await expect(jogadores(enzo)).toHaveCount(2);

	await ana.getByLabel("Trocar apelido").fill("enzo");
	await ana.getByRole("button", { name: "Trocar" }).click();
	await expect(
		ana.getByText("Já tem alguém com esse apelido na sala."),
	).toBeVisible();
	await expect(enzo.getByText("Já tem alguém com esse apelido")).toHaveCount(0);

	await ana.getByLabel("Trocar apelido").fill("Aninha");
	await ana.getByRole("button", { name: "Trocar" }).click();
	await expect(jogadores(enzo)).toHaveText([/Enzo/, /Aninha/]);
});

test("SALA-08: recarregar a página mantém o assento", async ({ browser }) => {
	const enzo = await aparelho(browser);
	await criarSala(enzo);
	await entrar(enzo, "Enzo");
	await expect(jogadores(enzo)).toHaveText([/Enzo.*você/]);

	await enzo.reload();

	await expect(jogadores(enzo)).toHaveText([/Enzo.*líder.*você/]);
	await expect(enzo.getByLabel("Trocar apelido")).toHaveValue("Enzo");
});

test("SALA_INEXISTENTE: um link de sala que não existe mostra o aviso", async ({
	page,
}) => {
	await page.goto("/s/AAAAAAAAAAAAAAAAAAAAAA");
	await expect(
		page.getByRole("heading", { name: "Esta sala não existe" }),
	).toBeVisible();

	for (const link of ["/s/link-quebrado", "/s/abc%E0"]) {
		await page.goto(link);
		await expect(
			page.getByRole("heading", { name: "Esta sala não existe" }),
		).toBeVisible();
	}

	await page.getByRole("button", { name: "Criar outra sala" }).click();
	await expect(page.getByRole("button", { name: "Criar sala" })).toBeVisible();
});

/**
 * A página não passa da largura da tela. A medida é o clientWidth: num
 * celular, o innerWidth cresce junto com o que transborda.
 */
async function semRolagemLateral(pagina: Page) {
	const sobra = await pagina.evaluate(() => {
		const { scrollWidth, clientWidth } = document.documentElement;
		return scrollWidth - clientWidth;
	});
	expect(sobra).toBeLessThanOrEqual(0);
}

async function caixa(alvo: Locator) {
	const medida = await alvo.boundingBox();
	if (medida === null) {
		throw new Error("o elemento não está na tela");
	}
	return medida;
}

test("VIS-02: a tela inicial e o lobby aproveitam a largura da tela", async ({
	browser,
}) => {
	const pagina = await aparelho(browser);
	await pagina.goto("/");
	const largura = pagina.viewportSize()?.width ?? 0;
	const larga = largura >= 768;

	const titulo = await caixa(
		pagina.getByRole("heading", { name: "Pixel Pot" }),
	);
	const botao = await caixa(pagina.getByRole("button", { name: "Criar sala" }));
	// Em telas largas, o botão fica ao lado do nome; no celular, embaixo.
	expect(botao.x > titulo.x + titulo.width).toBe(larga);
	await semRolagemLateral(pagina);

	await criarSala(pagina);
	await entrar(pagina, "Conceição Sá");
	const lista = pagina.getByRole("list", { name: "Jogadores" });
	await expect(lista.getByText("Conceição Sá")).toBeVisible();
	const convite = await caixa(pagina.getByLabel("Link de convite"));
	const jogadoresNaTela = await caixa(lista);
	// Em telas largas, os jogadores ficam ao lado do convite.
	expect(jogadoresNaTela.x > convite.x + convite.width).toBe(larga);
	expect(jogadoresNaTela.x + jogadoresNaTela.width - convite.x).toBeGreaterThan(
		Math.min(largura, 1024) * 0.7,
	);
	await semRolagemLateral(pagina);
});
