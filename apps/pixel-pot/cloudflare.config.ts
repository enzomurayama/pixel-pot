import { defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "pixel-pot",
		compatibilityDate: "2026-12-23",
		entrypoint,
		assets: {
			// O roteador do cliente resolve /s/:id; a API e as salas vão ao Worker.
			notFoundHandling: "single-page-application",
			runWorkerFirst: ["/api/*", "/parties/*"],
		},
		observability: { enabled: true },
		exports: {
			// Uma instância por sala (ARQ-03), com armazenamento SQLite (ARQ-08).
			Sala: exports.durableObject({ storage: "sqlite" }),
		},
	},
});
