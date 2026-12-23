import { VERSAO_PROTOCOLO } from "@pixel-pot/engine";
import { getServerByName } from "partyserver";

export { Sala } from "./sala.ts";

/** SALA-12: 128 bits aleatórios em base64url, impossíveis de adivinhar. */
function gerarIdSala(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	return btoa(String.fromCharCode(...bytes))
		.replaceAll("+", "-")
		.replaceAll("/", "_")
		.replaceAll("=", "");
}

export default {
	async fetch(
		request: Request,
		_env: Cloudflare.Env,
		ctx: ExecutionContext,
	): Promise<Response> {
		const url = new URL(request.url);
		if (request.method === "GET" && url.pathname === "/api/saude") {
			return Response.json({ ok: true, versaoProtocolo: VERSAO_PROTOCOLO });
		}
		if (request.method === "POST" && url.pathname === "/api/salas") {
			const idSala = gerarIdSala();
			const sala = await getServerByName(ctx.exports.Sala, idSala);
			await sala.criar();
			return Response.json({ idSala }, { status: 201 });
		}
		// As salas ficam em /parties/sala/:id, endereçadas pelo nome (ARQ-08). Um
		// id fora do formato de gerarIdSala nem chega a um Durable Object.
		const sala = /^\/parties\/sala\/([A-Za-z0-9_-]{22})$/.exec(
			url.pathname,
		)?.[1];
		if (sala !== undefined) {
			const salas = ctx.exports.Sala;
			return salas.get(salas.idFromName(sala)).fetch(request);
		}
		return new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler<Cloudflare.Env>;
