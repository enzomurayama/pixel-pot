import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { catalogoDeTeste } from "./nitidez/catalogo.ts";
import { type Arte, sprites } from "./sprites/plugin.ts";
import { catalogo } from "./src/client/arte/catalogo.ts";

const caminho = (relativo: string) =>
	fileURLToPath(new URL(relativo, import.meta.url));

const arteDoJogo: Arte = { pasta: caminho("src/client/arte"), catalogo };
const arteDeTeste: Arte = {
	pasta: caminho("nitidez/arte"),
	catalogo: catalogoDeTeste,
};

/**
 * O app, com o Worker, e a página do teste de nitidez (E-47): no dev, ela
 * está em /nitidez/; no build, só sai com `--mode nitidez`, sem o Worker.
 */
export default defineConfig(({ command, mode }) => {
	const nitidez = mode === "nitidez";
	return {
		plugins: [
			sprites({
				tema: caminho("src/client/tema.css"),
				arte:
					nitidez || command === "serve"
						? [arteDoJogo, arteDeTeste]
						: [arteDoJogo],
			}),
			react(),
			tailwindcss(),
			// Nos testes de ponta a ponta, as salas somem com o servidor. Guardadas,
			// as das execuções anteriores acordariam todas juntas, com os turnos
			// vencidos (INA-03), e parariam o servidor.
			nitidez ? null : cloudflare({ persistState: mode !== "e2e" }),
		],
		resolve: { tsconfigPaths: true },
		...(nitidez && {
			build: {
				outDir: "dist-nitidez",
				rollupOptions: { input: caminho("nitidez/index.html") },
			},
		}),
	};
});
