import { exports } from "cloudflare:workers";
import { VERSAO_PROTOCOLO } from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";

describe("Worker", () => {
	it("GET /api/saude responde ok com a versão do protocolo", async () => {
		const resposta = await exports.default.fetch(
			new Request("http://localhost/api/saude"),
		);

		expect(resposta.status).toBe(200);
		expect(await resposta.json()).toEqual({
			ok: true,
			versaoProtocolo: VERSAO_PROTOCOLO,
		});
	});
});
