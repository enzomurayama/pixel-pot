import { describe, expect, it } from "vitest";
import { batida, INTERVALO_PING } from "./pulso.ts";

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
