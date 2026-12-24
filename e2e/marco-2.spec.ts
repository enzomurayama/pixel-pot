import { expect, type Locator, type Page } from "@playwright/test";
import {
	aparelho,
	entrar,
	jogadores,
	salaCom,
	semRolagem,
	semRolagemLateral,
	test,
} from "./ajuda.ts";

/** Os outros em volta da mesa, na ordem dos turnos a partir de quem olha. */
function outros(pagina: Page) {
	return pagina
		.getByLabel("Outros jogadores, na ordem da mesa")
		.getByRole("listitem");
}

function seuLugar(pagina: Page) {
	return pagina.getByRole("region", { name: "Seu lugar" });
}

function pote(pagina: Page) {
	return pagina.getByText(/^Pote: \d/).filter({ visible: true });
}

/** A volta da mesa, de quem olha até quem fica à direita dele. */
async function volta(pagina: Page, apelidos: readonly string[]) {
	const textos = [
		await seuLugar(pagina).innerText(),
		...(await outros(pagina).allInnerTexts()),
	];
	return textos.map((texto) =>
		apelidos.find((apelido) => texto.includes(apelido)),
	);
}

/** A mesma volta, a partir do primeiro da lista de apelidos. */
function aPartirDoPrimeiro<T>(ordem: readonly T[], primeiro: T): T[] {
	const inicio = ordem.indexOf(primeiro);
	return [...ordem.slice(inicio), ...ordem.slice(0, inicio)];
}

/** Onde cada um dos outros está sentado. */
function lugares(pagina: Page) {
	return outros(pagina).evaluateAll((assentos) =>
		assentos.map((assento) => {
			const { x, y, width, height } = assento.getBoundingClientRect();
			return { x, y, width, height };
		}),
	);
}

/** Uma fonte que chega faz a mesa se medir outra vez. */
function medirDeNovo(pagina: Page) {
	return pagina.evaluate(() => {
		document.fonts.dispatchEvent(new Event("loadingdone"));
	});
}

/** Os pares de lugares que se cobrem, só com a parte que aparece de cada um. */
async function sobreposicoes(pagina: Page): Promise<string[]> {
	const cartao = await seuLugar(pagina).elementHandle();
	return outros(pagina).evaluateAll((assentos, doCartao) => {
		const lugares = assentos.map((assento) => {
			const { left, right, top, bottom } = assento.getBoundingClientRect();
			// A lista que rola corta os assentos na borda dela.
			const lista = assento.closest("[data-reserva]");
			const corte = lista?.getBoundingClientRect().bottom ?? bottom;
			return {
				nome: assento.textContent,
				left,
				right,
				top,
				bottom: Math.min(bottom, corte),
			};
		});
		const { left, right, top, bottom } = (
			doCartao as HTMLElement
		).getBoundingClientRect();
		lugares.push({ nome: "o seu", left, right, top, bottom });
		return lugares.flatMap((a, i) =>
			lugares
				.slice(i + 1)
				.filter(
					(b) =>
						a.left < b.right - 1 &&
						b.left < a.right - 1 &&
						a.top < b.bottom - 1 &&
						b.top < a.bottom - 1,
				)
				.map((b) => `${a.nome} e ${b.nome}`),
		);
	}, cartao);
}

