import { describe, expect, it } from "vitest";
import { segundosAte } from "./prazo.ts";

describe("INA-01 o contador do turno", () => {
	it("arredonda para cima, e só chega a 0 quando o tempo acabou", () => {
		expect(segundosAte(60_000, 0)).toBe(60);
		expect(segundosAte(60_000, 1)).toBe(60);
		expect(segundosAte(60_000, 59_001)).toBe(1);
		expect(segundosAte(60_000, 60_000)).toBe(0);
		expect(segundosAte(60_000, 75_000)).toBe(0);
	});
});
