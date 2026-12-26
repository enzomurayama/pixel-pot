import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { prazoDoJogo } from "./alarme.ts";
import { CATALOGO, precoDe } from "./aprimoramentos.ts";
import { gastoEmCompras } from "./compras.ts";
import {
	type Estado,
	esquemaEstado,
	estadoInicial,
	type Mesa,
} from "./estado.ts";
import { ativosDa, poteDa } from "./mesa.ts";
import { aprimoramentoDaSala } from "./personalizados.ts";
import {
	acoesDeAposta,
	previaAbrirVotacao,
	previaAnularRodada,
	previaAumentar,
	previaComecarJogo,
	previaDasCompras,
	previaDeclararVencedorDaPartida,
	previaDeclararVencedores,
	previaEliminar,
	previaRemover,
	type SaldoPrevisto,
} from "./previas.ts";
import { esquemaVisao } from "./protocolo/index.ts";
import { compraDe } from "./resolucao.ts";
import { jogar, personalizadoDe, roteiros } from "./teste-gerador.ts";
import {
	aceito,
	comSaldos,
	ordemDe,
	partidaDe,
	type SemVersao,
} from "./teste-util.ts";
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
 * (INA-02), o preço da compra (APR-05) e, se a rodada é anulada, o que quem já
 * saiu dela pôs no pote.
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
		case "COMPRAR": {
			const comprado = aprimoramentoDaSala(configuracao, comando.aprimoramento);
			return comprado ? precoDe(comprado, configuracao.valorMinimo) : 0;
		}
		case "ANULAR_RODADA":
		case "DECLARAR_VENCEDOR_PARTIDA":
			return (mesa?.rodada?.participantes ?? [])
				.filter(({ id }) => !mesa?.lugares.some((lugar) => lugar.id === id))
				.reduce((soma, { ante, aposta }) => soma + ante + aposta, 0);
		default:
			return 0;
	}
}

/** O resultado da rodada que este comando acabou, se acabou alguma. */
function acabouRodada(antes: Estado, depois: Estado) {
	const resultado = depois.mesa?.ultimaRodada;
	return resultado && resultado.numero === antes.mesa?.rodada?.numero
		? resultado
		: null;
}

/** O que o banco pagou de bônus com o comando (EFE-01). */
function bonusPagos(antes: Estado, depois: Estado, id?: string): number {
	return (acabouRodada(antes, depois)?.bonus ?? [])
		.filter((bonus) => id === undefined || bonus.id === id)
		.reduce((soma, { valor }) => soma + valor, 0);
}

const saldosDaMesa = ({ mesa }: Estado) =>
	mesa?.lugares.map(({ id, saldo }) => ({ id, saldo }));

