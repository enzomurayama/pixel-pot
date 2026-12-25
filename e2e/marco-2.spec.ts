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
		// O que fica na borda da mesa também não cobre ninguém.
		for (const [nome, seletor] of [
			["a chave", "[aria-label='Controles do líder']"],
			["a bandeja", ".bandeja"],
		] as const) {
			const peca = document.querySelector(seletor);
			if (peca !== null) {
				const { left, right, top, bottom } = peca.getBoundingClientRect();
				lugares.push({ nome, left, right, top, bottom });
			}
		}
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
	await lerComeco(paginas, { ante: 20, antes: 199, depois: 179 });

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
	await lerComeco([beto]);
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
	await lerComeco([lider]);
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

/**
 * O aviso do começo da partida, em todos os aparelhos: o lembrete das cartas
 * (VEN-05) e o ante, que sai sozinho do saldo (APO-11).
 */
async function lerComeco(
	paginas: readonly Page[],
	{ ante, antes, depois } = { ante: 10, antes: 500, depois: 490 },
): Promise<void> {
	for (const pagina of paginas) {
		const modal = pagina.getByRole("dialog", { name: "Começou a partida" });
		await expect(modal).toContainText("Rodada 1: distribuam as cartas");
		await expect(modal).toContainText(`cada um pôs ${ante} no pote.`);
		await expect(modal).toContainText(
			`Seu saldo foi de ${antes} para ${depois}.`,
		);
		await modal.getByRole("button", { name: "Continuar" }).click();
		await expect(modal).toHaveCount(0);
	}
}

