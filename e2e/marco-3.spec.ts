import { expect, type Page } from "@playwright/test";
import {
	abrirAcao,
	aparelho,
	candidato,
	comecar,
	confirmar,
	criarSala,
	daVez,
	declarar,
	entrar,
	jogadores,
	jogar,
	salaCom,
	semRolagem,
	seuLugar,
	test,
} from "./ajuda.ts";

const APELIDOS = ["Enzo", "Ana", "Conceição Sá"] as const;

/** O recado no alto da tela, com o fim da votação. */
function recado(pagina: Page, texto: string) {
	return pagina.getByRole("listitem").filter({ hasText: texto });
}

/** Fecha, em cada aparelho, o aviso do fim da rodada. */
async function lerFim(paginas: readonly Page[], rodada: number): Promise<void> {
	for (const pagina of paginas) {
		const modal = pagina.getByRole("dialog", {
			name: `Fim da rodada ${rodada}`,
		});
		await modal.getByRole("button", { name: "Continuar" }).click();
		await expect(modal).toHaveCount(0);
	}
}

/**
 * Uma partida na segunda rodada, em que o primeiro da mesa venceu a primeira,
 * com apostas de 100, e pode pagar uma votação. A vez é do segundo.
 */
async function segundaRodada(paginas: readonly Page[]) {
	const [enzo] = paginas as [Page];
	const apelidoDe = (pagina: Page) => APELIDOS[paginas.indexOf(pagina)] ?? "";
	const rico = await daVez(paginas);
	const modal = await abrirAcao(rico, "Aumentar", "Aumentar para 20?");
	await modal.getByLabel("Novo total da sua aposta").fill("110");
	await jogar(rico, modal, "Aumentar para 110");
	const ordem = [rico];
	for (let i = 1; i < paginas.length; i++) {
		const pagina = await daVez(paginas);
		ordem.push(pagina);
		await jogar(
			pagina,
			await abrirAcao(pagina, "Cobrir 100", "Cobrir 100?"),
			"Cobrir 100",
		);
	}
	await declarar(enzo, [apelidoDe(rico)], async (m) => {
		await expect(candidato(m, apelidoDe(rico))).toContainText("710");
	});
	await lerFim(paginas, 1);
	return { ordem: ordem as [Page, Page, Page], apelidoDe };
}

/** O rodapé cabe também nos menores celulares, em pé e deitado. */
async function emTelasPequenas(pagina: Page): Promise<void> {
	const tela = pagina.viewportSize();
	for (const [width, height] of [
		[360, 640],
		[640, 360],
	] as const) {
		await pagina.setViewportSize({ width, height });
		await expect(seuLugar(pagina)).toBeInViewport({ ratio: 1 });
		await semRolagem(pagina);
	}
	if (tela !== null) {
		await pagina.setViewportSize(tela);
	}
}

