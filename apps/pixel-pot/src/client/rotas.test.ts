import { describe, expect, it } from "vitest";
import { caminhoDaSala, lerRota } from "./rotas.ts";

describe("roteador mínimo", () => {
	it("a raiz e qualquer outro caminho são a tela inicial", () => {
		expect(lerRota("/")).toEqual({ tela: "inicio" });
		expect(lerRota("/outra/coisa")).toEqual({ tela: "inicio" });
	});

	it("/s/:id é a sala, com ou sem barra no fim", () => {
		expect(lerRota("/s/abc_-1")).toEqual({ tela: "sala", idSala: "abc_-1" });
		expect(lerRota("/s/abc/")).toEqual({ tela: "sala", idSala: "abc" });
	});

	it("o caminho da sala volta à mesma rota", () => {
		expect(lerRota(caminhoDaSala("Zx9_-a"))).toEqual({
			tela: "sala",
			idSala: "Zx9_-a",
		});
	});

	it("um escape cortado no link não quebra: vira um id inválido", () => {
		expect(lerRota("/s/abc%E0")).toEqual({ tela: "sala", idSala: "abc%E0" });
	});
});