/** O líder começa o jogo pelo modal, e todos leem o aviso do começo. */
async function comecar(lider: Page, paginas: readonly Page[]): Promise<void> {
	await confirmar(
		await abrirAcao(
			lider,
			"Começar jogo",
			`Começar com ${paginas.length} jogadores?`,
		),
		"Começar",
	);
	await lerComeco(paginas);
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
	await comecar(enzo, paginas);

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

/** Todos passam, um de cada vez, e a fase de apostas fecha. */
async function todosPassam(paginas: readonly Page[]): Promise<void> {
	for (const _ of paginas) {
		const pagina = await daVez(paginas);
		const modal = await abrirAcao(pagina, "Passar", "Passar a vez?");
		await jogar(pagina, modal, "Passar");
	}
}

/** Fecha o resultado da rodada em todos os aparelhos, depois de conferido. */
async function lerResultado(
	paginas: readonly Page[],
	rodada: number,
	conferir: (modal: Locator, i: number) => Promise<void>,
): Promise<void> {
	for (const [i, pagina] of paginas.entries()) {
		const modal = pagina.getByRole("dialog", {
			name: `Fim da rodada ${rodada}`,
		});
		await conferir(modal, i);
		// VEN-05: a rodada seguinte já começou.
		await expect(modal).toContainText(
			`Rodada ${rodada + 1}: distribuam as cartas`,
		);
		// APO-11: o ante dela já saiu, e quem lê vê o saldo antes e depois. Quem
		// está fora da partida só vê que os outros pagaram.
		await expect(modal).toContainText("cada um pôs 10 no pote.");
		const saldo = /Seu saldo foi de ([\d.]+) para ([\d.]+)\./
			.exec(await modal.innerText())
			?.slice(1)
			.map((valor) => Number(valor.replace(".", "")));
		await modal.getByRole("button", { name: "Continuar" }).click();
		await expect(modal).toHaveCount(0);
		if (saldo === undefined) {
			await expect(seuLugar(pagina)).toContainText("eliminado");
		} else {
			const [antes, depois] = saldo as [number, number];
			expect(antes - depois).toBe(10);
			await expect(seuLugar(pagina)).toContainText(
				depois.toLocaleString("pt-BR"),
			);
		}
	}
}

/** O líder inicia a rodada real, marca quem venceu e confirma. */
async function declarar(
	lider: Page,
	vencedores: readonly string[],
	conferir: (modal: Locator) => Promise<void>,
): Promise<void> {
	await confirmar(
		await abrirAcao(lider, "Iniciar rodada real", "Iniciar a rodada real?"),
		"Iniciar",
	);
	const modal = await abrirAcao(lider, "Declarar vencedor", "Quem venceu?");
	await expect(modal.getByRole("button", { name: "Declarar" })).toBeDisabled();
	for (const vencedor of vencedores) {
		await candidato(modal, vencedor).click();
	}
	await conferir(modal);
	await confirmar(modal, "Declarar");
}

/** O botão de um jogador que pode ter vencido, com o saldo dele depois. */
function candidato(modal: Locator, apelido: string): Locator {
	return modal.getByRole("button", { name: apelido });
}

/** O líder abre os controles, escolhe um jogador e uma ação sobre ele. */
async function controle(
	lider: Page,
	apelido: string,
	acao: string,
	titulo: string,
): Promise<Locator> {
	await lider.getByRole("button", { name: "Controles do líder" }).click();
	const menu = lider.getByRole("dialog", { name: "Controles do líder" });
	await menu.getByRole("button", { name: apelido }).click();
	await menu.getByRole("button", { name: acao }).click();
	const modal = lider.getByRole("alertdialog", { name: titulo });
	await expect(modal).toBeVisible();
	return modal;
}

/** ELI-05: o espectador não tem nenhuma ação, só a saída da sala (SALA-16). */
async function soPodeSair(pagina: Page): Promise<void> {
	await expect(pagina.getByRole("button")).toHaveCount(1);
	await expect(
		pagina.getByRole("button", { name: "Sair da sala" }),
	).toBeVisible();
}

/** O saldo de um jogador numa lista de saldos. */
function saldoDe(onde: Locator, apelido: string): Locator {
	return onde.getByRole("listitem").filter({ hasText: apelido });
}

test("Marco 2: vitória, empate, rodada anulada, o fim por saldo e a nova partida", async ({
	browser,
}) => {
	test.slow();
	const { paginas } = await salaCom(browser, ["Enzo", "Ana", "Beto"]);
	const [enzo, ana, beto] = paginas as [Page, Page, Page];
	await comecar(enzo, paginas);

	await test.step("rodada 1: Ana vence (VEN-02)", async () => {
		await todosPassam(paginas);
		// VEN-01: só o líder inicia a rodada real.
		await expect(
			ana.getByText("Esperando Enzo iniciar a rodada real"),
		).toBeVisible();
		await expect(
			ana.getByRole("button", { name: "Iniciar rodada real" }),
		).toHaveCount(0);
		await declarar(enzo, ["Ana"], async (modal) => {
			// CONF-03: o saldo de cada um, já com o ante da rodada seguinte.
			await expect(candidato(modal, "Ana")).toContainText("510");
			await expect(candidato(modal, "Enzo")).toContainText("480");
			await expect(candidato(modal, "Beto")).toContainText("480");
		});
		await lerResultado(paginas, 1, (modal, i) =>
			expect(modal).toContainText(
				i === 1 ? "Você venceu e levou 30." : "Ana venceu e levou 30.",
			),
		);
		await expect(seuLugar(ana)).toContainText("510");
		await expect(seuLugar(beto)).toContainText("480");
	});

	await test.step("rodada 2: empate (VEN-04)", async () => {
		// APO-03: o teto é o saldo inteiro só de quem tem a menor pilha.
		await expect(ana.getByRole("button", { name: "Máximo 480" })).toBeVisible();
		await expect(
			beto.getByRole("button", { name: "All-in 480" }),
		).toBeVisible();
		await todosPassam(paginas);
		await declarar(enzo, ["Enzo", "Beto"], (modal) =>
			expect(modal).toContainText("Empate: Beto e você dividem 30."),
		);
		await lerResultado(paginas, 2, async (modal, i) => {
			await expect(modal).toContainText(
				i === 1
					? /Empate: (Enzo e Beto|Beto e Enzo) dividem 30\./
					: /Empate: (Enzo|Beto) e você dividem 30\./,
			);
			await expect(saldoDe(modal, "Beto")).toContainText("+15");
		});
		await expect(seuLugar(enzo)).toContainText("485");
	});

	await test.step("rodada 3: anulada (VEN-06)", async () => {
		await todosPassam(paginas);
		await confirmar(
			await abrirAcao(enzo, "Iniciar rodada real", "Iniciar a rodada real?"),
			"Iniciar",
		);
		const anular = await abrirAcao(enzo, "Anular rodada", "Anular a rodada?");
		await expect(saldoDe(anular, "Enzo")).toContainText("485");
		await expect(saldoDe(anular, "Ana")).toContainText("500");
		await confirmar(anular, "Anular");
		await lerResultado(paginas, 3, (modal) =>
			expect(modal).toContainText("Rodada anulada"),
		);
		await expect(seuLugar(enzo)).toContainText("485");
	});

	await test.step("rodada 4: tudo no pote, e Beto é eliminado (ELI-01)", async () => {
		const primeiro = await daVez(paginas);
		const maximo = await abrirAcao(
			primeiro,
			primeiro === ana ? "Máximo 485" : "All-in 485",
			primeiro === ana ? "Apostar o máximo?" : "Ir all-in?",
		);
		await jogar(primeiro, maximo, "Aumentar para 485");
		for (const _ of [1, 2]) {
			const pagina = await daVez(paginas);
			const cobrir = await abrirAcao(pagina, "Cobrir 485", "Cobrir 485?");
			await jogar(pagina, cobrir, "Cobrir 485");
		}
		await declarar(enzo, ["Enzo"], async (modal) => {
			await expect(candidato(modal, "Enzo")).toContainText("1.475");
			await expect(candidato(modal, "Beto")).toContainText("eliminado");
		});
		await lerResultado(paginas, 4, (modal, i) =>
			expect(modal).toContainText(
				`${i === 2 ? "Você" : "Beto"} ficou com menos que o valor mínimo`,
			),
		);
		// ELI-05: ele vê a mesa, sem ações; os outros o veem riscado.
		await expect(beto.getByText("Fora da partida")).toBeVisible();
		await soPodeSair(beto);
		await expect(outros(ana).filter({ hasText: "Beto" })).toContainText(
			"eliminado",
		);
	});

	await test.step("rodada 5: Ana fica sem o mínimo, e Enzo vence", async () => {
		await todosPassam([enzo, ana]);
		await declarar(enzo, ["Enzo"], (modal) =>
			expect(modal).toContainText("A partida acaba: você vence."),
		);
		for (const [i, pagina] of paginas.entries()) {
			await expect(
				pagina.getByText(
					i === 0 ? "Você venceu a partida!" : "Enzo venceu a partida!",
				),
			).toBeVisible();
			await expect(
				saldoDe(pagina.getByLabel("Saldo de cada um no fim"), "Enzo"),
			).toContainText("1.495");
			await semRolagemLateral(pagina);
		}
	});

	await test.step("a volta ao lobby, para uma nova partida (SALA-14)", async () => {
		await expect(
			ana.getByRole("button", { name: "Voltar ao lobby" }),
		).toHaveCount(0);
		await expect(ana.getByText("Esperando Enzo")).toBeVisible();
		await expect(
			ana.getByText("Quem lidera a sala leva todos de volta ao lobby"),
		).toBeVisible();
		const lobby = await abrirAcao(enzo, "Voltar ao lobby", "Voltar ao lobby?");
		await expect(lobby).toContainText("Cada um recomeça com 500.");
		await confirmar(lobby, "Ir ao lobby");
		for (const pagina of paginas) {
			await expect(jogadores(pagina)).toHaveCount(3);
			await expect(pagina.getByText("500")).toBeVisible();
		}
	});

	await test.step("a liderança passa a Ana, no lobby (LID-03)", async () => {
		await confirmar(
			await controle(
				enzo,
				"Ana",
				"Passar a liderança",
				"Passar a liderança a Ana?",
			),
			"Passar",
		);
		await expect(
			ana.getByText("Agora a liderança da sala é sua."),
		).toBeVisible();
		await expect(
			enzo.getByRole("button", { name: "Controles do líder" }),
		).toHaveCount(0);
		await comecar(ana, paginas);
	});

	await test.step("Ana elimina Beto, que vira espectador (ELI-06, ELI-05)", async () => {
		const eliminar = await controle(
			ana,
			"Beto",
			"Eliminar da partida",
			"Eliminar Beto?",
		);
		await expect(eliminar).toContainText("Beto perde o saldo de 490");
		await confirmar(eliminar, "Eliminar");
		await expect(
			beto.getByText("O líder eliminou você da partida."),
		).toBeVisible();
		await expect(beto.getByText("Você continua vendo a mesa")).toBeVisible();
		await soPodeSair(beto);
		await expect(outros(enzo).filter({ hasText: "Beto" })).toContainText(
			"eliminado",
		);
		// O que ele já tinha posto continua no pote.
		await expect(pote(enzo)).toHaveText("Pote: 30");
	});

	await test.step("Ana declara Enzo o vencedor da partida (ELI-07)", async () => {
		const declarar = await controle(
			ana,
			"Enzo",
			"Declarar vencedor da partida",
			"Enzo vence a partida?",
		);
		// A rodada é anulada antes: o ante volta.
		await expect(saldoDe(declarar, "Enzo")).toContainText("500");
		await expect(declarar).toContainText("A partida acaba: Enzo vence.");
		await confirmar(declarar, "Declarar");
		await expect(enzo.getByText("Você venceu a partida!")).toBeVisible();
		for (const pagina of [ana, beto]) {
			await expect(pagina.getByText("Enzo venceu a partida!")).toBeVisible();
		}
	});
});

test("APO-11: o aviso do ante espera cada aparelho ler, e só aparece uma vez", async ({
	browser,
}) => {
	const { link, paginas } = await salaCom(browser, ["Enzo", "Beto", "Ana"]);
	const [enzo, beto, ana] = paginas as [Page, Page, Page];
	const aviso = (pagina: Page) =>
		pagina.getByRole("dialog", { name: "Começou a partida" });
	const comecarSemAna = async () => {
		await confirmar(
			await abrirAcao(enzo, "Começar jogo", "Começar com 3 jogadores?"),
			"Começar",
		);
		await lerComeco([enzo, beto]);
	};

	// Ana não lê, e a página dela recarrega depois.
	await comecarSemAna();
	await expect(aviso(ana)).toBeVisible();
	await ana.reload();
	await lerComeco([ana]);

	// Quem já leu não vê de novo.
	const primeiro = await daVez(paginas);
	await jogar(
		primeiro,
		await abrirAcao(primeiro, "Passar", "Passar a vez?"),
		"Passar",
	);
	for (const pagina of paginas) {
		await pagina.reload();
		await expect(seuLugar(pagina)).toContainText("490");
		await expect(aviso(pagina)).toHaveCount(0);
	}

	// Sem Ana, a partida acaba na rodada 1, e outra começa, na mesma rodada.
	await ana.goto("about:blank");
	await confirmar(
		await controle(
			enzo,
			"Ana",
			"Declarar vencedor da partida",
			"Ana vence a partida?",
		),
		"Declarar",
	);
	await confirmar(
		await abrirAcao(enzo, "Voltar ao lobby", "Voltar ao lobby?"),
		"Ir ao lobby",
	);
	await comecarSemAna();
	await ana.goto(link);
	await lerComeco([ana]);
});

test("APO-09: quem fica só na rodada vence na hora, sem rodada real", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"]);
	const [enzo] = paginas as [Page];
	await comecar(enzo, paginas);
	const quemSai = await daVez(paginas);
	const sair = await abrirAcao(quemSai, "Sair", "Sair da rodada?");
	await expect(sair).toContainText("fica só na rodada e leva o pote");
	// Já com o ante da rodada seguinte: 500 - 10 - 10.
	await expect(sair).toContainText("Você fica com 480");
	await confirmar(sair, "Sair");
	const quemFica = paginas.find((pagina) => pagina !== quemSai) as Page;
	await lerResultado([quemFica, quemSai], 1, (modal, i) =>
		expect(modal).toContainText(
			i === 0
				? "Só você continuou na rodada e levou 20."
				: /Só (Enzo|Ana) continuou na rodada e levou 20\./,
		),
	);
	await expect(seuLugar(quemFica)).toContainText("500");
	await expect(seuLugar(quemSai)).toContainText("480");
});

