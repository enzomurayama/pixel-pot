import { expect, type Locator, type Page } from "@playwright/test";
import {
	aparelho,
	criarSala,
	entrar,
	jogadores,
	semRolagemLateral,
	test,
} from "./ajuda.ts";

/** Pede outro apelido no modal, que já está aberto. */
async function trocarApelido(modal: Locator, apelido: string) {
	await modal.getByLabel("Seu apelido").fill(apelido);
	await modal.getByRole("button", { name: "Trocar" }).click();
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

	await pagina.getByLabel("Seu apelido").fill("B".repeat(13));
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

	await ana.getByRole("button", { name: "Ana: trocar apelido" }).click();
	const modal = ana.getByRole("dialog", { name: "Trocar apelido" });
	await trocarApelido(modal, "enzo");
	await expect(
		ana.getByText("Já tem alguém com esse apelido na sala."),
	).toBeVisible();
	await expect(enzo.getByText("Já tem alguém com esse apelido")).toHaveCount(0);

	// Recusado, o modal continua aberto, com o que ela digitou.
	await expect(modal.getByLabel("Seu apelido")).toHaveValue("enzo");
	await trocarApelido(modal, "Aninha");
	await expect(modal).toHaveCount(0);
	await expect(jogadores(enzo)).toHaveText([/Enzo/, /Aninha/]);
});

test("SALA-08: recarregar a página mantém o assento", async ({ browser }) => {
	const enzo = await aparelho(browser);
	await criarSala(enzo);
	await entrar(enzo, "Enzo");
	await expect(jogadores(enzo)).toHaveText([/Enzo.*você/]);

	await enzo.reload();

	await expect(jogadores(enzo)).toHaveText([/Enzo.*líder.*você/]);
	await expect(
		enzo.getByRole("button", { name: "Enzo: trocar apelido" }),
	).toBeVisible();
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

test("VIS-07: a inicial fica no centro da ficha", async ({ browser }) => {
	const pagina = await aparelho(browser);
	await criarSala(pagina);
	await entrar(pagina, "Enzo");
	const medalhao = jogadores(pagina).locator("[data-cor]");
	await expect(medalhao).toHaveCount(1);

	// A letra tem lado ímpar num bloco par: o meio dela fica meio pixel da arte
	// antes do meio do bloco. A folga é a do encaixe nos pixels do aparelho.
	const desvio = () =>
		medalhao.evaluate((elemento) => {
			const [ficha, letra] = Array.from(
				elemento.querySelectorAll(".arte"),
				(peca) => peca.getBoundingClientRect(),
			);
			const u = Number.parseFloat(
				getComputedStyle(document.documentElement).getPropertyValue("--u"),
			);
			if (ficha === undefined || letra === undefined) {
				return Number.POSITIVE_INFINITY;
			}
			const distancia = (a: number, b: number) => Math.abs((b - u / 2 - a) / u);
			return Math.max(
				distancia(ficha.x + ficha.width / 2, letra.x + letra.width / 2),
				distancia(ficha.y + ficha.height / 2, letra.y + letra.height / 2),
			);
		});
	await expect.poll(desvio).toBeLessThan(0.25);
});
