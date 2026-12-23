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
			{
				test: {
					name: "pixel-pot",
					root: "apps/pixel-pot",
					include: ["src/**/*.test.ts"],
					environment: "node",
				},
			},
		],
		coverage: {
			provider: "istanbul",
			include: ["packages/engine/src/**", "apps/pixel-pot/src/worker/**"],
			exclude: ["**/*.test.ts", "**/teste-util.ts"],
			reporter: ["text", "html"],
			// O engine exige 90% de linhas e de ramos; o servidor só gera o
			// relatório (seção 3 do roteiro).
			thresholds: {
				"packages/engine/src/**": { lines: 90, branches: 90 },
			},
		},
	},
});
