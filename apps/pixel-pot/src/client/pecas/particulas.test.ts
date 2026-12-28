import { describe, expect, it } from "vitest";
import { vooDaParticula } from "./particulas.ts";

const QUANTAS = 10;
const ALCANCE = 24;
const voos = Array.from({ length: QUANTAS }, (_, i) =>
	vooDaParticula(i, QUANTAS, ALCANCE),
);

describe("vooDaParticula", () => {
	it("VIS-02: sai do meio e anda em pixels inteiros da arte, sem passar do alcance", () => {
		for (const voo of voos) {
			expect(Math.hypot(voo[0]?.x ?? 1, voo[0]?.y ?? 1)).toBe(0);
			for (const { x, y } of voo) {
				expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
				// Um pixel a mais, do arredondamento.
				expect(Math.hypot(x, y)).toBeLessThanOrEqual(ALCANCE + 1);
			}
		}
	});

	it("espalha as partículas para todos os lados", () => {
		const fins = voos.map((voo) => voo.at(-1) ?? { x: 0, y: 0 });
		for (const lado of [
			fins.some(({ x }) => x > 5),
			fins.some(({ x }) => x < -5),
			fins.some(({ y }) => y > 5),
			fins.some(({ y }) => y < -5),
		]) {
			expect(lado).toBe(true);
		}
	});
});
