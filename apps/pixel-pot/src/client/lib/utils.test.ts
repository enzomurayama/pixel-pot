import { expect, it } from "vitest";
import { variaveisDoPixel } from "../pecas/pixel.ts";
import { cn } from "./utils.ts";

const tamanhos = Object.keys(
	variaveisDoPixel({ alvo: 2, larga: false, densidade: 1 }),
)
	.filter((nome) => nome.startsWith("--text-"))
	.map((nome) => nome.slice(2));

it("VIS-04 os tamanhos de texto do tema convivem com as cores", () => {
	expect(tamanhos).toHaveLength(5);
	for (const tamanho of tamanhos) {
		expect(cn(tamanho, "text-marfim")).toBe(`${tamanho} text-marfim`);
		expect(cn("text-sm", tamanho)).toBe(tamanho);
	}
});
