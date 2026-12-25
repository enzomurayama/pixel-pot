import {
	type Browser,
	test as base,
	expect,
	type Locator,
	type Page,
} from "@playwright/test";

/** O que os testes de marco fazem em comum, pela tela, como uma pessoa. */

/**
 * Um teste de marco, que no fim fecha os aparelhos que abriu. O navegador
 * serve a vários testes, e as partidas dos anteriores continuariam abertas,
 * disputando a máquina com a atual. Se o teste falha, eles ficam para o trace,
 * e o Playwright troca de navegador.
 */
export const test = base.extend<{ fecharAparelhos: undefined }>({
	fecharAparelhos: [
		async ({ browser }, usar, teste) => {
			await usar(undefined);
			if (teste.status === teste.expectedStatus) {
				await Promise.all(browser.contexts().map((c) => c.close()));
			}
		},
		{ auto: true },
	],
});

/** Um aparelho novo, com o viewport do projeto e nada guardado. */
export async function aparelho(browser: Browser): Promise<Page> {
	const contexto = await browser.newContext();
	return contexto.newPage();
}

export async function criarSala(pagina: Page): Promise<string> {
	await pagina.goto("/");
	await pagina.getByRole("button", { name: "Criar sala" }).click();
	await expect(pagina).toHaveURL(/\/s\/[A-Za-z0-9_-]{22}$/);
	return pagina.getByLabel("Link de convite").inputValue();
}

export async function entrar(pagina: Page, apelido: string): Promise<void> {
	await pagina.getByLabel("Seu apelido").fill(apelido);
	await pagina.getByRole("button", { name: "Entrar" }).click();
}

/** Os jogadores do lobby. */
export function jogadores(pagina: Page) {
	return pagina.getByRole("list", { name: "Jogadores" }).getByRole("listitem");
}

/**
 * Um aparelho por apelido, todos no lobby da mesma sala; o primeiro é o líder.
 * Uma sala nova vem com o catálogo ligado (PERS-01), e o líder o desliga, a não
 * ser que o teste trate de compras.
 */
export async function salaCom(
	browser: Browser,
	apelidos: readonly string[],
	{ catalogo = false } = {},
): Promise<{ link: string; paginas: Page[] }> {
	const paginas: Page[] = [];
	let link = "";
	for (const apelido of apelidos) {
		const pagina = await aparelho(browser);
		if (link === "") {
			link = await criarSala(pagina);
		} else {
			await pagina.goto(link);
		}
		await entrar(pagina, apelido);
		await expect(jogadores(pagina)).toHaveCount(paginas.push(pagina));
	}
	const lider = paginas[0];
	if (!catalogo && lider !== undefined) {
		await lider.getByRole("button", { name: /^Aprimoramentos:/ }).click();
		await lider.getByRole("button", { name: "Desligar todos" }).click();
		await lider.getByRole("button", { name: "Salvar" }).click();
		await expect(
			lider.getByRole("button", { name: "Aprimoramentos: 0 de 13" }),
		).toBeVisible();
	}
	return { link, paginas };
}

/**
 * A página não passa da largura da tela. A medida é o clientWidth: num
 * celular, o innerWidth cresce junto com o que transborda.
 */
export async function semRolagemLateral(pagina: Page): Promise<void> {
	const sobra = await pagina.evaluate(() => {
		const { scrollWidth, clientWidth } = document.documentElement;
		return scrollWidth - clientWidth;
	});
	expect(sobra).toBeLessThanOrEqual(0);
}

/** A tela da mesa cabe inteira: nem a página nem o que está nela transborda. */
export async function semRolagem(pagina: Page): Promise<void> {
	await semRolagemLateral(pagina);
	const sobra = await pagina.evaluate(() => {
		const tela = document.querySelector("main") as HTMLElement;
		const { scrollHeight, clientHeight } = document.documentElement;
		return {
			daPagina: scrollHeight - clientHeight,
			daTela: tela.scrollHeight - tela.clientHeight,
		};
	});
	expect(sobra).toEqual({ daPagina: 0, daTela: 0 });
}

export function seuLugar(pagina: Page) {
	return pagina.getByRole("region", { name: "Seu lugar" });
}

/** Quem tem a vez, pela placa "sua vez" do lugar dele. */
export async function daVez(paginas: readonly Page[]): Promise<Page> {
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
export async function abrirAcao(
	pagina: Page,
	acao: string,
	titulo: string,
): Promise<Locator> {
	await pagina.getByRole("button", { name: acao, exact: true }).click();
	await expect(pagina.getByRole("alertdialog", { name: titulo })).toBeVisible();
	// Pelo papel, e não pelo título, que muda com o valor do aumento.
	return pagina.getByRole("alertdialog");
}

export async function confirmar(modal: Locator, rotulo: string): Promise<void> {
	await modal.getByRole("button", { name: rotulo, exact: true }).click();
	await expect(modal).toHaveCount(0);
}

/**
 * O aviso do começo da partida, em todos os aparelhos: o lembrete das cartas
 * (VEN-05) e o ante, que sai sozinho do saldo (APO-11).
 */
export async function lerComeco(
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
export async function comecar(
	lider: Page,
	paginas: readonly Page[],
): Promise<void> {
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
export async function jogar(
	pagina: Page,
	modal: Locator,
	rotulo: string,
): Promise<void> {
	await confirmar(modal, rotulo);
	await expect(
		seuLugar(pagina).getByText("sua vez", { exact: true }),
	).toHaveCount(0);
}

/** O líder inicia a rodada real, marca quem venceu e confirma. */
export async function declarar(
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
export function candidato(modal: Locator, apelido: string): Locator {
	return modal.getByRole("button", { name: apelido });
}
