import { expect, type Locator, type Page } from "@playwright/test";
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
	semRolagemLateral,
	seuLugar,
	test,
} from "./ajuda.ts";

/** O que cada aprimoramento faz, que aparece junto do nome dele (APR-19). */
const DESCRICAO = {
	seguro: "Se você perder a rodada, recupera 20% do que pôs no pote.",
	descarte: "Você descarta até 2 cartas da mão e compra o mesmo número.",
	carta:
		"O jogador escolhido joga a rodada real com uma carta da mão, à escolha dele, virada para cima.",
};

test("PERS-01: o líder liga e desliga aprimoramentos, os preços seguem o valor mínimo, e o modal de começar mostra os ativos", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"], {
		catalogo: true,
	});
	const [enzo, ana] = paginas as [(typeof paginas)[0], (typeof paginas)[0]];

	await enzo.getByRole("button", { name: /^Aprimoramentos:/ }).click();
	const catalogo = enzo.getByRole("dialog", { name: "Aprimoramentos" });
	const chaves = catalogo.getByRole("switch");
	await expect(chaves).toHaveCount(13);
	// Uma sala nova vem com todos ligados. Um botão desliga ou liga todos.
	await expect(catalogo.getByRole("switch", { checked: true })).toHaveCount(13);
	await catalogo.getByRole("button", { name: "Desligar todos" }).click();
	await expect(catalogo.getByRole("switch", { checked: true })).toHaveCount(0);
	await catalogo.getByRole("button", { name: "Ligar todos" }).click();
	await expect(catalogo.getByRole("switch", { checked: true })).toHaveCount(13);
	await catalogo.getByRole("button", { name: "Desligar todos" }).click();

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
	).toHaveText([
		`Seguro${DESCRICAO.seguro}`,
		`Descarte e compra${DESCRICAO.descarte}`,
	]);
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
	await loja
		.getByRole("button", { name: `Comprar ${nome}`, exact: true })
		.click();
	if (alvo !== undefined) {
		const contra = pagina.getByRole("dialog", { name: "Contra quem?" });
		await contra.getByRole("button", { name: alvo }).click();
	}
	const modal = pagina.getByRole("alertdialog");
	await expect(modal).toContainText(`Comprar ${nome}`);
	return modal;
}

test("APR-09: dois compram com os modais abertos ao mesmo tempo, o outro só vê as compras na revelação, e o líder confere os efeitos físicos", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana", "Beto"], {
		catalogo: true,
	});
	const [enzo, ana, beto] = paginas as [Page, Page, Page];
	await comecar(enzo, paginas);
	await semRolagem(enzo);

	// CONF-02 e CONF-03: o custo, o alvo, o efeito e o saldo depois.
	const antesDeComprar = await seuLugar(ana).boundingBox();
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
	await expect(ana.locator("main")).toContainText(DESCRICAO.carta);
	await semRolagem(ana);
	// A descrição cabe na altura do rodapé: a mesa não encolhe nem sobe.
	const depoisDeComprar = await seuLugar(ana).boundingBox();
	expect(depoisDeComprar?.y).toBeCloseTo(antesDeComprar?.y ?? Number.NaN, 0);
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

	// ARQ-07: nem no histórico, que só tem as rodadas que acabaram.
	await enzo.getByRole("button", { name: "Histórico" }).click();
	const historico = enzo.getByRole("dialog", { name: "Histórico" });
	await expect(historico).toContainText("Nenhuma rodada acabou ainda.");
	await expect(historico).not.toContainText("Carta aberta");
	await historico.getByRole("button", { name: "Fechar" }).click();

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
		await expect(banners).toContainText(DESCRICAO.carta);
		await expect(
			revelacao.getByRole("list", { name: "Outras compras" }),
		).toHaveText(`${seguro}${DESCRICAO.seguro}`);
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
	).toHaveText(`Carta aberta: Ana contra Beto${DESCRICAO.carta}`);
	await confirmar(iniciar, "Iniciar");
	await expect(
		enzo.getByRole("button", { name: "Declarar vencedor" }),
	).toBeVisible();
	await semRolagem(enzo);

	// ARQ-04: a rodada que acabou entra no histórico de todos.
	const vencedor = await abrirAcao(enzo, "Declarar vencedor", "Quem venceu?");
	await candidato(vencedor, "Ana").click();
	await confirmar(vencedor, "Declarar");
	for (const [pagina, carta, seguro] of [
		[enzo, "Ana contra Beto", "Seguro: Beto"],
		[ana, "Você contra Beto", "Seguro: Beto"],
		[beto, "Ana contra você", "Seguro: Você"],
	] as const) {
		const fim = pagina.getByRole("dialog", { name: "Fim da rodada 1" });
		await expect(
			fim.getByRole("list", { name: "Compras da rodada" }),
		).toHaveText(
			`${seguro}${DESCRICAO.seguro}Carta aberta: ${carta}${DESCRICAO.carta}`,
		);
		await fim.getByRole("button", { name: "Continuar" }).click();
		await pagina.getByRole("button", { name: "Histórico" }).click();
		const rodada = pagina
			.getByRole("dialog", { name: "Histórico" })
			.getByRole("region", { name: "Rodada 1" });
		await expect(
			rodada.getByRole("list", { name: "Efeitos com as cartas" }),
		).toHaveText(`Carta aberta: ${carta}${DESCRICAO.carta}`);
		await expect(rodada.getByRole("list", { name: "Compras" })).toHaveText(
			`${seguro}${DESCRICAO.seguro}`,
		);
		await expect(rodada).toContainText("Ninguém apostou além do ante de 10.");
		await semRolagemLateral(pagina);
		await pagina.getByRole("button", { name: "Fechar" }).click();
		await semRolagem(pagina);
	}
});

