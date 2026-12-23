import { VERSAO_PROTOCOLO } from "@pixel-pot/engine";

export default {
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);
		if (request.method === "GET" && url.pathname === "/api/saude") {
			return Response.json({ ok: true, versaoProtocolo: VERSAO_PROTOCOLO });
		}
		return new Response("Not found", { status: 404 });
	},
};
