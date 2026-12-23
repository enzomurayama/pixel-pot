import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Os testes do Worker e do Durable Object rodam no runtime da Cloudflare
// (workerd), com o cloudflare.config.ts deste app.
export default defineConfig({
	plugins: [cloudflareTest({ config: true })],
	test: {
		name: "pixel-pot",
		include: ["src/worker/**/*.test.ts"],
	},
});
