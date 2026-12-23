import { defineConfig } from "cf/config";
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "pixel-pot",
		compatibilityDate: "2026-12-23",
		entrypoint,
		assets: {},
		observability: { enabled: true },
	},
});
