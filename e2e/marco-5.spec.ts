import { expect, type Locator, type Page } from "@playwright/test";
import {
	abrirAcao,
	candidato,
	comecar,
	confirmar,
	daVez,
	jogar,
	salaCom,
	semRolagem,
	semRolagemLateral,
	test,
} from "./ajuda.ts";

function catalogoDe(pagina: Page): Locator {
	return pagina.getByRole("dialog", { name: "Aprimoramentos" });
}

/** A carta de um aprimoramento, na lista da sala. */
function carta(pagina: Page, nome: string): Locator {
	return catalogoDe(pagina).getByRole("listitem").filter({ hasText: nome });
}

/** Abre o formulário de um personalizado novo, com a lista já aberta. */
async function criar(lider: Page): Promise<Locator> {
	await catalogoDe(lider)
		.getByRole("button", { name: "Criar", exact: true })
		.click();
	const formulario = lider.getByRole("dialog", {
		name: "Criar aprimoramento",
	});
	await expect(formulario).toBeVisible();
	return formulario;
}

/** Marca uma opção de um grupo, tocando nela, e não no rádio escondido. */
async function marcar(
	formulario: Locator,
	grupo: string,
	opcao: string,
): Promise<void> {
	const radio = formulario
		.getByRole("group", { name: grupo, exact: true })
		.getByRole("radio", { name: opcao, exact: true });
	await radio.locator("..").click();
	await expect(radio).toBeChecked();
}

/** Um texto sem espaços quebra no meio, e não passa da largura do modal. */
async function semTransbordar(modal: Locator): Promise<void> {
	const sobra = await modal.evaluate((caixa) =>
		Math.max(
			...[caixa, ...caixa.querySelectorAll("ul, ol, li, div, p, h2, h3")].map(
				({ scrollWidth, clientWidth }) => scrollWidth - clientWidth,
			),
		),
	);
	expect(sobra).toBeLessThanOrEqual(0);
}

/** Espera a sala ter o que foi salvo, e a lista voltar. */
async function salvar(formulario: Locator, botao: "Criar" | "Salvar") {
	await formulario.getByRole("button", { name: botao, exact: true }).click();
	await expect(formulario).toHaveCount(0);
}

