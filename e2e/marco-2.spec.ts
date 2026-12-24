import { expect, type Page, test } from "@playwright/test";
import {
	aparelho,
	entrar,
	jogadores,
	salaCom,
	semRolagemLateral,
} from "./ajuda.ts";

/** A ordem sorteada, na tela da partida. */
function ordemDaMesa(pagina: Page) {
	return pagina
		.getByRole("list", { name: "Ordem da mesa" })
		.getByRole("listitem");
}

/** O texto de cada lugar, sem a marca de quem olha. */
function apelidosESaldos(pagina: Page) {
	return ordemDaMesa(pagina).evaluateAll((lugares) =>
		lugares.map((lugar) => lugar.textContent?.replace(/\s*você/, "")),
	);
}

test("Marco 2: o líder configura a sala, começa o jogo pelo modal, e todos veem a partida", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana", "Conceição Sá"]);
	const [enzo, ana] = paginas as [Page, Page, Page];

	// Só o líder tem as ações da sala.
	await expect(ana.getByText("Esperando Enzo começar")).toBeVisible();
	await expect(ana.getByRole("button", { name: "Começar jogo" })).toHaveCount(
		0,
	);

	await enzo.getByRole("button", { name: "Configurar" }).click();
	const configuracao = enzo.getByRole("dialog", { name: "Configurar a sala" });
	const salvar = configuracao.getByRole("button", { name: "Salvar" });
	await configuracao.getByLabel("Valor mínimo").fill("20");
	// SALA-15: o saldo inicial padrão é 50 vezes o valor mínimo.
	await expect(configuracao.getByLabel("Saldo inicial")).toHaveValue("1000");
	await configuracao.getByLabel("Saldo inicial").fill("20");
	await expect(configuracao.getByText("Fora da faixa. De 21")).toBeVisible();
	await expect(salvar).toBeDisabled();
	// SALA-05: abaixo de 10 vezes o mínimo é só um aviso.
	await configuracao.getByLabel("Saldo inicial").fill("199");
	await expect(configuracao.getByText("Saldo curto")).toBeVisible();
	await salvar.click();
	await expect(configuracao).toHaveCount(0);
	// SALA-04 e SALA-05: todos veem a configuração nova.
	for (const pagina of paginas) {
		await expect(pagina.getByText("199")).toBeVisible();
		await semRolagemLateral(pagina);
	}

	// CONF-02 e CONF-03: o modal mostra as regras e o saldo depois do ante.
	await enzo.getByRole("button", { name: "Começar jogo" }).click();
	const modal = enzo.getByRole("alertdialog", {
		name: "Começar com 3 jogadores?",
	});
	await expect(modal).toContainText("Cada um paga 20 de ante e fica com 179.");
	await expect(modal.getByRole("button", { name: "Voltar" })).toBeFocused();
	await modal.getByRole("button", { name: "Começar" }).click();

	// ORD-01: a mesma ordem sorteada em todos os aparelhos, com o ante pago.
	await expect(ordemDaMesa(enzo)).toHaveCount(3);
	const ordem = await apelidosESaldos(enzo);
	for (const pagina of paginas) {
		await expect(ordemDaMesa(pagina)).toContainText(["179", "179", "179"]);
		expect(await apelidosESaldos(pagina)).toEqual(ordem);
		await semRolagemLateral(pagina);
	}
});

test("CONF-04: confirmar um modal aberto antes de outra ação é recusado", async ({
	browser,
}) => {
	const { link, paginas } = await salaCom(browser, ["Enzo", "Ana"]);
	const [enzo] = paginas as [Page, Page];
	await enzo.getByRole("button", { name: "Começar jogo" }).click();
	const modal = enzo.getByRole("alertdialog");
	await expect(modal).toContainText("Começar com 2 jogadores?");

	const beto = await aparelho(browser);
	await beto.goto(link);
	await entrar(beto, "Beto");
	await expect(jogadores(beto)).toHaveCount(3);
	// O modal continua com o que o líder leu, e a confirmação não passa.
	await expect(modal).toContainText("Começar com 2 jogadores?");
	await modal.getByRole("button", { name: "Começar" }).click();

	await expect(
		enzo.getByText("A sala mudou antes do seu pedido."),
	).toBeVisible();
	await expect(jogadores(enzo)).toHaveCount(3);

	// Aberto de novo, com o Beto na conta, ele passa.
	await enzo.getByRole("button", { name: "Começar jogo" }).click();
	await expect(modal).toContainText("Começar com 3 jogadores?");
	await modal.getByRole("button", { name: "Começar" }).click();
	await expect(ordemDaMesa(beto)).toHaveCount(3);
});

test("CONF-02: Voltar e Esc fecham sem fazer nada, e devolvem o foco a quem abriu", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"]);
	const [enzo] = paginas as [Page, Page];
	const comecar = enzo.getByRole("button", { name: "Começar jogo" });
	const configurar = enzo.getByRole("button", { name: "Configurar" });

	await comecar.focus();
	await enzo.keyboard.press("Enter");
	await enzo
		.getByRole("alertdialog")
		.getByRole("button", { name: "Voltar" })
		.click();
	await expect(enzo.getByRole("alertdialog")).toHaveCount(0);
	await expect(comecar).toBeFocused();

	await configurar.focus();
	await enzo.keyboard.press("Enter");
	await enzo.getByLabel("Valor mínimo").fill("20");
	await enzo.keyboard.press("Escape");
	await expect(enzo.getByRole("dialog")).toHaveCount(0);
	await expect(configurar).toBeFocused();
	await expect(jogadores(enzo)).toHaveCount(2);
	await expect(enzo.getByText("500")).toBeVisible();
});

test("SALA-11: com um jogador só, o jogo não começa", async ({ browser }) => {
	const { paginas } = await salaCom(browser, ["Enzo"]);
	const [enzo] = paginas as [Page];

	await expect(
		enzo.getByRole("button", { name: "Começar jogo" }),
	).toBeDisabled();
	await expect(
		enzo.getByText("O jogo começa com pelo menos 2 jogadores."),
	).toBeVisible();
});

test("VIS-02: o jogo se declara escuro, e o tema do aparelho não muda as cores", async ({
	browser,
}) => {
	const cores = async (colorScheme: "light" | "dark") => {
		const contexto = await browser.newContext({ colorScheme });
		const pagina = await contexto.newPage();
		await pagina.goto("/");
		return pagina.evaluate(() => {
			const { colorScheme } = getComputedStyle(document.documentElement);
			const botao = document.querySelector("button") as HTMLElement;
			return {
				colorScheme,
				fundo: getComputedStyle(document.body).backgroundColor,
				texto: getComputedStyle(document.body).color,
				botao: getComputedStyle(botao).backgroundColor,
			};
		});
	};
	const escuro = await cores("dark");
	expect(await cores("light")).toEqual(escuro);
	expect(escuro.colorScheme).toBe("dark only");
});
