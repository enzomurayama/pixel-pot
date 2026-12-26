import { CODIGO_FECHAMENTO, VISITANTES_DEMAIS } from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import { batida, comoVoltar, INTERVALO_PING } from "./pulso.ts";

describe("A volta depois de a conexão fechar", () => {
	it("numa queda, volta logo", () => {
		expect(comoVoltar(1006, false)).toBe("logo");
	});

	it("com a sala encerrada, não volta", () => {
		for (const codigo of Object.values(CODIGO_FECHAMENTO)) {
			expect(comoVoltar(codigo, true)).toBe("nunca");
		}
	});

	it("com visitantes demais, só quem tem assento volta logo", () => {
		expect(comoVoltar(VISITANTES_DEMAIS, false)).toBe("depois");
		expect(comoVoltar(VISITANTES_DEMAIS, true)).toBe("logo");
	});
});

describe("ARQ-09 o sinal de vida do app", () => {
	const aos = (agora: number, mudancas = {}) =>
		batida({
			agora,
			ultimoSinal: 0,
			offline: false,
			escondida: false,
			...mudancas,
		});

	it("manda um ping a cada 10 a 15 s, enquanto o servidor responde", () => {
		expect(INTERVALO_PING).toBeGreaterThanOrEqual(10_000);
		expect(INTERVALO_PING).toBeLessThanOrEqual(15_000);
		expect(aos(30_000)).toBe("ping");
		expect(aos(30_000, { escondida: true })).toBe("ping");
	});

	it("sem resposta há mais de 30 s, abre outra conexão", () => {
		expect(aos(30_001)).toBe("reconectar");
	});

	it("se o servidor já deu a pessoa como offline, o ping não o acordaria", () => {
		expect(aos(1_000, { offline: true })).toBe("reconectar");
	});

	it("com a página escondida, só ao voltar", () => {
		expect(aos(60_000, { escondida: true })).toBe("nada");
		expect(aos(1_000, { offline: true, escondida: true })).toBe("nada");
	});
});
