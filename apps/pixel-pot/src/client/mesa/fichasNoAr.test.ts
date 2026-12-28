import type { IdJogador } from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import type { Assento } from "./assentos.ts";
import { quemPos, verPote } from "./fichasNoAr.ts";

/** O pote visto numa rodada, com a aposta de cada um. */
function pote(rodada: string, apostas: Record<string, number>) {
	return verPote(
		rodada,
		Object.entries(apostas).map(([id, aposta]) => ({ id, aposta }) as Assento),
	);
}
const ids = (...nomes: string[]) => nomes as IdJogador[];

describe("quemPos", () => {
	it("VIS-03: só quem aumentou a própria aposta manda fichas", () => {
		const antes = pote("1.1", { ana: 10, beto: 10 });
		expect(quemPos(antes, pote("1.1", { ana: 10, beto: 30 }))).toEqual(
			ids("beto"),
		);
		expect(quemPos(antes, antes)).toEqual([]);
	});

	it("APO-11: numa rodada nova, todos os que pagaram o ante mandam", () => {
		const antes = pote("1.1", { ana: 50, beto: 50, caio: 50 });
		// O Caio foi eliminado: não está mais na rodada.
		expect(quemPos(antes, pote("1.2", { ana: 10, beto: 10, caio: 0 }))).toEqual(
			ids("ana", "beto"),
		);
	});

	it("INA-02: quem recebe as apostas de volta não manda", () => {
		expect(
			quemPos(
				pote("1.1", { ana: 40, beto: 20 }),
				pote("1.1", { ana: 0, beto: 20 }),
			),
		).toEqual([]);
	});

	it("quem ainda não viu a mesa vê todas as fichas", () => {
		expect(
			quemPos(verPote("", []), pote("1.1", { ana: 10, beto: 10 })),
		).toEqual(ids("ana", "beto"));
	});
});
