import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { type Estado, esquemaEstado, estadoInicial } from "./estado.ts";
import { poteDa } from "./mesa.ts";
import { esquemaVisao } from "./protocolo/index.ts";
import { jogar, roteiros } from "./teste-gerador.ts";
import { aceito } from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

/** Todo o dinheiro da partida: os saldos e o pote. */
function dinheiroTotal({ mesa }: Estado): number | null {
	return mesa === null
		? null
		: mesa.lugares.reduce((soma, { saldo }) => soma + saldo, 0) +
				poteDa(mesa.rodada);
}

describe("propriedades de uma partida qualquer", () => {
	it("o dinheiro total de cada partida é constante", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const esperado = roteiro.jogadores * roteiro.configuracao.saldoInicial;
				for (const estado of jogar(roteiro).estados) {
					expect(dinheiroTotal(estado) ?? esperado).toBe(esperado);
				}
			}),
		);
	});

	it("APR-07: nenhum saldo fica negativo", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				for (const { mesa } of jogar(roteiro).estados) {
					for (const { saldo } of mesa?.lugares ?? []) {
						expect(saldo).toBeGreaterThanOrEqual(0);
					}
				}
			}),
		);
	});

	it("ARQ-02: a mesma semente com os mesmos comandos dá o mesmo estado", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				const repetido = aplicados.reduce(
					(estado, { comando, contexto }) => aceito(estado, comando, contexto),
					estadoInicial("sala-1"),
				);
				expect(repetido).toEqual(estados.at(-1));
			}),
		);
	});

	it("ARQ-12: todo estado e toda visão passam nos esquemas", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados } = jogar(roteiro);
				for (const estado of estados) {
					expect(esquemaEstado.parse(estado)).toEqual(estado);
					for (const id of ["j1", "j2", "visitante"]) {
						const visao = visaoDoJogador(estado, id);
						expect(esquemaVisao.parse(visao)).toEqual(visao);
					}
				}
			}),
		);
	});
});
