import {
	type Browser,
	test as base,
	expect,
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

/** Um aparelho por apelido, todos no lobby da mesma sala; o primeiro é o líder. */
export async function salaCom(
	browser: Browser,
	apelidos: readonly string[],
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
