import { describe, expect, it } from "vitest";
import { sobraAte } from "./encaixe.ts";

describe("VIS-02 encaixe na grade do aparelho", () => {
	it.each([
		[100, 1, 0],
		[100.5, 1, 0.5],
		[100.25, 1, -0.25],
		[10.5, 2, 0],
		[10.25, 2, 0.25],
	])("de %f px na densidade %f, falta %f", (posicao, densidade, sobra) => {
		expect(sobraAte(posicao, densidade)).toBeCloseTo(sobra, 10);
	});

	it("duas peças no mesmo meio pixel vão para o mesmo lado", () => {
		// 10,5 pixels, e 1/64 de px a menos: o arredondamento do navegador.
		const [uma = 0, outra = 0] = [4, 4 - 1 / 64].map((posicao) =>
			Math.round((posicao + sobraAte(posicao, 2.625)) * 2.625),
		);
		expect(uma).toBe(outra);
	});

	it("depois da sobra, a origem cai num pixel inteiro, também em 2,625", () => {
		for (const posicao of [0.1, 17.33, 195, 201.7]) {
			const pixel = (posicao + sobraAte(posicao, 2.625)) * 2.625;
			expect(pixel).toBeCloseTo(Math.round(pixel), 8);
		}
	});
});
