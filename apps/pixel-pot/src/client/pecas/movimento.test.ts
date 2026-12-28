import { describe, expect, it } from "vitest";
import { naGrade } from "./movimento.ts";

describe("naGrade", () => {
	it("VIS-02: leva a distância ao pixel da arte mais perto", () => {
		expect(naGrade(0, 2)).toBe(0);
		expect(naGrade(4.9, 2)).toBe(4);
		expect(naGrade(5.1, 2)).toBe(6);
		expect(naGrade(-7.4, 3)).toBe(-6);
	});

	it("VIS-02: numa densidade quebrada, cada passo é inteiro no aparelho", () => {
		const densidade = 2.625;
		const u = 5 / densidade;
		for (let px = -300; px <= 300; px += 7.3) {
			const naTela = naGrade(px, u) * densidade;
			expect(naTela).toBeCloseTo(Math.round(naTela), 6);
			expect(Math.abs(Math.round(naTela)) % 5).toBe(0);
		}
	});
});
