import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
	type Estado,
	esquemaEstado,
	estadoInicial,
	type Mesa,
} from "./estado.ts";
import { ativosDa, poteDa } from "./mesa.ts";
import {
	acoesDeAposta,
	type PreviaDeAposta,
	previaAbrirVotacao,
	previaAnularRodada,
	previaAumentar,
	previaComecarJogo,
	previaDeclararVencedorDaPartida,
	previaDeclararVencedores,
	previaEliminar,
	previaRemover,
	type SaldoPrevisto,
} from "./previas.ts";
import { esquemaVisao } from "./protocolo/index.ts";
import { jogar, roteiros } from "./teste-gerador.ts";
import { aceito, type SemVersao } from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";
import { custoDaVotacao } from "./votacao.ts";

/** Todo o dinheiro da partida: os saldos e o pote. */
function dinheiroTotal({ lugares, rodada }: Mesa): number {
	return (
		lugares.reduce((soma, { saldo }) => soma + saldo, 0) +
		(rodada === null ? 0 : poteDa(rodada))
	);
}

/**
 * O que sai do jogo com o comando: o saldo de quem o líder elimina ou remove
 * (ELI-06, INA-04), ou de quem sai da sala (SALA-16), o custo da votação
 * (INA-02) e, se a rodada é anulada, o que quem já saiu dela pôs no pote.
 */
function tiradoDoJogo(
	{ mesa, configuracao }: Estado,
	comando: SemVersao,
): number {
	const saldoDe = (jogador: string) =>
		mesa?.lugares.find(({ id }) => id === jogador)?.saldo ?? 0;
	switch (comando.tipo) {
		case "ELIMINAR_JOGADOR":
		case "REMOVER_JOGADOR":
			return saldoDe(comando.jogador);
		case "SAIR_DA_SALA":
			return saldoDe(comando.idJogador);
		case "ABRIR_VOTACAO":
			return custoDaVotacao(configuracao);
		case "ANULAR_RODADA":
		case "DECLARAR_VENCEDOR_PARTIDA":
			return (mesa?.rodada?.participantes ?? [])
				.filter(({ id }) => !mesa?.lugares.some((lugar) => lugar.id === id))
				.reduce((soma, { ante, aposta }) => soma + ante + aposta, 0);
		default:
			return 0;
	}
}

const saldosDaMesa = ({ mesa }: Estado) =>
	mesa?.lugares.map(({ id, saldo }) => ({ id, saldo }));

/** O que o modal mostraria antes de cada comando que mexe no dinheiro. */
function previaDe(antes: Estado, comando: SemVersao): SaldoPrevisto[] | null {
	if (!("idJogador" in comando)) {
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
		case "ABRIR_VOTACAO":
			return [
				{
					id: comando.idJogador,
					saldo: previaAbrirVotacao(visao)?.saldo ?? Number.NaN,
				},
			];
		case "DECLARAR_VENCEDORES":
			return previaDeclararVencedores(visao, comando.vencedores);
		case "ANULAR_RODADA":
			return previaAnularRodada(visao);
		case "ELIMINAR_JOGADOR":
			return previaEliminar(visao, comando.jogador).saldos;
		case "DECLARAR_VENCEDOR_PARTIDA":
			return previaDeclararVencedorDaPartida(visao, comando.jogador);
		case "REMOVER_JOGADOR":
			return antes.mesa && previaRemover(visao, comando.jogador).saldos;
		case "SAIR_DA_SALA":
			return antes.mesa && previaRemover(visao, comando.idJogador).saldos;
		default:
			return null;
	}
}

