import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { defineConfig, devices } from "@playwright/test";

const porta = 4173;
const portaNitidez = 4174;

const paginaNitidez = `http://localhost:${portaNitidez}/nitidez/`;

/**
 * Onde o servidor guarda as salas do teste. O runtime só responde depois de
 * gravar no disco, que os traces do Playwright ocupam por segundos: onde há
 * uma pasta na memória, as salas ficam nela.
 */
const pastaDasSalas = existsSync("/dev/shm") ? "/dev/shm" : tmpdir();

const chromium = devices["Desktop Chrome"];

/** Os testes de marco, que jogam no app. */
const marcos = "marco-*.spec.ts";

/**
 * O ponta a ponta roda contra o build local, no workerd do plugin de Vite,
 * só no Chromium e nos viewports de celular, tablet e notebook (seção 3 do
 * roteiro). Antes, `pnpm --filter @pixel-pot/app build` e `build:nitidez`.
 *
 * O viewport vem do projeto: um teste com vários aparelhos abre cada um com
 * `browser.newContext()`, que herda o `use` daqui.
 *
 * O teste de nitidez da arte (E-47) roda à parte, contra a página dele, e
 * também no WebKit, por causa do iPhone.
 */
export default defineConfig({
	testDir: ".",
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	reporter: "list",
	// Cada teste abre vários aparelhos: um navegador por núcleo esgotaria a
	// memória de um notebook em uso.
	...(!process.env.CI && { workers: 4 }),
	use: {
		baseURL: `http://localhost:${porta}`,
		trace: "retain-on-failure",
	},
	projects: [
		{
			name: "celular",
			testMatch: marcos,
			use: { ...devices["Pixel 7"] },
		},
		{
			name: "tablet",
			testMatch: marcos,
			use: {
				...chromium,
				viewport: { width: 820, height: 1180 },
				deviceScaleFactor: 2,
				hasTouch: true,
				isMobile: true,
			},
		},
		{
			name: "notebook",
			testMatch: marcos,
			use: { ...chromium, viewport: { width: 1366, height: 768 } },
		},
		...(["chromium", "webkit"] as const).map((browserName) => ({
			name: `nitidez-${browserName}`,
			testMatch: "nitidez.spec.ts",
			use: { browserName, baseURL: paginaNitidez },
		})),
	],
	webServer: [
		{
			command: `pnpm --filter @pixel-pot/app preview --mode e2e --port ${porta} --strictPort`,
			url: `http://localhost:${porta}/api/saude`,
			// A telemetria local do Miniflare não dá conta de tantas salas.
			env: { X_LOCAL_OBSERVABILITY: "false", TMPDIR: pastaDasSalas },
			// Um fim limpo apaga as salas do teste.
			gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
			reuseExistingServer: !process.env.CI,
		},
		{
			command: `pnpm --filter @pixel-pot/app preview:nitidez --port ${portaNitidez} --strictPort`,
			url: paginaNitidez,
			reuseExistingServer: !process.env.CI,
		},
	],
});
