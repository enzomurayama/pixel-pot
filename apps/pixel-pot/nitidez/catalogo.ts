import type { Catalogo } from "../src/client/arte/catalogo.ts";

/** A arte da página de teste: só entra no dev e no build da página. */
export const catalogoDeTeste = {
	sprites: { xadrez: {} },
	molduras: { xadrez: { fatia: 4, aneis: 4 } },
	ladrilhos: {},
} as const satisfies Catalogo;