/** O que o modal mostraria antes de cada comando que mexe no dinheiro. */
function previaDe(antes: Estado, comando: SemVersao): SaldoPrevisto[] | null {
	if (!("idJogador" in comando)) {
		return null;
	}
	const visao = visaoDoJogador(antes, comando.idJogador);
	const soMinha = (previa: { saldo: number } | null | undefined) =>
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
		case "COMPRAR":
			return previaDasCompras(visao)
				? soMinha(
						previaDasCompras(visao)?.opcoes.find(
							({ aprimoramento }) => aprimoramento.id === comando.aprimoramento,
						),
					)
				: [];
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

/** A escolha sorteada de um jogador: uma compra que cabe no saldo, ou nada. */
function escolhaDe(
	estado: Estado,
	idJogador: string,
	{ opcao, alvo }: { opcao: number; alvo: number },
): SemVersao | null {
	const visao = visaoDoJogador(estado, idJogador);
	const previa = previaDasCompras(visao);
	const compras = visao.mesa?.compras?.id ?? -1;
	if (previa === null) {
		return null;
	}
	const podem = previa.opcoes.filter(({ impedimento }) => impedimento === null);
	const aprimoramento = podem[opcao % (podem.length + 1)]?.aprimoramento;
	return aprimoramento === undefined
		? { tipo: "NAO_COMPRAR", idJogador, compras }
		: {
				tipo: "COMPRAR",
				idJogador,
				compras,
				aprimoramento: aprimoramento.id,
				alvo:
					aprimoramento.alvo === "UM_JOGADOR"
						? (previa.alvos[alvo % previa.alvos.length] ?? null)
						: null,
			};
}

/** O que dá para fazer nas apostas das duas partidas, com o mesmo comando. */
function comandosComuns(par: readonly [Estado, Estado]): SemVersao[] {
	const possiveis = (estado: Estado): SemVersao[] => {
		const { vez, votacao, participantes } = estado.mesa?.rodada ?? {};
		if (votacao) {
			const falta = votacao.eleitores.find(({ voto }) => voto === null);
			const voto = { idJogador: falta?.id ?? "", votacao: votacao.id };
			return [
				{ tipo: "VOTAR", ...voto, sim: true },
				{ tipo: "VOTAR", ...voto, sim: false },
			];
		}
		const idJogador = vez ?? "";
		const acoes = acoesDeAposta(visaoDoJogador(estado, idJogador));
		const abre = (participantes ?? []).filter(
			({ id }) =>
				previaAbrirVotacao(visaoDoJogador(estado, id))?.impedimento === null,
		);
		return [
			...(acoes?.passar ? [{ tipo: "PASSAR", idJogador } as const] : []),
			...(acoes?.cobrir ? [{ tipo: "COBRIR", idJogador } as const] : []),
			...(acoes?.aumentar
				? [
						{
							tipo: "AUMENTAR",
							idJogador,
							novoTotal: acoes.aumentar.minimo,
						} as const,
					]
				: []),
			{ tipo: "SAIR", idJogador },
			...abre.map(
				({ id }) => ({ tipo: "ABRIR_VOTACAO", idJogador: id }) as const,
			),
			{ tipo: "ELIMINAR_JOGADOR", idJogador: "j1", jogador: idJogador },
		];
	};
	const daOutra = possiveis(par[1]).map((comando) => JSON.stringify(comando));
	return possiveis(par[0]).filter((comando) =>
		daOutra.includes(JSON.stringify(comando)),
	);
}

/** As apostas fecharam, ou a rodada acabou: as compras já não são segredo. */
function revelou(fase: Estado["fase"], mesa: Estado["mesa"]): boolean {
	return fase !== "APOSTAS" || mesa?.ultimaRodada != null;
}

/**
 * O que o jogador gastou em compras sem quem manda o comando saber (APR-09): a
 * prévia mostra o saldo dele de antes delas (CONF-03).
 */
function gastoSecreto(antes: Estado, comando: SemVersao, id: string): number {
	const revelado = antes.fase !== "COMPRAS" && antes.fase !== "APOSTAS";
	const doProprio = "idJogador" in comando && comando.idJogador === id;
	// O saldo de quem o líder elimina vai a 0 de qualquer jeito.
	const eliminado =
		(comando.tipo === "ELIMINAR_JOGADOR" && comando.jogador === id) ||
		antes.mesa?.lugares.some((lugar) => lugar.id === id && lugar.eliminado);
	return revelado || doProprio || eliminado ? 0 : gastoEmCompras(antes, id);
}

/**
 * O bônus de uma vitória automática antes da revelação: a prévia só conta o de
 * quem manda o comando, e sem saber se ele foi sabotado.
 */
function bonusSecreto(
	antes: Estado,
	comando: SemVersao,
	depois: Estado,
	id: string,
): number {
	if (antes.fase !== "COMPRAS" && antes.fase !== "APOSTAS") {
		return 0;
	}
	const pagos = bonusPagos(antes, depois, id);
	const resultado = acabouRodada(antes, depois);
	const compra = compraDe(antes.mesa?.rodada ?? null, id);
	const efeito =
		compra &&
		aprimoramentoDaSala(antes.configuracao, compra.aprimoramento)?.efeito;
	const contava =
		"idJogador" in comando &&
		comando.idJogador === id &&
		resultado?.tipo === "VITORIA_AUTOMATICA";
	const levou = resultado?.recebidos.find((outro) => outro.id === id)?.valor;
	return contava && efeito?.tipo === "BONUS_VITORIA"
		? pagos - Math.floor(((levou ?? 0) * efeito.percentual) / 100)
		: pagos;
}

/**
 * Alguém com uma compra secreta foi eliminado, ou deixou de vencer pelo maior
 * saldo: isso a prévia não prevê (CONF-03).
 */
function surpresaDasCompras(
	antes: Estado,
	comando: SemVersao,
	depois: Estado,
): boolean {
	return (
		acabouRodada(antes, depois)?.eliminados.some((id) =>
			gastoSecreto(antes, comando, id),
		) ?? false
	);
}

describe("propriedades de uma partida qualquer", () => {
	it("APR-12: só o bônus de vitória cria dinheiro; o que sai do jogo é das eliminações, das votações e das compras", async () => {
		await fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				let saiu = 0;
				let criado = 0;
				let esperado = 0;
				aplicados.forEach(({ comando }, i) => {
					const antes = estados[i] as Estado;
					const { mesa, jogadores, configuracao } = estados[i + 1] as Estado;
					if (comando.tipo === "COMECAR_JOGO") {
						saiu = 0;
						criado = 0;
						esperado = jogadores.length * configuracao.saldoInicial;
					}
					saiu += tiradoDoJogo(antes, comando);
					criado += bonusPagos(antes, estados[i + 1] as Estado);
					if (mesa !== null) {
						expect(dinheiroTotal(mesa) + saiu).toBe(esperado + criado);
					}
				});
			}),
		);
	});

	it("APO-09: enquanto há rodada, há dois ativos ou mais, e a vez é de um deles", async () => {
		await fc.assert(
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

	it("APR-12 e APR-13: o pote inteiro vai para os seguros e os vencedores", async () => {
		await fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				aplicados.forEach((_, i) => {
					const antes = estados[i] as Estado;
					const resultado = acabouRodada(antes, estados[i + 1] as Estado);
					const declarada =
						aplicados[i]?.comando.tipo === "DECLARAR_VENCEDORES";
					if (!resultado || !declarada || !antes.mesa?.rodada) {
						return;
					}
					const { recebidos, seguros, bonus } = resultado;
					const pago = [...recebidos, ...seguros].reduce(
						(soma, { valor }) => soma + valor,
						0,
					);
					expect(pago).toBe(poteDa(antes.mesa.rodada));
					const venceram = recebidos.map(({ id }) => id);
					for (const { id } of seguros) {
						expect(venceram).not.toContain(id);
					}
					for (const { id } of bonus) {
						expect(venceram).toContain(id);
					}
				});
			}),
		);
	});

	it("ELI-03: só se elimina alguém pelo saldo abaixo do mínimo ou pelo líder", async () => {
		await fc.assert(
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

	it("APR-07: nenhum saldo fica negativo", async () => {
		await fc.assert(
			fc.property(roteiros, (roteiro) => {
				for (const { mesa } of jogar(roteiro).estados) {
					for (const { saldo } of mesa?.lugares ?? []) {
						expect(saldo).toBeGreaterThanOrEqual(0);
					}
				}
			}),
		);
	});

	it("ARQ-02: a mesma semente com os mesmos comandos dá o mesmo estado", async () => {
		await fc.assert(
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

	it("INA-01: há um prazo aberto nas compras e nas apostas, e só nelas", async () => {
		await fc.assert(
			fc.property(roteiros, (roteiro) => {
				const { estados, aplicados } = jogar(roteiro);
				aplicados.forEach(({ contexto }, i) => {
					const estado = estados[i + 1] as Estado;
					const doJogo = prazoDoJogo(estado.mesa?.rodada);
					if (estado.fase === "COMPRAS" || estado.fase === "APOSTAS") {
						expect(doJogo).toBeGreaterThan(contexto.agora);
					} else {
						expect(doJogo).toBeNull();
					}
				});
			}),
		);
	});

	it("INA-05: o turno de quem está desconectado tem no máximo 10 s, e o de quem está conectado, o prazo original", async () => {
		await fc.assert(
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

	it("CONF-04: só os comandos de presença não sobem a versao, e eles não mexem no jogo", async () => {
		await fc.assert(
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

	it("LID-02: a liderança só fica livre 2 min depois de o líder cair, e só com ele fora", async () => {
		await fc.assert(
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

	it("SALA-16: o líder é sempre alguém da sala", async () => {
		await fc.assert(
			fc.property(roteiros, (roteiro) => {
				for (const { idLider, jogadores } of jogar(roteiro).estados.slice(1)) {
					expect(jogadores.map(({ id }) => id)).toContain(idLider);
				}
			}),
		);
	});

	it("INA-04: todo id da mesa tem apelido, também depois de uma remoção", async () => {
		await fc.assert(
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
							...(mesa?.ultimaRodada?.compras ?? []).flatMap(
								({ comprador, alvo }) =>
									alvo === null ? [comprador] : [comprador, alvo],
							),
							...(mesa?.historico ?? []).flatMap((rodada) => [
								...rodada.apostas.map(({ id }) => id),
								...rodada.eliminadosPeloLider,
								...rodada.removidos,
							]),
							...(mesa?.vencedores ?? []),
						]),
					);
				}
			}),
		);
	});

	it("CONF-03: cada prévia bate com o saldo depois do comando, sem contar as compras secretas dos outros", async () => {
		await fc.assert(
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
					if (
						depois &&
						previa &&
						!acabouVotacao &&
						!surpresaDasCompras(antes, comando, depois)
					) {
						expect(previa).not.toEqual([]);
						for (const { id, saldo } of previa) {
							expect(saldosDaMesa(depois)).toContainEqual({
								id,
								saldo:
									saldo -
									gastoSecreto(antes, comando, id) +
									bonusSecreto(antes, comando, depois, id),
							});
						}
					}
				});
			}),
		);
	});

	it("o gerador chega ao FIM, à nova partida, à rodada anulada e aos dois efeitos que pagam", async () => {
		const vistos = new Set<string>();
		const pagos = { seguros: 0, bonus: 0 };
		for (const roteiro of await fc.sample(roteiros, {
			numRuns: 100,
			seed: 1,
		})) {
			const { aplicados, estados } = jogar(roteiro);
			for (const { comando } of aplicados) {
				vistos.add(comando.tipo);
			}
			for (const { mesa } of estados) {
				pagos.seguros += mesa?.ultimaRodada?.seguros.length ?? 0;
				pagos.bonus += mesa?.ultimaRodada?.bonus.length ?? 0;
			}
		}

		expect(pagos.seguros).toBeGreaterThan(0);
		expect(pagos.bonus).toBeGreaterThan(0);
		expect([...vistos].sort()).toEqual([
			"ABRIR_VOTACAO",
			"ANULAR_RODADA",
			"ASSUMIR_LIDERANCA",
			"AUMENTAR",
			"COBRIR",
			"COMECAR_JOGO",
			"COMPRAR",
			"CONFIGURAR_SALA",
			"DECLARAR_VENCEDORES",
			"DECLARAR_VENCEDOR_PARTIDA",
			"ELIMINAR_JOGADOR",
			"ENTRAR",
			"INICIAR_RODADA_REAL",
			"LIDER_OFFLINE",
			"MAXIMO",
			"NAO_COMPRAR",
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

	it("APR-09: duas partidas que só diferem nas compras alheias dão a mesma visão até a revelação, menos o teto e o bloqueio", async () => {
		// Um personalizado de cada tipo, junto com o catálogo.
		const personalizados = Array.from({ length: 8 }, (_, i) =>
			personalizadoDe(i, `criado-${i}`),
		);
		const TODOS = [...CATALOGO, ...personalizados].map(({ id }) => id);
		const escolha = fc.record({ opcao: fc.nat(), alvo: fc.nat() });
		await fc.assert(
			fc.property(
				fc.record({
					saldos: fc.array(fc.integer({ min: 12, max: 90 }), {
						minLength: 2,
						maxLength: 6,
					}),
					quemVe: fc.nat(),
					// Uma compra para cada partida; a de quem vê é a primeira nas duas.
					escolhas: fc.array(fc.tuple(escolha, escolha), {
						minLength: 6,
						maxLength: 6,
					}),
					acoes: fc.array(fc.nat(), { maxLength: 15 }),
				}),
				({ saldos, quemVe, escolhas, acoes }) => {
					// Se ninguém tem saldo para nada, a fase já fecha aqui.
					const inicio = aceito(
						comSaldos(
							partidaDe(saldos.length, {
								aprimoramentos: TODOS,
								personalizados,
							}),
							...saldos,
						),
						{ tipo: "VERIFICAR_PRESENCA" },
					);
					const ordem = ordemDe(inicio);
					const eu = ordem[quemVe % ordem.length] ?? "";
					let par: [Estado, Estado] = [inicio, inicio];
					const conferir = () => {
						const [uma, outra] = par.map((estado) => {
							const { mesa, ...visao } = visaoDoJogador(estado, eu);
							// O teto usa os saldos reais, e o bloqueio é um aviso ao alvo.
							const semAviso = { teto: 0, aumentoBloqueado: false };
							return { ...visao, mesa: { ...mesa, ...semAviso } };
						});
						expect(uma).toEqual(outra);
					};
					ordem.forEach((id, i) => {
						const daVez = escolhas[i] ?? escolhas[0];
						const mandar = (estado: Estado, qual: 0 | 1) => {
							const comando = escolhaDe(
								estado,
								id,
								daVez?.[id === eu ? 0 : qual] ?? { opcao: 0, alvo: 0 },
							);
							return comando === null ? estado : aceito(estado, comando);
						};
						par = [mandar(par[0], 0), mandar(par[1], 1)];
						conferir();
					});
					for (const acao of acoes) {
						const comuns = comandosComuns(par);
						const comando = comuns[acao % comuns.length];
						if (comando === undefined) {
							return;
						}
						par = [aceito(par[0], comando), aceito(par[1], comando)];
						const votacoes = par.map(({ mesa }) =>
							JSON.stringify([mesa?.ultimaVotacao, mesa?.rodada?.votacao?.id]),
						);
						// EFE-11: o voto duplo muda o resultado, que é de todos.
						if (
							par.some(({ fase, mesa }) => revelou(fase, mesa)) ||
							votacoes[0] !== votacoes[1]
						) {
							return;
						}
						conferir();
					}
				},
			),
		);
	});

	it("INA-02: com uma votação aberta, o turno do alvo está pausado, e só passa a maioria", async () => {
		await fc.assert(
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
						// EFE-11: cada voto conta com o seu peso.
						const soma = (dos: typeof antes.eleitores) =>
							dos.reduce((total, { peso }) => total + peso, 0);
						const sims = soma(
							antes.eleitores.filter(
								({ id, voto }) =>
									voto || (id === comando.idJogador && comando.sim),
							),
						);
						expect(mesa?.ultimaVotacao).toEqual({
							id: antes.id,
							alvo: antes.alvo,
							resultado: sims > soma(antes.eleitores) / 2 ? "PASSOU" : "FALHOU",
						});
					}
				});
			}),
		);
	});

	it("EFE-08: a resolução é guardada quando a fase fecha, e cada compra só atinge quem está na partida e sem proteção", async () => {
		await fc.assert(
			fc.property(roteiros, (roteiro) => {
				for (const { fase, mesa } of jogar(roteiro).estados) {
					const { rodada } = mesa ?? {};
					if (!rodada?.compras) {
						continue;
					}
					const { resolvidas, escolhas } = rodada.compras;
					expect(resolvidas === null).toBe(fase === "COMPRAS");
					const protegidos = escolhas.flatMap(({ id, compra }) =>
						["escudo", "espelho"].includes(compra?.aprimoramento ?? "")
							? [id]
							: [],
					);
					for (const { comprador, situacao, atingidos } of resolvidas ?? []) {
						const deOutros = atingidos.filter((id) => id !== comprador);
						expect(deOutros.some((id) => protegidos.includes(id))).toBe(false);
						if (situacao !== "VALE" && situacao !== "REFLETIDA") {
							expect(atingidos).toEqual([]);
						}
					}
				}
			}),
		);
	});

	it("ARQ-12: todo estado e toda visão passam nos esquemas", async () => {
		await fc.assert(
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
