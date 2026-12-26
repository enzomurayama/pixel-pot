import { CATALOGO, ICONES_GENERICOS } from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import { catalogo } from "../arte/catalogo.ts";
import {
	iconeDe,
	precoPorExtenso,
	spriteDoGenerico,
} from "./aprimoramentos.ts";

describe("o ícone de cada aprimoramento", () => {
	it("cada item do catálogo tem um ícone, e nenhum se repete", () => {
		const icones = CATALOGO.map(iconeDe);
		expect(icones).not.toContain(null);
		expect(new Set(icones).size).toBe(CATALOGO.length);
	});

	it("PERS-11: cada genérico tem um desenho, e nenhum é o de um oficial", () => {
		for (const icone of ICONES_GENERICOS) {
			expect(catalogo.sprites[spriteDoGenerico(icone)]).toEqual({
				recolorido: "icone",
			});
		}
	});
});

describe("PERS-12 o preço mostra o múltiplo e o valor", () => {
	it("segue o valor mínimo", () => {
		expect(precoPorExtenso({ precoMultiplo: 2 }, 10)).toBe("2x = 20");
		expect(precoPorExtenso({ precoMultiplo: 2 }, 25)).toBe("2x = 50");
	});

	it("o múltiplo quebrado leva vírgula, e o valor, o ponto de milhar", () => {
		expect(precoPorExtenso({ precoMultiplo: 2.5 }, 10)).toBe("2,5x = 25");
		expect(precoPorExtenso({ precoMultiplo: 2.5 }, 1000)).toBe("2,5x = 2.500");
	});

	it("o valor arredonda como a cobrança: ,5 para cima e no mínimo 1", () => {
		expect(precoPorExtenso({ precoMultiplo: 1.5 }, 5)).toBe("1,5x = 8");
		expect(precoPorExtenso({ precoMultiplo: 0.5 }, 1)).toBe("0,5x = 1");
	});
});
