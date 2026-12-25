import { describe, expect, it } from "vitest";
import { batida, INTERVALO_PING } from "./pulso.ts";

describe("ARQ-09 o sinal de vida do app", () => {
	it("manda um ping a cada 10 a 15 s, enquanto o servidor responde", () => {
		expect(INTERVALO_PING).toBeGreaterThanOrEqual(10_000);
		expect(INTERVALO_PING).toBeLessThanOrEqual(15_000);
		expect(batida(30_000, 0, false)).toBe("ping");
		expect(batida(30_000, 0, true)).toBe("ping");
	});

	it("sem resposta há mais de 30 s, abre outra conexão", () => {
		expect(batida(30_001, 0, false)).toBe("reconectar");
	});

	it("com a página escondida, só ao voltar", () => {
		expect(batida(60_000, 0, true)).toBe("nada");
	});
});
