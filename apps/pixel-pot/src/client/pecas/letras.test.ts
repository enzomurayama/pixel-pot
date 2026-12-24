import { describe, expect, it } from "vitest";
import { catalogo } from "../arte/catalogo.ts";
import { quadroDaInicial } from "./letras.ts";

const estrela = quadroDaInicial("★");

describe("VIS-07 a inicial do medalhão", () => {
	it("a tira tem um quadro para cada letra", () => {
		expect(estrela).toBe(catalogo.sprites.letras.quadros - 1);
	});

	it.each([
		["Enzo", "E"],
		["ana", "A"],
		["7 de copas", "7"],
		["Ítalo", "Í"],
		["çelik", "Ç"],
		// O acento escrito à parte (NFD), como em alguns teclados.
		["E\u0301rica", "É"],
	])("%s usa o desenho de %s", (apelido, letra) => {
		expect(quadroDaInicial(apelido)).toBe(quadroDaInicial(letra));
		expect(quadroDaInicial(apelido)).not.toBe(estrela);
	});

	it.each([
		["Ünal", "U"],
		["Ñandu", "N"],
	])("sem desenho para o acento, %s usa %s", (apelido, letra) => {
		expect(quadroDaInicial(apelido)).toBe(quadroDaInicial(letra));
	});

	it.each(["👩‍👩‍👧 Família", "Жук", "&co", "ßeta", ""])(
		"%s usa a estrela",
		(apelido) => {
			expect(quadroDaInicial(apelido)).toBe(estrela);
		},
	);
});