test("ELI-06: se a eliminação acaba a rodada, o aviso vem depois do resultado", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana", "Beto"]);
	const [enzo, ana, beto] = paginas as [Page, Page, Page];
	await comecar(enzo, paginas);
	// Alguém que não é o Beto sai, e ficam dois na rodada.
	if ((await daVez(paginas)) === beto) {
		await jogar(
			beto,
			await abrirAcao(beto, "Passar", "Passar a vez?"),
			"Passar",
		);
	}
	const quemSai = await daVez([enzo, ana]);
	await confirmar(await abrirAcao(quemSai, "Sair", "Sair da rodada?"), "Sair");
	await expect(seuLugar(quemSai)).toContainText("saiu");

	const eliminar = await controle(
		enzo,
		"Beto",
		"Eliminar da partida",
		"Eliminar Beto?",
	);
	await expect(eliminar).toContainText("só na rodada e leva o pote de 30");
	await confirmar(eliminar, "Eliminar");

	const aviso = beto.getByText("O líder eliminou você da partida.");
	await lerResultado([beto], 1, async (modal) => {
		await expect(modal).toBeVisible();
		await expect(aviso).toHaveCount(0);
	});
	await expect(aviso).toBeVisible();
	await expect(beto.getByText("Você continua vendo a mesa")).toBeVisible();
});

