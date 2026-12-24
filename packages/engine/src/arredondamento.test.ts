import { describe, expect, it } from "vitest";
import { arredondar } from "./arredondamento.ts";

describe("VEN-07 arredondamento", () => {
	it.each([
		[100, 3, 33],
		[101, 3, 33],
		[102, 3, 34],
		[5, 10, 0],
		[0, 7, 0],
	])("para baixo: %i / %i = %i", (numerador, divisor, esperado) => {
		expect(arredondar(numerador, divisor, "PARA_BAIXO")).toBe(esperado);
	});

	it.each([
		[5, 2, 3],
		[7, 5, 1],
		[8, 5, 2],
		[3, 2, 2],
		[10, 2, 5],
		[1, 3, 0],
	])(
		"ao mais próximo, com ,5 para cima: %i / %i = %i",
		(numerador, divisor, esperado) => {
			expect(arredondar(numerador, divisor, "MAIS_PROXIMO")).toBe(esperado);
		},
	);

	it("valores altos continuam exatos", () => {
		expect(arredondar(29_999_999, 3, "PARA_BAIXO")).toBe(9_999_999);
	});
});
