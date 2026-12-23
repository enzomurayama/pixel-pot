import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: "pixel-pot",
					root: "apps/pixel-pot",
					include: ["src/**/*.test.ts"],
					environment: "node",
				},
			},
		],
	},
});