test("LID-01: o líder eliminado não aposta mais, mas continua controlando a rodada", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana", "Beto"]);
	const [enzo, , beto] = paginas as [Page, Page, Page];
	await comecar(enzo, paginas);
	// Beto sai; Enzo e Ana põem tudo no pote, e Ana vence.
	let apostou = false;
	for (const _ of paginas) {
		const pagina = await daVez(paginas);
		if (pagina === beto) {
			const sair = await abrirAcao(pagina, "Sair", "Sair da rodada?");
			await jogar(pagina, sair, "Sair");
		} else if (apostou) {
			const cobrir = await abrirAcao(pagina, "Cobrir 490", "Cobrir 490?");
			await jogar(pagina, cobrir, "Cobrir 490");
		} else {
			const maximo = await abrirAcao(pagina, "All-in 490", "Ir all-in?");
			await jogar(pagina, maximo, "Aumentar para 490");
			apostou = true;
		}
	}
	await declarar(enzo, ["Ana"], async (modal) => {
		// VEN-03: quem saiu da rodada não pode vencer, mas o saldo dele aparece.
		await expect(candidato(modal, "Beto")).toHaveCount(0);
		await expect(saldoDe(modal, "Beto")).toContainText("480");
	});
	await lerResultado(paginas, 1, (modal, i) =>
		expect(modal).toContainText(
			`${i === 0 ? "Você" : "Enzo"} ficou com menos que o valor mínimo`,
		),
	);

	await expect(enzo.getByText("Fora da partida")).toBeVisible();
	await todosPassam(paginas.slice(1));
	await declarar(enzo, ["Beto"], async (modal) => {
		await expect(candidato(modal, "Enzo")).toHaveCount(0);
		await expect(saldoDe(modal, "Enzo")).toHaveCount(0);
	});
	await lerResultado(paginas, 2, (modal, i) =>
		expect(modal).toContainText(
			i === 2 ? "Você venceu e levou 20." : "Beto venceu e levou 20.",
		),
	);
});

