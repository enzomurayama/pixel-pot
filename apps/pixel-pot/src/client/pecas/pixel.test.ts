import { describe, expect, it } from "vitest";
import { inteiroNoAparelho, variaveisDoPixel } from "./pixel.ts";

describe("VIS-02 pixel da arte inteiro em pixels do aparelho", () => {
	it.each([
		{ alvo: 2, densidade: 1, k: 2 },
		{ alvo: 2, densidade: 2, k: 4 },
		{ alvo: 2, densidade: 2.625, k: 5 },
		{ alvo: 2, densidade: 2.75, k: 6 },
		{ alvo: 2, densidade: 3, k: 6 },
		{ alvo: 4, densidade: 1.25, k: 5 },
		{ alvo: 3, densidade: 1.5, k: 5 },
		// Com o zoom do navegador muito baixo, ainda sobra um pixel.
		{ alvo: 2, densidade: 0.2, k: 1 },
	])(
		"alvo $alvo na densidade $densidade: $k pixels",
		({ alvo, densidade, k }) => {
			expect(inteiroNoAparelho(alvo, densidade) * densidade).toBeCloseTo(k, 10);
		},
	);

	it("num Android de densidade 2,625, o --u é 5 pixels do aparelho", () => {
		const { "--u": u } = variaveisDoPixel({
			alvo: 2,
			larga: false,
			densidade: 2.625,
		});

		expect(Number.parseFloat(u ?? "")).toBeCloseTo(1.905, 3);
	});
});

describe("VIS-02 tamanhos nítidos da Jersey 10", () => {
	const px = (tela: Parameters<typeof variaveisDoPixel>[0]) =>
		Object.fromEntries(
			Object.entries(variaveisDoPixel(tela)).map(([nome, valor]) => [
				nome,
				Number(Number.parseFloat(valor).toFixed(2)),
			]),
		);

	it("em densidade inteira, são os do guia visual", () => {
		expect(px({ alvo: 2, larga: false, densidade: 2 })).toEqual({
			"--u": 2,
			"--text-legenda": 18.67,
			"--text-nome": 18.67,
			"--text-corpo": 28,
			"--text-titulo": 37.33,
			"--text-numero": 56,
		});
	});

	it("em densidade quebrada, o pixel da fonte também é inteiro no aparelho", () => {
		const densidade = 2.625;
		for (const [nome, valor] of Object.entries(
			variaveisDoPixel({ alvo: 2, larga: false, densidade }),
		)) {
			const porPixel = Number.parseFloat(valor) / (nome === "--u" ? 1 : 28 / 3);
			const noAparelho = porPixel * densidade;
			expect(noAparelho).toBeCloseTo(Math.round(noAparelho), 6);
		}
	});

	it("os nomes crescem com a arte e têm no mínimo 28 px no notebook", () => {
		const nome = (alvo: 2 | 3 | 4, larga: boolean) =>
			px({ alvo, larga, densidade: 1 })["--text-nome"];

		expect(nome(3, false)).toBe(28);
		expect(nome(2, true)).toBe(28);
		expect(nome(4, true)).toBe(37.33);
	});
});
