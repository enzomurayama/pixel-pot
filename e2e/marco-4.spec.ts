import { expect, type Locator, type Page } from "@playwright/test";
import {
	abrirAcao,
	comecar,
	confirmar,
	daVez,
	jogar,
	salaCom,
	semRolagem,
	semRolagemLateral,
	seuLugar,
	test,
} from "./ajuda.ts";

test("PERS-01: o líder liga e desliga aprimoramentos, os preços seguem o valor mínimo, e o modal de começar mostra os ativos", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"]);
	const [enzo, ana] = paginas as [(typeof paginas)[0], (typeof paginas)[0]];

	await enzo.getByRole("button", { name: /^Aprimoramentos:/ }).click();
	const catalogo = enzo.getByRole("dialog", { name: "Aprimoramentos" });
	const chaves = catalogo.getByRole("switch");
	await expect(chaves).toHaveCount(13);
	// Um botão para todos: liga o que falta e, com tudo ligado, desliga.
	await catalogo.getByRole("button", { name: "Ligar todos" }).click();
	await expect(catalogo.getByRole("switch", { checked: true })).toHaveCount(13);
	await catalogo.getByRole("button", { name: "Desligar todos" }).click();
	await expect(catalogo.getByRole("switch", { checked: true })).toHaveCount(0);

	await catalogo.getByRole("switch", { name: "Seguro" }).click();
	await catalogo.getByRole("switch", { name: "Descarte e compra" }).click();
	const seguro = catalogo.getByRole("listitem").filter({ hasText: "Seguro" });
	await expect(seguro).toContainText("2x = 20");
	await expect(seguro).toContainText("Ligado");
	await semRolagemLateral(enzo);
	await catalogo.getByRole("button", { name: "Salvar" }).click();
	await expect(catalogo).toHaveCount(0);

	// PERS-12: os preços seguem o valor mínimo, que não mexe na lista.
	await enzo.getByRole("button", { name: "Configurar" }).click();
	await enzo.getByLabel("Valor mínimo").fill("25");
	await enzo.getByRole("button", { name: "Salvar" }).click();

	// Os outros veem a mesma lista, sem poder mudar.
	await ana.getByRole("button", { name: "Aprimoramentos: 2 de 13" }).click();
	const daAna = ana.getByRole("dialog", { name: "Aprimoramentos" });
	const itens = daAna.getByRole("listitem");
	await expect(itens.filter({ hasText: "Seguro" })).toContainText("2x = 50");
	await expect(itens.filter({ hasText: "Seguro" })).toContainText("Ligado");
	await expect(itens.filter({ hasText: "Sabotagem" })).toContainText(
		"Desligado",
	);
	await expect(daAna.getByRole("switch")).toHaveCount(0);
	await expect(daAna.getByRole("button", { name: "Salvar" })).toHaveCount(0);

	// CONF-02: o resumo de quais valem até o fim da partida.
	const modal = await abrirAcao(
		enzo,
		"Começar jogo",
		"Começar com 2 jogadores?",
	);
	await expect(
		modal
			.getByRole("list", { name: "Aprimoramentos ligados" })
			.getByRole("listitem"),
	).toHaveText(["Seguro", "Descarte e compra"]);
});

/** Escolhe um aprimoramento na loja e devolve o modal de confirmação. */
async function escolher(
	pagina: Page,
	nome: string,
	alvo?: string,
): Promise<Locator> {
	await pagina.getByRole("button", { name: "Comprar", exact: true }).click();
	const loja = pagina.getByRole("dialog", { name: "Aprimoramentos" });
	await semRolagemLateral(pagina);
	await loja.getByRole("button", { name: `Comprar ${nome}` }).click();
	if (alvo !== undefined) {
		const contra = pagina.getByRole("dialog", { name: nome });
		await contra.getByRole("button", { name: alvo }).click();
	}
	const modal = pagina.getByRole("alertdialog");
	await expect(modal).toContainText(`Comprar ${nome}`);
	return modal;
}