test("EFE-01 a EFE-03: o cadeado avisa só o alvo e trava o aumento dele, e o seguro e o bônus entram na liquidação", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana", "Beto"], {
		catalogo: true,
	});
	const [enzo, ana, beto] = paginas as [Page, Page, Page];
	await comecar(enzo, paginas);
	await confirmar(await escolher(enzo, "Cadeado", "Ana"), "Comprar");
	await confirmar(await escolher(ana, "Seguro"), "Comprar");
	await confirmar(await escolher(beto, "Pote gordo"), "Comprar");

	// APR-10: só a Ana é avisada, sem saber de quem veio.
	const aviso = ana.getByRole("dialog", { name: "Aumento bloqueado" });
	await expect(aviso).toContainText("você só pode passar, cobrir ou sair");
	await expect(aviso).not.toContainText("Enzo");
	for (const pagina of [enzo, beto]) {
		await expect(
			pagina.getByRole("button", { name: "Aumentar" }),
		).toBeVisible();
		await expect(pagina.getByRole("dialog")).toHaveCount(0);
		await expect(
			pagina.getByRole("button", { name: "(bloqueado)" }),
		).toHaveCount(0);
	}
	await aviso.getByRole("button", { name: "Entendi" }).click();
	await semRolagem(ana);

	// Os botões travados dizem por quê, também fora da vez.
	const travados = ana.getByRole("button", { name: "(bloqueado)" });
	await expect(travados).toHaveCount(2);
	await travados.first().click();
	await aviso.getByRole("button", { name: "Entendi" }).click();

	// EFE-09: a própria compra, sem dizer que ela está valendo.
	await ana.getByRole("button", { name: "Histórico" }).click();
	await ana.getByRole("button", { name: "Ver sua compra" }).click();
	const compra = ana.getByRole("dialog", { name: "Sua compra" });
	await expect(compra).toContainText("Você comprou Seguro.");
	await expect(compra).toContainText("Ninguém sabe o que você comprou");
	await compra.getByRole("button", { name: "Fechar" }).click();

	// Quem não é a Ana aumenta para 50, com o ante, e os outros cobrem.
	let aumentou = false;
	for (let vezes = 0; vezes < 4; vezes++) {
		const pagina = await daVez(paginas);
		const passar = pagina.getByRole("button", { name: "Passar", exact: true });
		if (!aumentou && pagina !== ana) {
			await pagina
				.getByRole("button", { name: "Aumentar", exact: true })
				.click();
			const modal = pagina.getByRole("alertdialog");
			await modal.getByRole("textbox").fill("50");
			await jogar(pagina, modal, "Aumentar para 50");
			aumentou = true;
		} else if (await passar.isVisible()) {
			await jogar(
				pagina,
				await abrirAcao(pagina, "Passar", "Passar a vez?"),
				"Passar",
			);
		} else {
			await jogar(
				pagina,
				await abrirAcao(pagina, "Cobrir 40", "Cobrir 40?"),
				"Cobrir 40",
			);
		}
		if (await enzo.getByRole("dialog").isVisible()) {
			break;
		}
	}
	for (const pagina of paginas) {
		const revelacao = pagina.getByRole("dialog", { name: "Compras da rodada" });
		await expect(revelacao).toContainText("Cadeado:");
		await revelacao.getByRole("button", { name: "Continuar" }).click();
	}

	// Cada um pôs 50: o pote de 150 paga 10 de seguro, e o bônus é 20% de 140.
	await declarar(enzo, ["Beto"], async (modal) => {
		await expect(modal).toContainText("Seguro: Ana recupera 10 do pote.");
		await expect(modal).toContainText("O resto do pote, 140, vai para Beto.");
		await expect(modal).toContainText(
			"Bônus de vitória: Beto recebe mais 28 do banco.",
		);
	});
	const fim = ana.getByRole("dialog", { name: "Fim da rodada 1" });
	await expect(fim).toContainText("Beto venceu e levou 140.");
	await expect(fim).toContainText("Seguro: você recuperou 10 do pote.");
	await expect(fim).toContainText(
		"Bônus de vitória: Beto recebeu mais 28 do banco.",
	);
	await fim.getByRole("button", { name: "Continuar" }).click();
	// 500, menos 50 do pote e 20 da compra, mais 10, menos o ante da rodada 2.
	await expect(seuLugar(ana)).toContainText("430");
});
