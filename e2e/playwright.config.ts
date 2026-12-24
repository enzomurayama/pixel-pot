import { defineConfig, devices } from "@playwright/test";

const porta = 4173;

const chromium = devices["Desktop Chrome"];

/**
 * O ponta a ponta roda contra o build local, no workerd do plugin de Vite,
 * só no Chromium e nos viewports de celular, tablet e notebook (seção 3 do
 * roteiro). Antes, `pnpm --filter @pixel-pot/app build`.
 *
 * O viewport vem do projeto: um teste com vários aparelhos abre cada um com
 * `browser.newContext()`, que herda o `use` daqui.
 */
export default defineConfig({
	testDir: ".",
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	reporter: "list",
	use: {
		baseURL: `http://localhost:${porta}`,
		trace: "retain-on-failure",
	},
	projects: [
		{ name: "celular", use: { ...devices["Pixel 7"] } },
		{
			name: "tablet",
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
			use: { ...chromium, viewport: { width: 1366, height: 768 } },
		},
	],
	webServer: {
		command: `pnpm --filter @pixel-pot/app preview --port ${porta} --strictPort`,
		url: `http://localhost:${porta}/api/saude`,
		reuseExistingServer: !process.env.CI,
	},
});