test("INA-03: o tempo do turno acaba com o modal aberto, e o jogador sai da rodada", async ({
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
	await comecar(enzo, paginas);

	const lento = await daVez(paginas);
	const seguinte = paginas.find((pagina) => pagina !== lento) as Page;
	// O tempo corre para todos, e continua à vista no modal.
	await expect(lento.getByRole("timer")).toHaveText(/^Faltam 1\d s$/);
	await expect(seguinte.getByRole("timer")).toHaveText(/^Faltam 1\d s$/);
	const modal = await abrirAcao(lento, "Passar", "Passar a vez?");
	await expect(modal.getByRole("timer")).toHaveText(/^Faltam \d+ s$/);

	await expect(modal).toHaveCount(0, { timeout: 20_000 });
	await expect(lento.getByText("Você saiu da rodada")).toBeVisible();
	// A vez passou, com o tempo inteiro de novo.
	const outro = await daVez(paginas);
	expect(outro).not.toBe(lento);
	await expect(outro.getByRole("timer")).toHaveText(/^Faltam 1\d s$/);
});

test("INA-04: o líder remove um jogador no lobby, que pode voltar, e outro durante a partida", async ({
	browser,
}) => {
	const { link, paginas } = await salaCom(browser, ["Enzo", "Ana", "Beto"]);
	const [enzo, ana, beto] = paginas as [Page, Page, Page];

	// Voltar fecha tudo sem fazer nada, e o foco volta à chave.
	const desistir = await controle(
		enzo,
		"Beto",
		"Remover da sala",
		"Remover Beto da sala?",
	);
	const voltar = desistir.getByRole("button", { name: "Voltar" });
	await expect(voltar).toBeFocused();
	await voltar.click();
	await expect(desistir).toHaveCount(0);
	await expect(
		enzo.getByRole("button", { name: "Controles do líder" }),
	).toBeFocused();

	await confirmar(
		await controle(enzo, "Beto", "Remover da sala", "Remover Beto da sala?"),
		"Remover",
	);
	await expect(beto.getByText("o líder tirou você")).toBeVisible();
	await expect(jogadores(enzo)).toHaveCount(2);
	await entrar(beto, "Beto");
	// Na tela dele: só então o aparelho já tem o token da sessão (SALA-08).
	await expect(jogadores(beto)).toHaveCount(3);

	// LID-03: a liderança não passa a quem está desconectado.
	await beto.goto("about:blank");
	await confirmar(
		await controle(
			enzo,
			"Beto",
			"Passar a liderança",
			"Passar a liderança a Beto?",
		),
		"Passar",
	);
	await expect(enzo.getByText("Esse jogador está desconectado.")).toBeVisible();
	await beto.goto(link);
	await expect(jogadores(beto)).toHaveCount(3);

	await comecar(enzo, paginas);
	await expect(outros(enzo)).toHaveCount(2);
	const remover = await controle(
		enzo,
		"Ana",
		"Remover da sala",
		"Remover Ana da sala?",
	);
	await expect(remover).toContainText("o saldo de 490 sai do jogo");
	await confirmar(remover, "Remover");
	await expect(outros(enzo)).toHaveCount(1);
	// O ante dela continua no pote, e ela, sem assento, não vê mais a mesa.
	await expect(pote(enzo)).toHaveText("Pote: 30");
	await expect(ana.getByText("o líder tirou você")).toBeVisible();
	await expect(seuLugar(ana)).toHaveCount(0);

	// ELI-06 e APO-09: se só sobra um, ele vence a rodada e a partida.
	const eliminar = await controle(
		enzo,
		"Beto",
		"Eliminar da partida",
		"Eliminar Beto?",
	);
	await expect(eliminar).toContainText("Você fica só na rodada e leva o pote");
	await expect(eliminar).toContainText("A partida acaba: você vence.");
	await confirmar(eliminar, "Eliminar");
	await expect(enzo.getByText("Você venceu a partida!")).toBeVisible();
	await expect(beto.getByText("Enzo venceu a partida!")).toBeVisible();
});

test("SALA-16: qualquer jogador sai da sala, no lobby e durante a partida, também o líder", async ({
	browser,
}) => {
	const { link, paginas } = await salaCom(browser, ["Enzo", "Ana", "Beto"]);
	const [enzo, ana, beto] = paginas as [Page, Page, Page];
	const foraDaSala = async (pagina: Page) => {
		await expect(pagina.getByText("Você saiu da sala.")).toBeVisible();
		await expect(
			pagina.getByRole("button", { name: "Criar sala" }),
		).toBeVisible();
	};

	// No lobby, dá para voltar pelo link.
	const noLobby = await abrirAcao(beto, "Sair da sala", "Sair da sala?");
	await expect(noLobby).toContainText("dá para voltar pelo link");
	await confirmar(noLobby, "Sair da sala");
	await foraDaSala(beto);
	await expect(jogadores(enzo)).toHaveCount(2);
	await beto.goto(link);
	await entrar(beto, "Beto");
	await expect(jogadores(beto)).toHaveCount(3);
	await expect(jogadores(enzo)).toHaveCount(3);

	// Na partida, o líder sai: o ante dele fica no pote, e a liderança passa.
	await comecar(enzo, paginas);
	await enzo.getByRole("button", { name: "Controles do líder" }).click();
	const doLider = await abrirAcao(enzo, "Sair da sala", "Sair da sala?");
	await expect(doLider).toContainText("o seu saldo de 490 sai do jogo");
	await expect(doLider).toContainText(
		"A liderança passa para outro jogador conectado.",
	);
	await confirmar(doLider, "Sair da sala");
	await foraDaSala(enzo);
	await expect(ana.getByText("Agora a liderança da sala é sua.")).toBeVisible();
	await expect(outros(ana)).toHaveCount(1);
	await expect(pote(ana)).toHaveText("Pote: 30");
	await enzo.goto(link);
	await expect(seuLugar(enzo)).toHaveCount(0);
	await expect(enzo.getByLabel("Seu apelido")).toHaveCount(0);

	// APO-09: se só sobra um, ele vence a rodada e a partida.
	const ultimo = await abrirAcao(beto, "Sair da sala", "Sair da sala?");
	await expect(ultimo).toContainText("Ana fica só na rodada e leva o pote");
	await confirmar(ultimo, "Sair da sala");
	await foraDaSala(beto);
	await expect(ana.getByText("Você venceu a partida!")).toBeVisible();

	// Só ela na sala: o canto tem só a saída.
	await expect(
		ana.getByRole("button", { name: "Controles do líder" }),
	).toHaveCount(0);
	await confirmar(
		await abrirAcao(ana, "Sair da sala", "Sair da sala?"),
		"Sair da sala",
	);
	await foraDaSala(ana);

	// A sala vazia volta ao lobby, e quem entra lidera.
	await enzo.goto(link);
	await entrar(enzo, "Enzo");
	await expect(jogadores(enzo)).toHaveCount(1);
	await expect(enzo.getByRole("button", { name: "Configurar" })).toBeVisible();
});
