import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { sprites } from "./sprites/plugin.ts";
import { catalogo } from "./src/client/arte/catalogo.ts";

const caminho = (relativo: string) =>
	fileURLToPath(new URL(relativo, import.meta.url));

export default defineConfig({
	plugins: [
		sprites({
			tema: caminho("src/client/tema.css"),
			arte: [{ pasta: caminho("src/client/arte"), catalogo }],
		}),
		react(),
		tailwindcss(),
		cloudflare(),
	],
	resolve: { tsconfigPaths: true },
});