test("PERS-02: o líder cria um físico e um financeiro, edita um, exclui um terceiro, e os dois são comprados e aparecem na revelação e no histórico", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Ana"], {
		catalogo: true,
	});
	const [enzo, ana] = paginas as [Page, Page];
	await enzo.getByRole("button", { name: "Aprimoramentos: 13 de 13" }).click();
	// O que está para salvar na lista não se perde ao criar um.
	await catalogoDe(enzo)
		.getByRole("button", { name: "Desligar todos" })
		.click();

	// PERS-03: um físico, com a descrição do líder.
	const fisico = await criar(enzo);
	const botao = fisico.getByRole("button", { name: "Criar", exact: true });
	await expect(botao).toBeDisabled();
	await fisico.getByLabel("Nome").fill("Seguro");
	await fisico.getByLabel("O que a mesa faz").fill("Todos trocam uma carta.");
	await expect(fisico).toContainText(
		"Já existe um aprimoramento com este nome.",
	);
	await expect(botao).toBeDisabled();
	await fisico.getByLabel("Nome").fill("Mão trocada");
	await marcar(fisico, "Quem o efeito atinge", "Todos");
	await marcar(fisico, "Ícone", "Lixeira");
	await marcar(fisico, "Cor do ícone", "Azul");
	await semRolagemLateral(enzo);
	await salvar(fisico, "Criar");

	// Um financeiro, com a descrição do app e o preço em passos de meio.
	const financeiro = await criar(enzo);
	await marcar(financeiro, "Tipo", "Financeiro");
	await financeiro.getByLabel("Nome").fill("Meio a meio");
	await financeiro.getByLabel("Efeito").selectOption("Seguro");
	await financeiro.getByLabel("Percentual", { exact: true }).fill("50");
	const preco = financeiro.getByLabel("Preço", { exact: true });
	await expect(preco).toHaveValue("1");
	await financeiro.getByRole("button", { name: "Preço: mais" }).click();
	await expect(preco).toHaveValue("1,5");
	await preco.fill("51");
	await expect(financeiro).toContainText(
		"Mais caro que o saldo inicial, de 500.",
	);
	await preco.fill("1,5");
	const comoFica = financeiro.getByRole("region", { name: "Como fica" });
	await expect(comoFica).toContainText(
		"Se você perder a rodada, recupera 50% do que pôs no pote.",
	);
	await expect(comoFica).toContainText("1,5x = 15");
	await salvar(financeiro, "Criar");

	const terceiro = await criar(enzo);
	await terceiro.getByLabel("Nome").fill("Sem graça");
	await terceiro.getByLabel("O que a mesa faz").fill("Nada.");
	await salvar(terceiro, "Criar");

	// PERS-05: os três entram ligados, e só eles, com o resto desligado.
	const catalogo = catalogoDe(enzo);
	await expect(catalogo).toContainText("3 de 16 ligados");

	await catalogo.getByRole("button", { name: "Editar Mão trocada" }).click();
	const edicao = enzo.getByRole("dialog", { name: "Editar aprimoramento" });
	await expect(edicao.getByLabel("Nome")).toHaveValue("Mão trocada");
	await edicao.getByLabel("O que a mesa faz").fill("Todos trocam duas cartas.");
	await salvar(edicao, "Salvar");
	await expect(carta(enzo, "Mão trocada")).toContainText(
		"Todos trocam duas cartas.",
	);

	const excluir = async () => {
		await catalogo.getByRole("button", { name: "Excluir Sem graça" }).click();
		await confirmar(
			enzo.getByRole("alertdialog", { name: "Excluir Sem graça?" }),
			"Excluir",
		);
		await expect(catalogo).toContainText("2 de 15 ligados");
	};
	// Desligado sem salvar e excluído: o seguinte, com o mesmo id, vem ligado.
	await catalogo.getByRole("switch", { name: "Sem graça" }).click();
	await expect(catalogo).toContainText("2 de 16 ligados");
	await excluir();
	const outroTerceiro = await criar(enzo);
	await outroTerceiro.getByLabel("Nome").fill("Sem graça");
	await outroTerceiro.getByLabel("O que a mesa faz").fill("Nada.");
	await salvar(outroTerceiro, "Criar");
	await expect(catalogo).toContainText("3 de 16 ligados");
	await excluir();
	await expect(carta(enzo, "Sem graça")).toHaveCount(0);
	await semRolagemLateral(enzo);
	await catalogo.getByRole("button", { name: "Salvar" }).click();
	await expect(catalogo).toHaveCount(0);
	await expect(
		enzo.getByRole("button", { name: "Aprimoramentos: 2 de 15" }),
	).toBeFocused();

	// Os outros veem os personalizados, sem poder mudar.
	await ana.getByRole("button", { name: "Aprimoramentos: 2 de 15" }).click();
	await expect(carta(ana, "Meio a meio")).toContainText("Ligado");
	await expect(
		catalogoDe(ana).getByRole("button", { name: /Criar|Editar|Excluir/ }),
	).toHaveCount(0);
	await catalogoDe(ana).getByRole("button", { name: "Voltar" }).click();

	await comecar(enzo, paginas);
	for (const [pagina, nome] of [
		[enzo, "Mão trocada"],
		[ana, "Meio a meio"],
	] as const) {
		await pagina.getByRole("button", { name: "Comprar", exact: true }).click();
		await expect(catalogoDe(pagina).getByRole("listitem")).toHaveCount(2);
		await pagina.getByRole("button", { name: `Comprar ${nome}` }).click();
		await confirmar(
			pagina.getByRole("alertdialog", { name: `Comprar ${nome}?` }),
			"Comprar",
		);
	}
	for (let i = 0; i < paginas.length; i++) {
		const pagina = await daVez(paginas);
		await jogar(
			pagina,
			await abrirAcao(pagina, "Passar", "Passar a vez?"),
			"Passar",
		);
	}

	// APR-19: o personalizado com a descrição, como um oficial.
	const SEGURO = "Se você perder a rodada, recupera 50% do que pôs no pote.";
	for (const pagina of paginas) {
		const revelacao = pagina.getByRole("dialog", { name: "Compras da rodada" });
		const banner = revelacao.getByRole("list", { name: "Efeitos a cumprir" });
		await expect(banner).toContainText("Mão trocada");
		await expect(banner).toContainText("Todos participam.");
		await expect(banner).toContainText("Todos trocam duas cartas.");
		await expect(
			revelacao.getByRole("list", { name: "Outras compras" }),
		).toHaveText(`Meio a meio: ${pagina === ana ? "Você" : "Ana"}${SEGURO}`);
		await revelacao.getByRole("button", { name: "Continuar" }).click();
		await semRolagem(pagina);
	}

	await confirmar(
		await abrirAcao(enzo, "Iniciar rodada real", "Iniciar a rodada real?"),
		"Iniciar",
	);
	const declarar = await abrirAcao(enzo, "Declarar vencedor", "Quem venceu?");
	await candidato(declarar, "Enzo").click();
	await expect(declarar).toContainText("Seguro: Ana recupera 5 do pote.");
	await confirmar(declarar, "Declarar");
	for (const pagina of paginas) {
		await pagina
			.getByRole("dialog", { name: "Fim da rodada 1" })
			.getByRole("button", { name: "Continuar" })
			.click();
		await pagina.getByRole("button", { name: "Histórico" }).click();
		const rodada = pagina
			.getByRole("dialog", { name: "Histórico" })
			.getByRole("region", { name: "Rodada 1" });
		await expect(
			rodada.getByRole("list", { name: "Efeitos com as cartas" }),
		).toContainText("Todos trocam duas cartas.");
		await expect(rodada.getByRole("list", { name: "Compras" })).toContainText(
			SEGURO,
		);
	}
});

