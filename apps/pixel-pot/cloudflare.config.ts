import { defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "pixel-pot",
		compatibilityDate: "2026-12-23",
		entrypoint,
		assets: {},
		observability: { enabled: true },
		exports: {
			// Uma instância por sala (ARQ-03), com armazenamento SQLite (ARQ-08).
			Sala: exports.durableObject({ storage: "sqlite" }),
		},
	},
});
