import { expect, type Locator, type Page } from "@playwright/test";
import {
	abrirAcao,
	aparelho,
	comecar,
	confirmar,
	criarSala,
	daVez,
	entrar,
	jogadores,
	salaCom,
	semRolagemLateral,
	seuLugar,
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

test("SALA-17: o manual abre no lobby, para o líder e para o visitante, com os números da sala", async ({
	browser,
}) => {
	const enzo = await aparelho(browser);
	const visitante = await aparelho(browser);
	const link = await criarSala(enzo);
	await entrar(enzo, "Enzo");
	await enzo.getByRole("button", { name: "Configurar" }).click();
	await enzo.getByLabel("Valor mínimo").fill("20");
	await enzo.getByLabel("Saldo inicial").fill("800");
	await enzo.getByLabel("Tempo de turno").fill("45");
	await enzo.getByRole("button", { name: "Salvar" }).click();
	await expect(enzo.getByRole("dialog")).toHaveCount(0);
	await visitante.goto(link);

	for (const pagina of [enzo, visitante]) {
		const botao = pagina.getByRole("button", { name: "Como jogar" });
		await botao.click();
		const manual = pagina.getByRole("dialog", { name: "Como jogar" });
		await expect(manual).toContainText("Cada um começa com 800.");

		const abrir = (assunto: string) =>
			manual.locator("summary", { hasText: assunto }).click();
		await expect(manual.getByText("o app cobra 20 de cada um")).toBeHidden();
		await abrir("A rodada, passo a passo");
		await expect(manual.getByText("o app cobra 20 de cada um")).toBeVisible();
		await abrir("O tempo e a votação");
		await expect(
			manual.getByText("Cada vez dura até 45 segundos"),
		).toBeVisible();
		// O custo padrão da votação é de 5 vezes o valor mínimo (SALA-10).
		await expect(manual.getByText("pode pagar 100 e abrir")).toBeVisible();

		// Com tudo aberto, só o meio rola, e o botão continua à vista.
		for (const assunto of [
			"As apostas",
			"Os aprimoramentos",
			"Quem vence e quem sai",
			"Quem lidera a sala",
			"Entrar, voltar e trocar de celular",
		]) {
			await abrir(assunto);
		}
		// O último, embaixo de tudo, rola até o texto dele aparecer.
		await expect(manual.getByText("Cabem até 10 pessoas")).toBeInViewport();
		await semRolagemLateral(pagina);
		const voltar = manual.getByRole("button", { name: "Voltar" });
		await expect(voltar).toBeInViewport({ ratio: 1 });
		await voltar.click();
		await expect(manual).toHaveCount(0);
		await expect(botao).toBeFocused();
	}
});

test("se a tela quebra, o app diz o que fazer em vez de ficar em branco, e recarregar mantém o assento", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"]);
	await comecar(paginas[0] as Page, paginas);
	const naVez = await daVez(paginas);
	const seguinte = paginas.find((pagina) => pagina !== naVez) as Page;
	// O tradutor do navegador troca os textos de lugar, e o React quebra ao
	// atualizar a tela: a página pede para ficar de fora.
	await expect(seguinte.locator("html")).toHaveAttribute("translate", "no");
	await seguinte.evaluate(() => {
		const traduzir = (raiz: Node) => {
			const andarilho = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
			const textos: Text[] = [];
			while (andarilho.nextNode()) {
				textos.push(andarilho.currentNode as Text);
			}
			for (const texto of textos) {
				if (texto.data.trim() !== "" && !texto.parentElement?.closest("font")) {
					const traduzido = document.createElement("font");
					traduzido.textContent = texto.data;
					texto.replaceWith(traduzido);
				}
			}
		};
		traduzir(document.body);
		new MutationObserver((mudancas) => {
			for (const { addedNodes } of mudancas) {
				addedNodes.forEach(traduzir);
			}
		}).observe(document.body, { childList: true, subtree: true });
	});
	await confirmar(await abrirAcao(naVez, "Passar", "Passar a vez?"), "Passar");

	await expect(
		seguinte.getByRole("heading", { name: "Algo deu errado" }),
	).toBeVisible();
	await seguinte.getByRole("button", { name: "Recarregar" }).click();
	await expect(seuLugar(seguinte)).toBeVisible();
});

test("ARQ-09: sem conseguir conectar, o app avisa e tenta de novo a cada 2 s, para não perder o turno de 10 s da INA-05", async ({
	browser,
}) => {
	const enzo = await aparelho(browser);
	const link = await criarSala(enzo);
	const ana = await aparelho(browser);
	const tentativas: number[] = [];
	let semRede = true;
	await ana.routeWebSocket(/\/parties\/sala\//, (cliente) => {
		tentativas.push(Date.now());
		if (semRede) {
			cliente.close({ code: 1011 });
		} else {
			cliente.connectToServer();
		}
	});
	await ana.goto(link);
	await expect(
		ana.getByText("Não deu para conectar à sala. O app continua tentando."),
	).toBeVisible();
	await expect
		.poll(() => tentativas.length, { timeout: 15_000 })
		.toBeGreaterThan(4);
	const esperas = tentativas.slice(1).map((t, i) => t - (tentativas[i] ?? t));
	expect(Math.max(...esperas)).toBeLessThan(2_900);

	semRede = false;
	await entrar(ana, "Ana");
	await expect(jogadores(ana)).toContainText("Ana");
});

test("SALA-01: o link da sala tem prévia ao ser compartilhado, e a aba tem ícone", async ({
	page,
	request,
	baseURL,
}) => {
	const link = await criarSala(page);
	const html = await (await request.get(link)).text();
	const conteudo = (propriedade: string) =>
		new RegExp(`<meta property="${propriedade}" content="([^"]+)"`).exec(
			html,
		)?.[1];
	expect(conteudo("og:title")).toBe("Pixel Pot");
	expect(conteudo("og:description")).toContain("As fichas ficam no celular");
	// Quem monta a prévia só aceita a imagem com o endereço inteiro.
	const imagem = new URL(conteudo("og:image") ?? "");
	expect(imagem.origin).toBe("https://pixel-pot.enzomurayama.workers.dev");

	const icone = await page.locator("link[rel=icon]").getAttribute("href");
	for (const caminho of [imagem.pathname, icone ?? ""]) {
		const resposta = await request.get(new URL(caminho, baseURL).href);
		expect(resposta.headers()["content-type"]).toBe("image/png");
	}
});

test("nenhum outro site abre o app dentro do dele, na tela inicial e na sala", async ({
	page,
	request,
}) => {
	const link = await criarSala(page);
	for (const endereco of ["/", link]) {
		const cabecalhos = (await request.get(endereco)).headers();
		expect(cabecalhos["x-frame-options"]).toBe("DENY");
		expect(cabecalhos["x-content-type-options"]).toBe("nosniff");
	}
});