test("Marco 3: uma votação em que todos votam tira o alvo da rodada, e outra falha e devolve o turno", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, APELIDOS);
	const [enzo] = paginas as [Page];

	await test.step("SALA-10: o líder define o custo da votação", async () => {
		await enzo.getByRole("button", { name: "Configurar" }).click();
		const configurar = enzo.getByRole("dialog", { name: "Configurar" });
		const custo = configurar.getByLabel("Custo da votação");
		await expect(custo).toHaveValue("5");
		await custo.fill("21");
		await expect(
			configurar.getByText("Fora da faixa. De 1 a 20"),
		).toBeVisible();
		await custo.fill("3");
		await expect(configurar.getByText("(3x = 30)")).toBeVisible();
		await configurar.getByRole("button", { name: "Salvar" }).click();
		await expect(configurar).toHaveCount(0);
	});
	await comecar(enzo, paginas);

	await test.step("INA-02: com os saldos iguais ninguém abre, e a tela diz por quê", async () => {
		const naVez = await daVez(paginas);
		const outro = paginas.find((pagina) => pagina !== naVez) as Page;
		await expect(naVez.getByRole("button", { name: "Votação" })).toHaveCount(0);
		await outro.getByRole("button", { name: "Votação" }).click();
		const motivo = outro.getByRole("dialog", { name: "Votação" });
		await expect(motivo).toContainText("custa 30, e o seu saldo não basta");
		await motivo.getByRole("button", { name: "Fechar" }).click();
	});

	const { ordem, apelidoDe } = await segundaRodada(paginas);
	const [rico, alvo, seguinte] = ordem;

	await test.step("todos votam, com os modais abertos ao mesmo tempo, e o alvo sai", async () => {
		expect(await daVez(paginas)).toBe(alvo);
		const nome = apelidoDe(alvo);
		const abrir = await abrirAcao(
			rico,
			"Votação",
			`Votar para tirar ${nome} da rodada?`,
		);
		await expect(abrir).toContainText("custa 30");
		await expect(abrir).toContainText("você fica com 680");
		await confirmar(abrir, "Abrir votação");

		// O turno do alvo para, e só o tempo da votação corre.
		await expect(seuLugar(alvo).getByText("vez pausada")).toBeVisible();
		await expect(seuLugar(rico).getByRole("timer")).toHaveCount(0);
		await expect(rico.getByText("Seu voto já conta.")).toBeVisible();
		await expect(rico.getByRole("timer")).toHaveText(/^Faltam \d+ s$/);
		await expect(alvo.getByRole("button", { name: "Passar" })).toHaveCount(0);
		for (const pagina of paginas) {
			await semRolagem(pagina);
		}
		await emTelasPequenas(alvo);

		const doAlvo = await abrirAcao(alvo, "Votar", "Tirar você da rodada?");
		const doSeguinte = await abrirAcao(
			seguinte,
			"Votar",
			`Tirar ${nome} da rodada?`,
		);
		await confirmar(doSeguinte, "Sim");
		// CONF-04: o voto de outro não derruba o modal aberto antes.
		await expect(seguinte.getByText("Seu voto já conta.")).toBeVisible();
		await confirmar(doAlvo, "Não");

		// O recado do alto da tela também diz "você saiu da rodada".
		await expect(
			alvo.getByText("Você saiu da rodada", { exact: true }),
		).toBeVisible();
		await emTelasPequenas(alvo);
		await expect(
			recado(seguinte, `A votação passou: ${nome} saiu da rodada`),
		).toBeVisible();
		expect(await daVez(paginas)).toBe(seguinte);
		await expect(seuLugar(rico)).toContainText("680");
	});

	await test.step("sem a maioria, ela falha, e o turno continua", async () => {
		const nome = apelidoDe(seguinte);
		await confirmar(
			await abrirAcao(rico, "Votação", `Votar para tirar ${nome} da rodada?`),
			"Abrir votação",
		);
		// Quem já saiu da rodada também vota.
		const votos = [
			await abrirAcao(alvo, "Votar", `Tirar ${nome} da rodada?`),
			await abrirAcao(seguinte, "Votar", "Tirar você da rodada?"),
		];
		for (const voto of votos) {
			await confirmar(voto, "Não");
		}

		await expect(recado(rico, "A votação falhou")).toBeVisible();
		expect(await daVez(paginas)).toBe(seguinte);
		await expect(
			seguinte.getByRole("button", { name: "Passar" }),
		).toBeEnabled();

		// Só uma por turno.
		await rico.getByRole("button", { name: "Votação" }).click();
		const motivo = rico.getByRole("dialog", { name: "Votação" });
		await expect(motivo).toContainText("só pode uma por turno");
		await motivo.getByRole("button", { name: "Fechar" }).click();
	});

	await test.step("ARQ-09: um aparelho que fecha a página não derruba o modal aberto em outro", async () => {
		const nome = apelidoDe(alvo);
		const passar = await abrirAcao(seguinte, "Passar", "Passar a vez?");
		const contexto = alvo.context();
		const endereco = alvo.url();
		await alvo.close();

		const lugar = rico
			.getByRole("listitem")
			.filter({ hasText: nome, visible: true });
		await expect(lugar.getByLabel("offline")).toBeVisible();
		await expect(passar).toBeVisible();
		await semRolagem(rico);
		// CONF-04: a queda não subiu a versao, e o comando do modal ainda vale.
		await jogar(seguinte, passar, "Passar");
		expect(await daVez([rico, seguinte])).toBe(rico);

		const devolta = await contexto.newPage();
		await devolta.goto(endereco);
		// SALA-08: recarregar mantém o assento.
		await expect(devolta.getByText("Você saiu da rodada")).toBeVisible();
		await expect(lugar.getByLabel("offline")).toHaveCount(0);
		await devolta.reload();
		await expect(devolta.getByText("Você saiu da rodada")).toBeVisible();
		paginas[paginas.indexOf(alvo)] = devolta;
	});

	await test.step("SALA-09: um link de uso único leva o assento a outro aparelho", async () => {
		const [lider, antigo] = paginas as [Page, Page];
		// O navegador do teste não tem a folha de compartilhar.
		await lider.evaluate(() => {
			Object.assign(navigator, {
				canShare: () => true,
				share: async ({ url }: { url: string }) => {
					document.documentElement.dataset.compartilhado = url;
				},
			});
		});
		// O saldo, sem o relógio, que muda.
		const saldo = /saldo(\d+)/.exec(
			(await seuLugar(antigo).textContent()) ?? "",
		)?.[1];
		expect(saldo).toBeDefined();
		await lider.getByRole("button", { name: "Controles do líder" }).click();
		const menu = lider.getByRole("dialog", { name: "Controles do líder" });
		await menu.getByRole("button", { name: "Ana" }).click();
		await confirmar(
			await abrirAcao(lider, "Reatribuir assento", "Gerar um link para Ana?"),
			"Gerar link",
		);
		const doLink = lider.getByRole("dialog", { name: "Link do assento" });
		const link = await doLink.getByLabel("Link do assento de Ana").inputValue();
		expect(link).toMatch(/\/s\/[\w-]{22}#r=[\w-]{22}$/);
		await doLink.getByRole("button", { name: "Compartilhar" }).click();
		await expect(lider.locator("html")).toHaveAttribute(
			"data-compartilhado",
			link,
		);
		await doLink.getByRole("button", { name: "Fechar" }).click();
		await expect(doLink).toHaveCount(0);
		// Gerar o link ainda não tira o aparelho antigo.
		await expect(seuLugar(antigo)).toBeVisible();

		// Aberto por engano no aparelho do líder, ele não tira o lugar de ninguém.
		const engano = await lider.context().newPage();
		await engano.goto(link);
		await expect(recado(engano, "já tem outro lugar")).toBeVisible();
		await expect(seuLugar(engano)).toContainText("Enzo");
		await engano.close();
		await expect(seuLugar(antigo)).toBeVisible();

		const novo = await aparelho(browser);
		await novo.goto(link);
		// APR-09: com as compras em sigilo, o link espera, e o assento é do antigo.
		await expect(novo.getByText("Seu assento está guardado")).toBeVisible();
		await semRolagem(novo);
		await expect(seuLugar(antigo)).toBeVisible();
		await jogar(
			rico,
			await abrirAcao(rico, "Passar", "Passar a vez?"),
			"Passar",
		);
		// As apostas fecharam: ele entra sozinho, e o que já foi lido fica no
		// aparelho antigo.
		await lerFim([novo], 1);
		await expect(seuLugar(novo)).toContainText("Ana");
		await expect(seuLugar(novo)).toContainText(`saldo${saldo}`);
		await expect(novo).toHaveURL(/\/s\/[\w-]{22}$/);
		await expect(seuLugar(antigo)).toHaveCount(0);
		await expect(
			recado(antigo, "o seu assento foi para outro aparelho"),
		).toBeVisible();
		await novo.reload();
		await expect(seuLugar(novo)).toContainText("Ana");

		const tarde = await aparelho(browser);
		await tarde.goto(link);
		await expect(recado(tarde, "não vale mais")).toBeVisible();
		await expect(seuLugar(tarde)).toHaveCount(0);
	});
});

