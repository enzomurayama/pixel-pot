import { expect, type Page } from "@playwright/test";
import {
	abrirAcao,
	candidato,
	comecar,
	confirmar,
	daVez,
	declarar,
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
	const modal = await abrirAcao(rico, "Aumentar", "Aumentar para 10?");
	await modal.getByLabel("Novo total da sua aposta").fill("100");
	await jogar(rico, modal, "Aumentar para 100");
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
		await expect(seuLugar(rico).getByText("turno pausado")).toBeVisible();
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
		await expect(rico.getByRole("dialog", { name: "Votação" })).toContainText(
			"só pode uma por turno",
		);
	});
});