test("Marco 2: o líder configura a sala, começa o jogo pelo modal, e todos veem a partida", async ({
	browser,
}) => {
	const apelidos = ["Enzo", "Ana", "Conceição Sá"] as const;
	const { paginas } = await salaCom(browser, apelidos);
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

	// APO-11: o ante saiu do saldo de cada um e está no pote.
	for (const [i, pagina] of paginas.entries()) {
		await expect(seuLugar(pagina)).toContainText(apelidos[i] ?? "");
		await expect(seuLugar(pagina)).toContainText("179");
		await expect(outros(pagina)).toContainText(["179", "179"]);
		await expect(pote(pagina)).toHaveText("Pote: 60");
		await semRolagem(pagina);
	}
	// ORD-01: a mesma volta em todos os aparelhos, cada um do seu lugar.
	const ordem = await volta(enzo, apelidos);
	expect(ordem.toSorted()).toEqual([...apelidos].toSorted());
	for (const [i, pagina] of paginas.entries()) {
		const vista = await volta(pagina, apelidos);
		expect(vista[0]).toBe(apelidos[i]);
		expect(aPartirDoPrimeiro(vista, "Enzo")).toEqual(ordem);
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
	await expect(outros(beto)).toHaveCount(2);
});

test("ORD-01: a mesa com 10 jogadores de apelidos longos cabe em qualquer tela, sem rolar", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, [
		"Maria Helena",
		"João Gabriel",
		"Conceição Sá",
		"Luís Otávio",
		"Ana Beatriz",
		"Gabriela Luz",
		"Sebastião M.",
		"Heloísa Melo",
		"Vitória Lins",
		"Íris Valente",
	]);
	const [lider] = paginas as [Page];
	await lider.getByRole("button", { name: "Começar jogo" }).click();
	await lider
		.getByRole("alertdialog")
		.getByRole("button", { name: "Começar" })
		.click();
	await expect(outros(lider)).toHaveCount(9);

	for (const [width, height] of [
		[360, 640],
		[640, 360],
		[820, 1180],
		[1366, 768],
	] as const) {
		await test.step(`${width}×${height}`, async () => {
			await lider.setViewportSize({ width, height });
			await expect(outros(lider)).toHaveCount(9);
			await expect(seuLugar(lider)).toBeInViewport({ ratio: 1 });
			await semRolagem(lider);
			// A medida espera a mesa se acomodar à tela nova.
			await expect.poll(() => sobreposicoes(lider)).toEqual([]);
			// As 10 pilhas do pote aparecem, também na bandeja do celular em pé.
			if (height > width) {
				await expect(
					lider.locator("[data-pilhas]").filter({ visible: true }),
				).toHaveCount(1);
			}
			// A medida não depende da anterior: refeita, dá a mesma mesa.
			const antes = await lugares(lider);
			await medirDeNovo(lider);
			expect(await lugares(lider)).toEqual(antes);
		});
	}

	// No menor celular, a lista rola, e uma medida nova não tira o foco dela.
	await lider.setViewportSize({ width: 360, height: 640 });
	const lista = lider.getByRole("group", {
		name: "Outros jogadores, na ordem da mesa",
	});
	await expect(lista).toHaveAttribute("tabindex", "0");
	await lista.focus();
	await medirDeNovo(lider);
	await expect(lista).toBeFocused();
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

/** Quem tem a vez, pela placa "sua vez" do lugar dele. */
async function daVez(paginas: readonly Page[]): Promise<Page> {
	const naVez = async () => {
		const vezes = await Promise.all(
			paginas.map((pagina) =>
				seuLugar(pagina).getByText("sua vez", { exact: true }).isVisible(),
			),
		);
		return vezes.flatMap((vez, i) => (vez ? [i] : []));
	};
	await expect.poll(async () => (await naVez()).length).toBe(1);
	return paginas[(await naVez())[0] ?? 0] as Page;
}

/** Toca numa ação e devolve o modal dela. */
async function abrirAcao(
	pagina: Page,
	acao: string,
	titulo: string,
): Promise<Locator> {
	await pagina.getByRole("button", { name: acao, exact: true }).click();
	await expect(pagina.getByRole("alertdialog", { name: titulo })).toBeVisible();
	// Pelo papel, e não pelo título, que muda com o valor do aumento.
	return pagina.getByRole("alertdialog");
}

async function confirmar(modal: Locator, rotulo: string): Promise<void> {
	await modal.getByRole("button", { name: rotulo, exact: true }).click();
	await expect(modal).toHaveCount(0);
}

/** Confirma uma ação de aposta, e espera a vez sair de quem agiu. */
async function jogar(
	pagina: Page,
	modal: Locator,
	rotulo: string,
): Promise<void> {
	await confirmar(modal, rotulo);
	await expect(
		seuLugar(pagina).getByText("sua vez", { exact: true }),
	).toHaveCount(0);
}

test("Marco 2: uma fase de apostas inteira, cada ação pelo modal, com o saldo depois dela", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana", "Beto"]);
	const [enzo] = paginas as [Page];
	await confirmar(
		await abrirAcao(enzo, "Começar jogo", "Começar com 3 jogadores?"),
		"Começar",
	);

	// VEN-05: o lembrete, em todos os aparelhos.
	for (const pagina of paginas) {
		await expect(
			pagina.getByText("Rodada 1: distribuam as cartas"),
		).toBeVisible();
	}

	// APO-02: só quem tem a vez age. Ele passa.
	const primeiro = await daVez(paginas);
	for (const pagina of paginas) {
		await expect(
			pagina.getByRole("button", { name: "Passar", exact: true }),
		).toBeEnabled({ enabled: pagina === primeiro });
	}
	const passar = await abrirAcao(primeiro, "Passar", "Passar a vez?");
	await expect(passar).toContainText("continua com 490");
	await jogar(primeiro, passar, "Passar");

	// APO-12: o aumento é o novo total, de pelo menos o valor mínimo.
	const segundo = await daVez(paginas);
	const aumentar = await abrirAcao(segundo, "Aumentar", "Aumentar para 10?");
	const total = aumentar.getByLabel("Novo total da sua aposta");
	await total.fill("9");
	await expect(aumentar).toContainText("Fora da faixa. De 10 a 490");
	await expect(
		aumentar.getByRole("button", { name: "Aumentar", exact: true }),
	).toBeDisabled();
	await total.fill("40");
	await aumentar.getByRole("button", { name: "Mais 10" }).click();
	await expect(aumentar).toContainText("Aumentar para 50?");
	await expect(aumentar).toContainText("Você paga 50 e fica com 440.");
	await jogar(segundo, aumentar, "Aumentar para 50");
	await expect(seuLugar(segundo)).toContainText("440");
	await expect(pote(segundo)).toHaveText("Pote: 80");

	const terceiro = await daVez(paginas);
	const cobrir = await abrirAcao(terceiro, "Cobrir 50", "Cobrir 50?");
	await expect(cobrir).toContainText("Você paga 50 e fica com 440.");
	await jogar(terceiro, cobrir, "Cobrir 50");
	await expect(seuLugar(terceiro)).toContainText("440");

	// APO-06: o aumento reabriu a vez de quem passou. Ele aumenta de novo.
	expect(await daVez(paginas)).toBe(primeiro);
	const outroAumento = await abrirAcao(
		primeiro,
		"Aumentar",
		"Aumentar para 60?",
	);
	await outroAumento.getByLabel("Novo total da sua aposta").fill("100");
	await jogar(primeiro, outroAumento, "Aumentar para 100");

	// Quem já apostou 50 e aumenta para 150 paga só 100.
	expect(await daVez(paginas)).toBe(segundo);
	const terceiroAumento = await abrirAcao(
		segundo,
		"Aumentar",
		"Aumentar para 110?",
	);
	await terceiroAumento.getByLabel("Novo total da sua aposta").fill("150");
	await expect(terceiroAumento).toContainText("Você paga 100 e fica com 340.");
	await jogar(segundo, terceiroAumento, "Aumentar para 150");
	await expect(seuLugar(segundo)).toContainText("340");

	// APO-11: quem sai perde o ante e o que apostou.
	expect(await daVez(paginas)).toBe(terceiro);
	const sair = await abrirAcao(terceiro, "Sair", "Sair da rodada?");
	await expect(sair).toContainText("Você perde o que já pôs no pote: 60.");
	await expect(sair).toContainText("Você fica com 440.");
	await jogar(terceiro, sair, "Sair");
	await expect(seuLugar(terceiro)).toContainText("saiu");
	await expect(terceiro.getByText("Você saiu da rodada")).toBeVisible();
	await expect(outros(primeiro).filter({ hasText: "saiu" })).toHaveCount(1);

	// APO-03: o teto é o saldo inteiro de todos, e o máximo é all-in.
	expect(await daVez(paginas)).toBe(primeiro);
	const maximo = await abrirAcao(primeiro, "All-in 490", "Ir all-in?");
	await expect(maximo).toContainText("Você paga 390 e fica com 0.");
	await jogar(primeiro, maximo, "Aumentar para 490");

	// APO-10: no teto, ninguém aumenta; cobrir fecha a fase (APO-06).
	expect(await daVez(paginas)).toBe(segundo);
	for (const acao of ["Aumentar", "All-in 490"]) {
		await expect(
			segundo.getByRole("button", { name: acao, exact: true }),
		).toBeDisabled();
	}
	const ultimo = await abrirAcao(segundo, "Cobrir 340", "Cobrir 340?");
	await expect(ultimo).toContainText("Você paga 340 e fica com 0.");
	await jogar(segundo, ultimo, "Cobrir 340");
	for (const pagina of paginas) {
		await expect(pagina.getByText("Apostas fechadas")).toBeVisible();
		await expect(pote(pagina)).toHaveText("Pote: 1.060");
		await semRolagem(pagina);
	}
});
