import type { VisaoMesa } from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import { alguemCaiu, verEliminados } from "./tremor.ts";

/** Os eliminados vistos numa partida em que sentam Ana, Beto e Caio. */
function vista(partida: number, ...caidos: string[]) {
	const lugares = ["ana", "beto", "caio"].map((id) => ({
		id,
		situacao: caidos.includes(id) ? "ELIMINADO" : "ATIVO",
	}));
	return verEliminados({ partida, lugares } as unknown as VisaoMesa);
}

describe("alguemCaiu", () => {
	it("VIS-02: treme quando alguém é eliminado, e só na hora", () => {
		expect(alguemCaiu(vista(1), vista(1, "ana"))).toBe(true);
		expect(alguemCaiu(vista(1, "ana"), vista(1, "ana", "beto"))).toBe(true);
		expect(alguemCaiu(vista(1, "ana"), vista(1, "ana"))).toBe(false);
	});

	it("SALA-14: a partida nova não conta os eliminados da anterior", () => {
		expect(alguemCaiu(vista(1, "ana"), vista(2))).toBe(false);
		expect(alguemCaiu(vista(1), vista(2, "ana"))).toBe(false);
	});
});