test("APR-09: dois compram com os modais abertos ao mesmo tempo, o outro só vê as compras na revelação, e o líder confere os efeitos físicos", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana", "Beto"]);
	const [enzo, ana, beto] = paginas as [Page, Page, Page];
	await enzo.getByRole("button", { name: /^Aprimoramentos:/ }).click();
	await enzo.getByRole("button", { name: "Ligar todos" }).click();
	await enzo.getByRole("button", { name: "Salvar" }).click();
	await expect(
		enzo.getByRole("button", { name: "Aprimoramentos: 13 de 13" }),
	).toBeVisible();
	await comecar(enzo, paginas);
	await semRolagem(enzo);

	// CONF-02 e CONF-03: o custo, o alvo, o efeito e o saldo depois.
	const daAna = await escolher(ana, "Carta aberta", "Beto");
	await expect(daAna).toContainText("Comprar Carta aberta contra Beto?");
	await expect(daAna).toContainText("virada para cima");
	await expect(daAna).toContainText("Custa 15, e você fica com 475.");
	const doBeto = await escolher(beto, "Seguro");

	// CONF-04: a compra da Ana não fecha nem invalida o modal do Beto.
	await confirmar(daAna, "Comprar");
	await expect(ana.locator("main")).toContainText(
		"Você comprou Carta aberta contra Beto.",
	);
	await expect(seuLugar(ana)).toContainText("475");
	await expect(doBeto).toBeVisible();
	await confirmar(doBeto, "Comprar");
	await expect(seuLugar(beto)).toContainText("470");
	await semRolagem(beto);

	// APR-09: o Enzo sabe que falta só ele, e nada do que os outros compraram.
	const saldosAntes = enzo.locator("main");
	await expect(saldosAntes).not.toContainText("475");
	await expect(saldosAntes).not.toContainText("470");
	await expect(saldosAntes).not.toContainText("Carta aberta");
	await confirmar(
		await abrirAcao(enzo, "Não comprar", "Não comprar nada?"),
		"Não comprar",
	);

	for (let i = 0; i < paginas.length; i++) {
		const pagina = await daVez(paginas);
		await expect(
			enzo.getByRole("dialog", { name: "Compras da rodada" }),
		).toHaveCount(0);
		await expect(enzo.locator("main")).not.toContainText("475");
		await jogar(
			pagina,
			await abrirAcao(pagina, "Passar", "Passar a vez?"),
			"Passar",
		);
	}

	// APR-11 e APR-15: abre sozinha para todos, com o banner do efeito físico.
	for (const [pagina, efeito, seguro] of [
		[enzo, "Ana contra Beto", "Seguro: Beto"],
		[ana, "Você contra Beto", "Seguro: Beto"],
		[beto, "Ana contra você", "Seguro: Você"],
	] as const) {
		const revelacao = pagina.getByRole("dialog", { name: "Compras da rodada" });
		const banners = revelacao.getByRole("list", { name: "Efeitos a cumprir" });
		await expect(banners.getByRole("listitem")).toHaveCount(1);
		await expect(banners).toContainText("Carta aberta");
		await expect(banners).toContainText(efeito);
		await expect(
			revelacao.getByRole("list", { name: "Outras compras" }),
		).toHaveText(seguro);
		await semRolagemLateral(pagina);
		await revelacao.getByRole("button", { name: "Continuar" }).click();
		await expect(revelacao).toHaveCount(0);
		await semRolagem(pagina);
	}
	await expect(enzo.locator("main")).toContainText("475");
	await expect(enzo.locator("main")).toContainText("470");

	// Recarregar não abre a revelação de novo; o botão, sim.
	await beto.reload();
	await expect(beto.getByRole("button", { name: "Ver compras" })).toBeVisible();
	await expect(beto.getByRole("dialog")).toHaveCount(0);
	await beto.getByRole("button", { name: "Ver compras" }).click();
	await expect(
		beto.getByRole("dialog", { name: "Compras da rodada" }),
	).toContainText("Ana contra você");

	const iniciar = await abrirAcao(
		enzo,
		"Iniciar rodada real",
		"Iniciar a rodada real?",
	);
	await expect(
		iniciar.getByRole("list", { name: "Efeitos a cumprir" }),
	).toHaveText("Carta aberta: Ana contra Beto");
	await confirmar(iniciar, "Iniciar");
	await expect(
		enzo.getByRole("button", { name: "Declarar vencedor" }),
	).toBeVisible();
	await semRolagem(enzo);
});
