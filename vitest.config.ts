import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: "engine",
					root: "packages/engine",
					include: ["src/**/*.test.ts"],
					environment: "node",
				},
			},
			"apps/pixel-pot/vitest.config.ts",
			{
				test: {
					name: "cliente",
					root: "apps/pixel-pot",
					include: ["src/client/**/*.test.ts", "sprites/**/*.test.ts"],
					environment: "node",
				},
			},
		],
		coverage: {
			provider: "istanbul",
			include: [
				"packages/engine/src/**",
				"apps/pixel-pot/src/worker/**",
				"apps/pixel-pot/src/client/**/*.{ts,tsx}",
				"apps/pixel-pot/sprites/**/*.ts",
			],
			exclude: [
				"**/*.test.ts",
				"**/teste-*.ts",
				// Os componentes do 8bitcn e do shadcn são copiados, não escritos aqui.
				"apps/pixel-pot/src/client/components/**",
				"apps/pixel-pot/src/client/lib/**",
			],
			reporter: ["text", "html"],
			// O engine exige 90% de linhas e de ramos; o servidor e o cliente só
			// geram o relatório (seção 3 do roteiro).
			thresholds: {
				"packages/engine/src/**": { lines: 90, branches: 90 },
			},
		},
	},
});
