import { describe, expect, it } from "vitest";
import { type MedidasDaBorda, sentarNaBorda } from "./borda.ts";

/** Um celular em pé, com o pote na bandeja. */
const emPe: MedidasDaBorda = {
	largura: 320,
	altura: 440,
	recuo: 2,
	assento: { largura: 100, altura: 60 },
	seta: 14,
	folga: 4,
	pote: null,
};

/** Um notebook, com o pote no meio. */
const notebook: MedidasDaBorda = {
	...emPe,
	largura: 1100,
	altura: 400,
	pote: { largura: 60, altura: 50 },
};

describe("ORD-01 os outros em volta da mesa", () => {
	it("a partir de você: sobem pela esquerda, cruzam o alto e descem pela direita", () => {
		const vagas = sentarNaBorda(9, notebook)?.vagas ?? [];
		expect(vagas).toHaveLength(9);
		const esquerda = vagas.filter(({ x }) => x === 2);
		const direita = vagas.filter(({ x }) => x === 1100 - 2 - 100);
		// Os do alto vêm depois de quem sobe e antes de quem desce.
		const alto = vagas.filter(({ y }) => y === 0);
		expect(alto.map(({ x }) => x)).toEqual(
			alto.map(({ x }) => x).toSorted((a, b) => a - b),
		);
		expect(vagas.slice(0, esquerda.length)).toEqual(
			esquerda.toSorted((a, b) => b.y - a.y),
		);
		expect(vagas.slice(-direita.length)).toEqual(
			direita.toSorted((a, b) => a.y - b.y),
		);
	});

	it("os dois lados são espelhados", () => {
		const vagas = sentarNaBorda(6, emPe)?.vagas ?? [];
		const espelhadas = vagas
			.map(({ x, y }) => ({ x: 320 - 100 - x, y }))
			.toReversed();
		expect(espelhadas).toEqual(vagas);
	});

	it.each([1, 2, 3, 4, 5, 6, 7])(
		"%i cabem no celular, sem se encostar",
		(n) => {
			const vagas = sentarNaBorda(n, emPe)?.vagas ?? [];
			expect(vagas).toHaveLength(n);
			for (const [i, a] of vagas.entries()) {
				expect(a.x).toBeGreaterThanOrEqual(0);
				expect(a.x + 100).toBeLessThanOrEqual(320);
				expect(a.y).toBeGreaterThanOrEqual(0);
				expect(a.y + 60).toBeLessThanOrEqual(440);
				for (const b of vagas.slice(i + 1)) {
					const aoLado = Math.abs(a.x - b.x) >= 100 + 4;
					const embaixo = Math.abs(a.y - b.y) >= 60 + 14 + 4;
					expect(aoLado || embaixo).toBe(true);
				}
			}
		},
	);

	it("um só fica no alto, no meio, e ninguém deixa a mesa inteira para o pote", () => {
		expect(sentarNaBorda(1, emPe)?.vagas).toEqual([{ x: 110, y: 0 }]);
		expect(sentarNaBorda(0, notebook)).toEqual({
			vagas: [],
			centro: { x: 0, y: 0, largura: 1100, altura: 400 },
		});
	});

	it("o pote fica entre os lados e embaixo do alto", () => {
		const { vagas, centro } = sentarNaBorda(5, notebook) ?? {
			vagas: [],
			centro: { x: 0, y: 0, largura: 0, altura: 0 },
		};
		for (const { x, y } of vagas) {
			const deLado = x + 100 <= centro.x || x >= centro.x + centro.largura;
			const emCima = y + 60 <= centro.y;
			expect(deLado || emCima).toBe(true);
		}
	});

	it("os dois lados não se cobrem, mesmo com um só no alto", () => {
		// Um saldo de 7 dígitos deixa o assento com quase metade da mesa.
		const largos = { ...emPe, assento: { largura: 170, altura: 60 } };
		expect(sentarNaBorda(3, largos)).toBeNull();
	});

	it("não cabe: a borda desiste, em vez de sobrepor os assentos", () => {
		expect(sentarNaBorda(9, { ...emPe, altura: 200 })).toBeNull();
		// Cabem os assentos, mas não o pote no meio deles.
		expect(sentarNaBorda(6, emPe)).not.toBeNull();
		expect(
			sentarNaBorda(6, { ...emPe, pote: { largura: 200, altura: 50 } }),
		).toBeNull();
	});
});
