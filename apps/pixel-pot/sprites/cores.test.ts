import { describe, expect, it } from "vitest";
import { CHAVES, lerTema, trocasDaVariacao } from "./cores.ts";

describe("VIS-04 paleta lida do tema.css", () => {
	it("lê os blocos do tema final, sem os provisórios nem os comentários", () => {
		const tema = lerTema(`
			@theme { --color-mesa: #1f3b2d; }
			@theme static {
				/* --color-antiga: #ffffff; */
				--color-ouro: #F9A31B;
				--font-titulo: "Jersey 10";
			}
			@theme static { --color-ficha-azul-base: #285cc4; }
		`);
		expect([...tema]).toEqual([
			["ouro", "#f9a31b"],
			["ficha-azul-base", "#285cc4"],
		]);
	});

	it("troca cada cor-chave pela do tema, e acusa a que falta", () => {
		const tema = new Map([["marfim", "#fef3c0"]]);
		expect([...trocasDaVariacao(tema, "letra", "normal")]).toEqual([
			[CHAVES.listra, "#fef3c0"],
		]);
		expect(() => trocasDaVariacao(tema, "letra", "eliminado")).toThrow(
			"tema.css não tem a cor --color-cinza-brilho",
		);
	});
});