test("PERS-09: um nome ou uma descrição com HTML aparece como texto, e os maiores textos cabem na mesa", async ({
	browser,
}) => {
	const { paginas } = await salaCom(browser, ["Enzo", "Conceição Sá"]);
	const [enzo, outra] = paginas as [Page, Page];
	const nome = "<b>WWWWWWWWWWWWWWWWWWWWWWW</b>";
	const comeco = "<img src=x onerror=alert(1)> ";
	const descricao = comeco + "a".repeat(111);
	expect(nome).toHaveLength(30);

	await enzo.getByRole("button", { name: "Aprimoramentos: 0 de 13" }).click();
	const formulario = await criar(enzo);
	await formulario.getByLabel("Nome").fill(nome);
	await formulario.getByLabel("O que a mesa faz").fill(descricao);
	await marcar(formulario, "Quem o efeito atinge", "Um jogador");
	await salvar(formulario, "Criar");
	for (const texto of [nome, descricao]) {
		await expect(
			catalogoDe(enzo).getByText(texto, { exact: true }),
		).toBeVisible();
	}
	await semTransbordar(catalogoDe(enzo));
	await semRolagemLateral(enzo);
	await catalogoDe(enzo).getByRole("button", { name: "Voltar" }).click();

	await comecar(enzo, paginas);
	await enzo.getByRole("button", { name: "Comprar", exact: true }).click();
	await enzo.getByRole("button", { name: `Comprar ${nome}` }).click();
	const alvo = enzo.getByRole("dialog", { name: "Contra quem?" });
	await expect(alvo).toContainText(nome);
	await semTransbordar(alvo);
	await alvo.getByRole("button", { name: "Conceição Sá" }).click();
	const compra = enzo.getByRole("alertdialog");
	await expect(compra).toContainText(descricao);
	await semTransbordar(compra);
	await semRolagemLateral(enzo);
	await confirmar(compra, "Comprar");
	await expect(enzo.locator("main")).toContainText(descricao);
	await semRolagem(enzo);

	await confirmar(
		await abrirAcao(outra, "Não comprar", "Não comprar nada?"),
		"Não comprar",
	);
	for (let i = 0; i < paginas.length; i++) {
		const pagina = await daVez(paginas);
		await jogar(
			pagina,
			await abrirAcao(pagina, "Passar", "Passar a vez?"),
			"Passar",
		);
	}
	const revelacao = outra.getByRole("dialog", { name: "Compras da rodada" });
	await expect(revelacao.getByText(nome, { exact: true })).toBeVisible();
	await expect(revelacao.getByText(descricao, { exact: true })).toBeVisible();
	await semTransbordar(revelacao);
	await semRolagemLateral(outra);
	for (const pagina of paginas) {
		await expect(pagina.locator("b, img")).toHaveCount(0);
	}
});
