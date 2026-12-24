import {
	CONFIGURACAO_PADRAO,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import { novidade } from "./novidades.ts";

const ana = { id: "ana", apelido: "Ana", cor: "rosa" } as const;
const beto = { id: "beto", apelido: "Beto", cor: "lima" } as const;

function visao(campos: Partial<VisaoJogador> = {}): VisaoJogador {
	return {
		idSala: "s",
		versao: 1,
		fase: "LOBBY",
		eu: "beto",
		idLider: "ana",
		jogadores: [ana, beto],
		configuracao: CONFIGURACAO_PADRAO,
		mesa: null,
		...campos,
	};
}

function mesa(
	situacao: "ATIVO" | "ELIMINADO",
	eliminados: string[] = [],
): VisaoMesa {
	return {
		rodada: 2,
		lugares: [{ id: "beto", saldo: 0, aposta: 0, situacao }],
		ordem: [],
		pote: 0,
		vez: null,
		prazo: null,
		teto: 0,
		maiorAposta: 0,
		ultimaRodada: { numero: 1, tipo: "VITORIA", recebidos: [], eliminados },
		vencedores: [],
		removidos: [],
	};
}

describe("o que o líder fez com quem olha", () => {
	it("nada a contar na primeira visão, nem numa mudança comum", () => {
		expect(novidade(null, visao())).toBeNull();
		expect(novidade(visao(), visao({ versao: 2 }))).toBeNull();
		// Quem entra agora numa sala vazia já entra como líder.
		expect(
			novidade(visao({ eu: null }), visao({ idLider: "beto" })),
		).toBeNull();
	});

	it("INA-04: conta a quem foi removido", () => {
		expect(novidade(visao(), visao({ eu: null }))).toMatch(/tirou você/);
	});

	it("LID-01: conta a quem recebeu a liderança", () => {
		expect(novidade(visao(), visao({ idLider: "beto" }))).toMatch(/liderança/);
	});

	it("ELI-06: conta a quem o líder eliminou, mas não a quem saiu por saldo", () => {
		const antes = visao({ mesa: mesa("ATIVO") });

		expect(novidade(antes, visao({ mesa: mesa("ELIMINADO") }))).toMatch(
			/eliminou você/,
		);
		expect(
			novidade(antes, visao({ mesa: mesa("ELIMINADO", ["beto"]) })),
		).toBeNull();
		expect(
			novidade(
				visao({ mesa: mesa("ELIMINADO") }),
				visao({ mesa: mesa("ELIMINADO") }),
			),
		).toBeNull();
	});
});
