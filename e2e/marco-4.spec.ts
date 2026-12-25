import { expect } from "@playwright/test";
import { abrirAcao, salaCom, semRolagemLateral, test } from "./ajuda.ts";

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
