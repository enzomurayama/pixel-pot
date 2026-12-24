import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
	type Estado,
	esquemaEstado,
	estadoInicial,
	type Mesa,
} from "./estado.ts";
import { poteDa } from "./mesa.ts";
import { proximoPrazo } from "./prazos.ts";
import {
	acoesDeAposta,
	type PreviaDeAposta,
	previaAnularRodada,
	previaAumentar,
	previaComecarJogo,
	previaDeclararVencedores,
	type SaldoPrevisto,
} from "./previas.ts";
import { esquemaVisao } from "./protocolo/index.ts";
import { jogar, roteiros } from "./teste-gerador.ts";
import { aceito, type SemVersao } from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

/** Todo o dinheiro da partida: os saldos e o pote. */
function dinheiroTotal({ lugares, rodada }: Mesa): number {
	return (
		lugares.reduce((soma, { saldo }) => soma + saldo, 0) +
		(rodada === null ? 0 : poteDa(rodada))
	);
}

const saldosDaMesa = ({ mesa }: Estado) =>
	mesa?.lugares.map(({ id, saldo }) => ({ id, saldo }));

/** O que o modal mostraria antes de cada comando que mexe no dinheiro. */
function previaDe(antes: Estado, comando: SemVersao): SaldoPrevisto[] | null {
	if (comando.tipo === "TEMPO_ESGOTADO") {
		return null;
	}
	const visao = visaoDoJogador(antes, comando.idJogador);
	const soMinha = (previa: PreviaDeAposta | null | undefined) =>
		previa ? [{ id: comando.idJogador, saldo: previa.saldo }] : [];
	switch (comando.tipo) {
		case "COMECAR_JOGO":
			return previaComecarJogo(visao, antes.configuracao);
		case "COBRIR":
			return soMinha(acoesDeAposta(visao)?.cobrir);
		case "SAIR":
			return soMinha(acoesDeAposta(visao)?.sair);
		case "MAXIMO":
			return soMinha(acoesDeAposta(visao)?.maximo);
		case "AUMENTAR":
			return soMinha(previaAumentar(visao, comando.novoTotal));
		case "DECLARAR_VENCEDORES":
			return previaDeclararVencedores(visao, comando.vencedores);
		case "ANULAR_RODADA":
			return previaAnularRodada(visao);
		default:
			return null;
	}
}

describe("propriedades de uma partida qualquer", () => {
	it("o dinheiro total de cada partida é constante", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				for (const { mesa, configuracao } of jogar(roteiro).estados) {
					if (mesa !== null) {
						expect(dinheiroTotal(mesa)).toBe(
							mesa.lugares.length * configuracao.saldoInicial,
						);
					}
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

	it("INA-01: há um prazo aberto nas apostas, e só nelas", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				aplicados.forEach(({ contexto }, i) => {
					const estado = estados[i + 1] as Estado;
					const prazo = proximoPrazo(estado);
					if (estado.fase === "APOSTAS") {
						expect(prazo).toBeGreaterThan(contexto.agora);
					} else {
						expect(prazo).toBeNull();
					}
				});
			}),
		);
	});

	it("CONF-03: cada prévia bate com o saldo depois do comando", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				aplicados.forEach(({ comando }, i) => {
					const antes = estados[i];
					const depois = estados[i + 1];
					const previa = antes && previaDe(antes, comando);
					if (depois && previa) {
						expect(previa).not.toEqual([]);
						for (const { id, saldo } of previa) {
							expect(saldosDaMesa(depois)).toContainEqual({ id, saldo });
						}
					}
				});
			}),
		);
	});

	it("o gerador chega ao FIM, à nova partida e à rodada anulada", async () => {
		const vistos = new Set<string>();
		for (const roteiro of await fc.sample(roteiros, {
			numRuns: 100,
			seed: 1,
		})) {
			for (const { comando } of jogar(roteiro).aplicados) {
				vistos.add(comando.tipo);
			}
		}

		expect([...vistos].sort()).toEqual([
			"ANULAR_RODADA",
			"AUMENTAR",
			"COBRIR",
			"COMECAR_JOGO",
			"CONFIGURAR_SALA",
			"DECLARAR_VENCEDORES",
			"ENTRAR",
			"INICIAR_RODADA_REAL",
			"MAXIMO",
			"NOVA_PARTIDA",
			"PASSAR",
			"SAIR",
			"TEMPO_ESGOTADO",
			"TROCAR_APELIDO",
		]);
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