test("LID-02: com o líder offline há 2 min, a chave assume a liderança, e o servidor recusa se ele já voltou", async ({
	browser,
}) => {
	const enzo = await aparelho(browser);
	const link = await criarSala(enzo);
	await entrar(enzo, "Enzo");
	const ana = await aparelho(browser);
	// Os 2 min não cabem num teste: a visão chega a Ana como se já tivessem
	// passado, e o resto é o servidor de verdade, com Enzo conectado.
	await ana.routeWebSocket(/\/parties\/sala\//, (cliente) => {
		const servidor = cliente.connectToServer();
		servidor.onMessage((dados) => {
			if (typeof dados !== "string" || !dados.startsWith("{")) {
				cliente.send(dados);
				return;
			}
			const mensagem = JSON.parse(dados);
			if (mensagem.tipo === "VISAO" && mensagem.visao.eu !== null) {
				mensagem.visao.podeAssumirLideranca = true;
				mensagem.visao.jogadores[0].conectado = false;
			}
			cliente.send(JSON.stringify(mensagem));
		});
	});
	await ana.goto(link);
	await entrar(ana, "Ana");

	await expect(jogadores(ana).filter({ hasText: "Enzo" })).toContainText(
		"offline",
	);
	await expect(
		recado(ana, "Enzo está offline há mais de 2 minutos"),
	).toBeVisible();
	// O recado manda tocar na chave, e não pode ficar em cima dela.
	const chave = ana.getByRole("button", { name: "Assumir a liderança" });
	const aviso = ana.getByRole("region", { name: /^Recados/ });
	await expect
		.poll(async () => {
			const daChave = await chave.boundingBox();
			const doAviso = await aviso.getByRole("listitem").boundingBox();
			return (
				daChave !== null &&
				doAviso !== null &&
				(doAviso.y >= daChave.y + daChave.height ||
					doAviso.x + doAviso.width <= daChave.x)
			);
		})
		.toBe(true);
	await chave.click();
	const menu = ana.getByRole("dialog", { name: "Liderança" });
	await expect(menu).toContainText("Enzo está offline há mais de 2 minutos");
	await menu.getByRole("button", { name: "Assumir a liderança" }).click();
	const modal = ana.getByRole("alertdialog", { name: "Assumir a liderança?" });
	await expect(modal).toContainText("Nenhum saldo muda.");
	await confirmar(modal, "Assumir");

	await expect(recado(ana, "O líder voltou")).toBeVisible();
	await expect(
		enzo.getByRole("button", { name: "Controles do líder" }),
	).toBeVisible();
});