describe("propriedades de uma partida qualquer", () => {
	it("o dinheiro total de cada partida é constante, com o que sai do jogo e o custo das votações", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				let saiu = 0;
				let esperado = 0;
				aplicados.forEach(({ comando }, i) => {
					const antes = estados[i] as Estado;
					const { mesa, jogadores, configuracao } = estados[i + 1] as Estado;
					if (comando.tipo === "COMECAR_JOGO") {
						saiu = 0;
						esperado = jogadores.length * configuracao.saldoInicial;
					}
					saiu += tiradoDoJogo(antes, comando);
					if (mesa !== null) {
						expect(dinheiroTotal(mesa) + saiu).toBe(esperado);
					}
				});
			}),
		);
	});

	it("APO-09: enquanto há rodada, há dois ativos ou mais, e a vez é de um deles", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				for (const { mesa, fase, jogadores } of jogar(roteiro).estados) {
					if (mesa?.rodada) {
						const ativos = ativosDa(mesa.rodada).map(({ id }) => id);
						expect(ativos.length).toBeGreaterThan(1);
						for (const id of ativos) {
							expect(jogadores.some((jogador) => jogador.id === id)).toBe(true);
							expect(mesa.lugares).toContainEqual(
								expect.objectContaining({ id, eliminado: false }),
							);
						}
						if (fase === "APOSTAS") {
							expect(ativos).toContain(mesa.rodada.vez);
						}
					}
				}
			}),
		);
	});

	it("ELI-03: só se elimina alguém pelo saldo abaixo do mínimo ou pelo líder", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				aplicados.forEach(({ comando }, i) => {
					const antes = estados[i]?.mesa?.lugares ?? [];
					const { mesa, configuracao } = estados[i + 1] as Estado;
					for (const { id, saldo, eliminado } of mesa?.lugares ?? []) {
						const novo =
							eliminado && !antes.find((lugar) => lugar.id === id)?.eliminado;
						const peloLider =
							comando.tipo === "ELIMINAR_JOGADOR" && comando.jogador === id;
						if (novo && !peloLider) {
							expect(saldo).toBeLessThan(configuracao.valorMinimo);
						}
					}
				});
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
					const { votacao, prazo } = estado.mesa?.rodada ?? {};
					const doJogo = votacao?.prazo ?? prazo ?? null;
					if (estado.fase === "APOSTAS") {
						expect(doJogo).toBeGreaterThan(contexto.agora);
					} else {
						expect(doJogo).toBeNull();
					}
				});
			}),
		);
	});

	it("INA-05: o turno de quem está desconectado tem no máximo 10 s, e o de quem está conectado, o prazo original", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				aplicados.forEach(({ contexto: { agora, conectados } }, i) => {
					const { vez, prazo, prazoOriginal } =
						estados[i + 1]?.mesa?.rodada ?? {};
					if (vez && prazo && prazoOriginal) {
						if (conectados.includes(vez)) {
							expect(prazo).toBe(prazoOriginal);
						} else {
							expect(prazo).toBeLessThanOrEqual(
								Math.min(agora + 10_000, prazoOriginal),
							);
						}
					}
				});
			}),
		);
	});

	it("CONF-04: só os comandos de presença não sobem a versao, e eles não mexem no jogo", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				const semPresenca = ({ mesa, fase, idLider }: Estado) => ({
					fase,
					idLider,
					mesa: mesa && {
						...mesa,
						rodada: mesa.rodada && { ...mesa.rodada, prazo: null },
					},
				});
				aplicados.forEach(({ comando }, i) => {
					const antes = estados[i] as Estado;
					const depois = estados[i + 1] as Estado;
					if (depois.versao === antes.versao) {
						expect([
							"VERIFICAR_PRESENCA",
							"LIDER_OFFLINE",
							"TEMPO_ESGOTADO",
						]).toContain(comando.tipo);
						expect(semPresenca(depois)).toEqual(semPresenca(antes));
					} else {
						expect(depois.versao).toBe(antes.versao + 1);
					}
				});
			}),
		);
	});

	it("LID-02: a liderança só fica livre 2 min depois de o líder cair, e só com ele fora", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				aplicados.forEach(({ contexto }, i) => {
					const { idLider, ausenciaDoLider } = estados[i + 1] as Estado;
					expect(ausenciaDoLider === null).toBe(
						contexto.conectados.includes(idLider ?? ""),
					);
					if (ausenciaDoLider?.liberada) {
						expect(contexto.agora).toBeGreaterThanOrEqual(
							ausenciaDoLider.desde + 120_000,
						);
					}
				});
			}),
		);
	});

	it("SALA-16: o líder é sempre alguém da sala", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				for (const { idLider, jogadores } of jogar(roteiro).estados.slice(1)) {
					expect(jogadores.map(({ id }) => id)).toContain(idLider);
				}
			}),
		);
	});

	it("INA-04: todo id da mesa tem apelido, também depois de uma remoção", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				for (const { mesa, jogadores } of jogar(roteiro).estados) {
					const nomes = [...jogadores, ...(mesa?.removidos ?? [])].map(
						({ id }) => id,
					);
					expect(nomes).toEqual(
						expect.arrayContaining([
							...(mesa?.lugares ?? []).map(({ id }) => id),
							...(mesa?.ultimaRodada?.recebidos ?? []).map(({ id }) => id),
							...(mesa?.ultimaRodada?.eliminados ?? []),
							...(mesa?.vencedores ?? []),
						]),
					);
				}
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
					// Os votos são secretos: a prévia não sabe se o comando acaba a
					// votação, por abri-la com um só eleitor ou por tirar o último.
					const { ultimaVotacao } = depois?.mesa ?? {};
					const acabouVotacao =
						ultimaVotacao?.resultado === "PASSOU" &&
						ultimaVotacao.id !== antes?.mesa?.ultimaVotacao?.id;
					if (depois && previa && !acabouVotacao) {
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
			"ABRIR_VOTACAO",
			"ANULAR_RODADA",
			"ASSUMIR_LIDERANCA",
			"AUMENTAR",
			"COBRIR",
			"COMECAR_JOGO",
			"CONFIGURAR_SALA",
			"DECLARAR_VENCEDORES",
			"DECLARAR_VENCEDOR_PARTIDA",
			"ELIMINAR_JOGADOR",
			"ENTRAR",
			"INICIAR_RODADA_REAL",
			"LIDER_OFFLINE",
			"MAXIMO",
			"NOVA_PARTIDA",
			"PASSAR",
			"PASSAR_LIDERANCA",
			"REMOVER_JOGADOR",
			"SAIR",
			"SAIR_DA_SALA",
			"TEMPO_ESGOTADO",
			"TROCAR_APELIDO",
			"VERIFICAR_PRESENCA",
			"VOTAR",
		]);
	});

	it("INA-02: com uma votação aberta, o turno do alvo está pausado, e só passa a maioria", () => {
		fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				aplicados.forEach(({ comando }, i) => {
					const antes = estados[i]?.mesa?.rodada?.votacao;
					const { mesa } = estados[i + 1] as Estado;
					const aberta = mesa?.rodada?.votacao;
					if (aberta) {
						expect(mesa.rodada).toMatchObject({
							vez: aberta.alvo,
							prazo: null,
							votacaoFeita: true,
						});
					}
					if (antes && comando.tipo === "VOTAR" && !aberta) {
						const sims = antes.eleitores.filter(({ voto }) => voto).length;
						const total = sims + (comando.sim ? 1 : 0);
						expect(mesa?.ultimaVotacao).toEqual({
							id: antes.id,
							alvo: antes.alvo,
							resultado:
								total > antes.eleitores.length / 2 ? "PASSOU" : "FALHOU",
						});
					}
				});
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
