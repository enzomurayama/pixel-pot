import { esquemaIdSala, VERSAO_PROTOCOLO } from "@pixel-pot/engine";
import { getServerByName } from "partyserver";
import { base64urlAleatorio } from "./aleatorio.ts";

export { Sala } from "./sala.ts";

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
			// SALA-12: 128 bits aleatórios em base64url, impossíveis de adivinhar.
			const idSala = base64urlAleatorio(16);
			const sala = await getServerByName(ctx.exports.Sala, idSala);
			await sala.criar();
			return Response.json({ idSala }, { status: 201 });
		}
		// As salas ficam em /parties/sala/:id, endereçadas pelo nome (ARQ-08). Um
		// id fora do formato da SALA-12 nem chega a um Durable Object, e um pedido
		// sem WebSocket também não: o partyserver gravaria o nome dele para sempre.
		const sala = /^\/parties\/sala\/([^/]+)$/.exec(url.pathname)?.[1];
		if (
			sala !== undefined &&
			esquemaIdSala.safeParse(sala).success &&
			request.headers.get("Upgrade")?.toLowerCase() === "websocket"
		) {
			const salas = ctx.exports.Sala;
			return salas.get(salas.idFromName(sala)).fetch(request);
		}
		return new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler<Cloudflare.Env>;
