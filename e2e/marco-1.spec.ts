import {
	type Browser,
	devices,
	expect,
	type Page,
	test,
} from "@playwright/test";

/** Um celular novo: um contexto próprio, sem nada guardado. */
async function celular(browser: Browser, baseURL: string | undefined) {
	const { defaultBrowserType: _, ...pixel7 } = devices["Pixel 7"];
	const contexto = await browser.newContext({
		...pixel7,
		...(baseURL === undefined ? {} : { baseURL }),
	});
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

test("Marco 1: dois celulares criam a sala, entram com o apelido e veem o lobby", async ({
	browser,
	baseURL,
}) => {
	const enzo = await celular(browser, baseURL);
	const ana = await celular(browser, baseURL);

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
	// VIS-07: cada um com a sua cor de ficha, a mesma nos dois celulares.
	const cores = await coresDeFicha(enzo);
	expect(new Set(cores).size).toBe(2);
	expect(await coresDeFicha(ana)).toEqual(cores);
});

test("SALA-02: o campo aceita um apelido de 12 caracteres e recusa um de 13", async ({
	browser,
	baseURL,
}) => {
	const pagina = await celular(browser, baseURL);
	await criarSala(pagina);

	await pagina.getByLabel("Entrar na sala").fill("B".repeat(13));
	await expect(pagina.getByText("use até 12 caracteres")).toBeVisible();
	await expect(pagina.getByRole("button", { name: "Entrar" })).toBeDisabled();

	await entrar(pagina, "B".repeat(12));
	await expect(jogadores(pagina)).toHaveText([/^B{12}/]);
});

test("SALA-02: trocar o apelido aparece para todos, e um apelido em uso é recusado só para quem tentou", async ({
	browser,
	baseURL,
}) => {
	const enzo = await celular(browser, baseURL);
	const ana = await celular(browser, baseURL);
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

test("SALA-08: recarregar a página mantém o assento", async ({
	browser,
	baseURL,
}) => {
	const enzo = await celular(browser, baseURL);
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
