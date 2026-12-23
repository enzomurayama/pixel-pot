import { defineConfig, devices } from "@playwright/test";

const porta = 4173;

/**
 * O ponta a ponta roda contra o build local, no workerd do plugin de Vite,
 * só no Chromium e com viewport de celular (seção 3 do roteiro). Antes,
 * `pnpm --filter @pixel-pot/app build`.
 */
export default defineConfig({
	testDir: ".",
	forbidOnly: Boolean(process.env.CI),
	reporter: "list",
	use: {
		baseURL: `http://localhost:${porta}`,
		trace: "retain-on-failure",
	},
	projects: [{ name: "celular", use: { ...devices["Pixel 7"] } }],
	webServer: {
		command: `pnpm --filter @pixel-pot/app preview --port ${porta} --strictPort`,
		url: `http://localhost:${porta}/api/saude`,
		reuseExistingServer: !process.env.CI,
	},
});
