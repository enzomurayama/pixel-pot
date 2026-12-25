import { describe, expect, it } from "vitest";
import { proximoPrazo } from "./alarme.ts";
import { aplicar } from "./aplicar.ts";
import type { Contexto } from "./comandos.ts";
import type { Estado, IdJogador } from "./estado.ts";
import { acoesDeAposta, previaAbrirVotacao } from "./previas.ts";
import {
	aceito,
	agindo,
	apostasDe,
	mandar,
	mesaDe,
	ordemDe,
	partidaDe,
	rodadaCom,
	rodadaDe,
	saldoDe,
	saldosDe,
	todosConectados,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const esgotado = { tipo: "TEMPO_ESGOTADO" } as const;

/** O contexto de um comando neste horário; `fora` são os desconectados. */
const em = (estado: Estado, agora: number, ...fora: IdJogador[]): Contexto => {
	const todos = todosConectados(estado);
	return {
		...todos,
		agora,
		conectados: todos.conectados.filter((id) => !fora.includes(id)),
	};
};

/**
 * Uma rodada de quatro em que todos, menos o da menor pilha, têm saldo para
 * abrir uma votação: o teto é 90, e o custo é 50. A menor pilha tem a vez, e o
 * turno, que começou em 1.000, vai até 61.000.
 */
function mesaDeQuatro() {
	const estado = rodadaCom(100, 500, 500, 500);
	const [a, b, c, d] = ordemDe(estado) as [string, string, string, string];
	return { estado, a, b, c, d };
}

const abrir = (estado: Estado, idJogador: IdJogador, com?: Contexto) =>
	aceito(estado, { tipo: "ABRIR_VOTACAO", idJogador }, com);

const votacaoDe = (estado: Estado) => {
	const { votacao } = rodadaDe(estado);
	if (votacao === null) {
		throw new Error("não há votação aberta");
	}
	return votacao;
};

const voto = (estado: Estado, idJogador: IdJogador, sim: boolean) =>
	({ tipo: "VOTAR", idJogador, votacao: votacaoDe(estado).id, sim }) as const;

const votando = (estado: Estado, votos: [IdJogador, boolean][], com = 2_000) =>
	votos.reduce(
		(atual, [id, sim]) => aceito(atual, voto(atual, id, sim), em(atual, com)),
		estado,
	);

const erro = (codigo: string) => ({ ok: false, erro: codigo });

describe("SALA-10 e SALA-15 custo da votação", () => {
	it("é cobrado de quem abre, em múltiplos do valor mínimo, e sai do jogo", () => {
		const estado = rodadaCom(100, 500, 500);
		const [a, b] = ordemDe(estado) as [string, string];
		const cara = {
			...estado,
			configuracao: { ...estado.configuracao, custoVotacao: 7 },
		};

		const depois = abrir(cara, b);

		expect(saldosDe(depois)).toEqual([90, 420, 490]);
		expect(visaoDoJogador(depois, a).mesa?.pote).toBe(30);
	});
});

describe("INA-02 abrir a votação", () => {
	it("pausa o turno do alvo por 20 s, e o próximo prazo passa a ser o da votação", () => {
		const { estado, a, b } = mesaDeQuatro();

		const aberta = abrir(estado, b, em(estado, 11_000));

		expect(rodadaDe(aberta)).toMatchObject({ vez: a, prazo: null });
		expect(votacaoDe(aberta)).toMatchObject({
			alvo: a,
			prazo: 31_000,
			restante: 50_000,
		});
		expect(proximoPrazo(aberta)).toEqual({
			horario: 31_000,
			tipo: "TEMPO_ESGOTADO",
		});
	});

	it("o alvo não age até ela acabar, e a prévia não lhe dá nenhuma ação", () => {
		const { estado, a, b } = mesaDeQuatro();
		const aberta = abrir(estado, b);

		for (const tipo of ["PASSAR", "MAXIMO", "SAIR"] as const) {
			expect(mandar(aberta, { tipo, idJogador: a })).toEqual(
				erro("VOTACAO_ABERTA"),
			);
		}
		expect(acoesDeAposta(visaoDoJogador(aberta, a))).toBeNull();
	});

	it("com os saldos iguais, como na primeira rodada, ninguém consegue abrir", () => {
		const estado = partidaDe(3);
		for (const id of ordemDe(estado).slice(1)) {
			expect(mandar(estado, { tipo: "ABRIR_VOTACAO", idJogador: id })).toEqual(
				erro("SALDO_NAO_COBRE_VOTACAO"),
			);
			expect(previaAbrirVotacao(visaoDoJogador(estado, id))).toMatchObject({
				impedimento: "SALDO_NAO_COBRE_VOTACAO",
			});
		}
	});

	it("só abre quem, depois do custo, ainda cobre o que falta até o teto", () => {
		// Depois do ante: teto 90, e o custo é 50.
		const estado = rodadaCom(100, 150, 149);
		const [, b, c] = ordemDe(estado) as [string, string, string];

		expect(mandar(estado, { tipo: "ABRIR_VOTACAO", idJogador: b }).ok).toBe(
			true,
		);
		expect(mandar(estado, { tipo: "ABRIR_VOTACAO", idJogador: c })).toEqual(
			erro("SALDO_NAO_COBRE_VOTACAO"),
		);
	});

	it("o que já apostou conta, e quem saiu da rodada abre com a mesma exigência", () => {
		// B aposta 40 dos 90 do teto e sai com 100: depois do custo, sobram os 50
		// que faltam.
		const estado = rodadaCom(100, 150, 500);
		const [, b] = ordemDe(estado) as [string, string];
		const reaberta = agindo(estado, "PASSAR", 40, 60, 90, "SAIR");
		expect(rodadaDe(reaberta).participantes[1]).toMatchObject({
			id: b,
			aposta: 40,
			saiu: true,
		});
		expect(mandar(reaberta, { tipo: "ABRIR_VOTACAO", idJogador: b }).ok).toBe(
			true,
		);
	});

	it("o que já apostou conta: com 1 a menos, quem saiu da rodada não abre", () => {
		const estado = rodadaCom(100, 149, 500);
		const [, b] = ordemDe(estado) as [string, string];
		const reaberta = agindo(estado, "PASSAR", 40, 60, 90, "SAIR");

		expect(mandar(reaberta, { tipo: "ABRIR_VOTACAO", idJogador: b })).toEqual(
			erro("SALDO_NAO_COBRE_VOTACAO"),
		);
	});

	it("uma votação por turno do alvo; no turno seguinte pode outra", () => {
		const { estado, b, c, d } = mesaDeQuatro();
		const aberta = abrir(estado, b);
		expect(mandar(aberta, { tipo: "ABRIR_VOTACAO", idJogador: c })).toEqual(
			erro("VOTACAO_ABERTA"),
		);

		const falhou = aceito(aberta, esgotado, em(aberta, 21_000));
		expect(mandar(falhou, { tipo: "ABRIR_VOTACAO", idJogador: c })).toEqual(
			erro("VOTACAO_JA_FEITA"),
		);

		const proximo = agindo(falhou, "PASSAR");
		expect(mandar(proximo, { tipo: "ABRIR_VOTACAO", idJogador: d }).ok).toBe(
			true,
		);
	});

	it("o jogador da vez, um eliminado e quem não está na mesa não abrem", () => {
		const { estado, a, d } = mesaDeQuatro();
		const eliminado = aceito(estado, {
			tipo: "ELIMINAR_JOGADOR",
			idJogador: "j1",
			jogador: d,
		});

		expect(mandar(estado, { tipo: "ABRIR_VOTACAO", idJogador: a })).toEqual(
			erro("ALVO_NAO_ABRE_VOTACAO"),
		);
		for (const id of [d, "visitante"]) {
			expect(
				mandar(eliminado, { tipo: "ABRIR_VOTACAO", idJogador: id }),
			).toEqual(erro("JOGADOR_FORA_DA_PARTIDA"));
			expect(previaAbrirVotacao(visaoDoJogador(eliminado, id))).toBeNull();
		}
		expect(previaAbrirVotacao(visaoDoJogador(estado, a))).toBeNull();
	});

	it("só nas apostas, e antes de o turno acabar (INA-01)", () => {
		const { estado, b } = mesaDeQuatro();
		const comando = { tipo: "ABRIR_VOTACAO", idJogador: b } as const;
		const fechada = agindo(estado, "PASSAR", "PASSAR", "PASSAR", "PASSAR");

		expect(mandar(estado, comando, em(estado, 60_999)).ok).toBe(true);
		expect(mandar(estado, comando, em(estado, 61_000))).toEqual(
			erro("PRAZO_ESGOTADO"),
		);
		expect(mandar(fechada, comando)).toEqual(erro("FORA_DA_FASE"));
		expect(previaAbrirVotacao(visaoDoJogador(fechada, b))).toBeNull();
	});
});

describe("INA-02 os eleitores e o resultado", () => {
	it("votam os conectados na abertura, com o alvo; quem abriu conta como sim", () => {
		const { estado, a, b, c, d } = mesaDeQuatro();

		const aberta = abrir(estado, b, em(estado, 2_000, d));

		expect(votacaoDe(aberta).eleitores).toEqual(
			expect.arrayContaining([
				{ id: a, voto: null, peso: 1 },
				{ id: b, voto: true, peso: 1 },
				{ id: c, voto: null, peso: 1 },
			]),
		);
		// Quem se conecta depois não vota, e quem abriu não vota de novo.
		expect(mandar(aberta, voto(aberta, d, true))).toEqual(
			erro("NAO_E_ELEITOR"),
		);
		expect(mandar(aberta, voto(aberta, b, true))).toEqual(erro("VOTO_JA_DADO"));
	});

	it("quem já saiu da rodada vota, e um eliminado não", () => {
		const { estado, a, c, d } = mesaDeQuatro();
		const semA = agindo(estado, "SAIR");
		const semD = aceito(semA, {
			tipo: "ELIMINAR_JOGADOR",
			idJogador: "j1",
			jogador: d,
		});

		const aberta = abrir(semD, c);

		expect(votacaoDe(aberta).eleitores.map(({ id }) => id)).toContain(a);
		expect(votacaoDe(aberta).eleitores.map(({ id }) => id)).not.toContain(d);
	});

	it("passa com mais da metade dos eleitores: o alvo sai com as apostas de volta, e o ante fica", () => {
		const estado = rodadaCom(100, 500, 500, 500);
		const [a, b, c, d] = ordemDe(estado) as [string, string, string, string];
		// A aposta 20, B aumenta, e a vez volta a A.
		const deNovo = agindo(estado, 20, 60, "COBRIR", "COBRIR");
		expect(rodadaDe(deNovo).vez).toBe(a);

		const passou = votando(abrir(deNovo, b), [
			[c, true],
			[a, false],
			[d, true],
		]);

		expect(rodadaDe(passou).participantes[0]).toMatchObject({
			ante: 10,
			aposta: 0,
			saiu: true,
		});
		expect(saldoDe(passou, a)).toBe(90);
		expect(apostasDe(passou)).toEqual([0, 60, 60, 60]);
		expect(passou.fase).toBe("AGUARDANDO_RODADA_REAL");
		expect(mesaDe(passou).ultimaVotacao).toMatchObject({
			alvo: a,
			resultado: "PASSOU",
		});
	});

	it("se passar, a vez vai ao próximo com um turno inteiro", () => {
		const { estado, a, b, c, d } = mesaDeQuatro();

		const passou = votando(
			abrir(estado, b),
			[
				[a, false],
				[c, true],
				[d, true],
			],
			5_000,
		);

		expect(rodadaDe(passou)).toMatchObject({
			vez: b,
			prazo: 65_000,
			votacao: null,
			votacaoFeita: false,
		});
	});

	it("metade não basta: falha, e o turno continua com o tempo que restava", () => {
		const { estado, a, b, c, d } = mesaDeQuatro();
		const aberta = abrir(estado, b, em(estado, 11_000));

		const falhou = votando(
			aberta,
			[
				[c, true],
				[a, false],
				[d, false],
			],
			18_000,
		);

		expect(rodadaDe(falhou)).toMatchObject({
			vez: a,
			prazo: 68_000,
			votacao: null,
		});
		expect(mesaDe(falhou).ultimaVotacao).toMatchObject({
			resultado: "FALHOU",
		});
		expect(mandar(falhou, { tipo: "PASSAR", idJogador: a }).ok).toBe(true);
	});

	it("com dois jogadores, um contra um não passa", () => {
		const estado = rodadaCom(100, 500);
		const [a, b] = ordemDe(estado) as [string, string];

		const depois = votando(abrir(estado, b), [[a, false]]);

		expect(mesaDe(depois).ultimaVotacao?.resultado).toBe("FALHOU");
		expect(rodadaDe(depois).vez).toBe(a);
	});

	it("não acaba antes de todos votarem, mesmo já com a maioria", () => {
		const { estado, a, b, c, d } = mesaDeQuatro();

		const maioria = votando(abrir(estado, b), [
			[c, true],
			[d, true],
		]);

		expect(votacaoDe(maioria).alvo).toBe(a);
	});

	it("aos 20 s, quem não votou conta como não", () => {
		const { estado, b, c, d } = mesaDeQuatro();
		const aberta = abrir(estado, b);
		const dois = votando(aberta, [[c, true]]);
		const tres = votando(dois, [[d, true]]);

		expect(mandar(aberta, esgotado, em(aberta, 20_999))).toEqual(
			erro("PRAZO_ABERTO"),
		);
		expect(
			mesaDe(aceito(dois, esgotado, em(dois, 21_000))).ultimaVotacao,
		).toMatchObject({ resultado: "FALHOU" });
		expect(
			mesaDe(aceito(tres, esgotado, em(tres, 21_000))).ultimaVotacao,
		).toMatchObject({ resultado: "PASSOU" });
	});

	it("se só quem abriu está conectado, ele é o único eleitor, e ela passa na hora", () => {
		const { estado, a, b, c, d } = mesaDeQuatro();

		const depois = abrir(estado, b, em(estado, 2_000, a, c, d));

		expect(mesaDe(depois).ultimaVotacao?.resultado).toBe("PASSOU");
		expect(rodadaDe(depois).vez).toBe(b);
	});

	it("se o alvo sai e só resta um ativo, ele vence na hora (APO-09)", () => {
		const estado = rodadaCom(100, 500, 500);
		const [a, b, c] = ordemDe(estado) as [string, string, string];
		// B aumenta, C sai, e a vez volta a A.
		const deNovo = agindo(estado, "PASSAR", 40, "SAIR");

		const passou = votando(abrir(deNovo, c), [
			[b, true],
			[a, false],
		]);

		expect(mesaDe(passou).ultimaRodada).toMatchObject({
			tipo: "VITORIA_AUTOMATICA",
			recebidos: [{ id: b, valor: 70 }],
		});
		expect(rodadaDe(passou)).toMatchObject({ numero: 2, votacao: null });
		expect(mesaDe(passou).ultimaVotacao?.resultado).toBe("PASSOU");
	});
});

describe("CONF-04 o voto vale enquanto a votação dele estiver aberta", () => {
	it("vários votos feitos sobre a mesma versão valem todos", () => {
		const { estado, a, b, c, d } = mesaDeQuatro();
		const aberta = abrir(estado, b);
		const votos = [
			{ ...voto(aberta, a, false), versao: aberta.versao },
			{ ...voto(aberta, c, true), versao: aberta.versao },
			{ ...voto(aberta, d, true), versao: aberta.versao },
		];

		const passou = votos.reduce((atual, comando) => {
			const resultado = aplicar(atual, comando, em(atual, 2_000));
			if (!resultado.ok) {
				throw new Error(resultado.erro);
			}
			return resultado.estado;
		}, aberta);

		expect(passou.versao).toBe(aberta.versao + 3);
		expect(mesaDe(passou).ultimaVotacao?.resultado).toBe("PASSOU");
	});

	it("o voto de uma votação anterior é recusado", () => {
		const { estado, b, c, d } = mesaDeQuatro();
		const primeira = abrir(estado, b);
		const antigo = { ...voto(primeira, c, true), versao: primeira.versao };
		const falhou = aceito(primeira, esgotado, em(primeira, 21_000));
		const segunda = abrir(agindo(falhou, "PASSAR"), d);

		for (const depois of [falhou, segunda]) {
			expect(aplicar(depois, antigo, em(depois, 21_001))).toEqual(
				erro("VOTACAO_ENCERRADA"),
			);
		}
	});

	it("o voto que chega depois dos 20 s é recusado, mesmo sem o alarme ter disparado", () => {
		const { estado, b, c } = mesaDeQuatro();
		const aberta = abrir(estado, b);

		expect(mandar(aberta, voto(aberta, c, true), em(aberta, 21_000))).toEqual(
			erro("VOTACAO_ENCERRADA"),
		);
	});

	it("fora de uma rodada, também", () => {
		const { estado, b, c } = mesaDeQuatro();
		const aberta = abrir(estado, b);
		const comando = voto(aberta, c, true);
		const fim = aceito(aberta, {
			tipo: "DECLARAR_VENCEDOR_PARTIDA",
			idJogador: "j1",
			jogador: b,
		});

		expect(mandar(fim, comando)).toEqual(erro("VOTACAO_ENCERRADA"));
	});
});

describe("INA-02 quem deixa a votação no meio", () => {
	const saidas = [
		["sai da sala", (id: string) => ({ tipo: "SAIR_DA_SALA", idJogador: id })],
		[
			"é eliminado",
			(jogador: string) => ({
				tipo: "ELIMINAR_JOGADOR",
				idJogador: "j1",
				jogador,
			}),
		],
	] as const;

	it.each(saidas)(
		"um eleitor %s: deixa de contar, com o voto que deu",
		(_caso, sair) => {
			const { estado, a, b, c, d } = mesaDeQuatro();
			// Três sins em quatro; sem o de C, são dois em três.
			const todosMenosA = votando(abrir(estado, b), [
				[c, false],
				[d, true],
			]);

			const semC = aceito(todosMenosA, sair(c) as never);

			expect(votacaoDe(semC).eleitores.map(({ id }) => id)).not.toContain(c);
			const passou = votando(semC, [[a, false]]);
			expect(mesaDe(passou).ultimaVotacao?.resultado).toBe("PASSOU");
		},
	);

	it.each(saidas)("se só faltava quem %s, a votação acaba", (_caso, sair) => {
		const { estado, a, b, c, d } = mesaDeQuatro();
		const faltaD = votando(abrir(estado, b), [
			[a, false],
			[c, false],
		]);

		const depois = aceito(faltaD, sair(d) as never);

		expect(mesaDe(depois).ultimaVotacao?.resultado).toBe("FALHOU");
		expect(rodadaDe(depois)).toMatchObject({ vez: a, votacao: null });
	});

	it.each(saidas)(
		"depois dos 20 s, quem %s não muda mais o resultado",
		(_caso, sair) => {
			const { estado, a, b, c, d } = mesaDeQuatro();
			// Dois sins em quatro: falhou aos 20 s, com o alarme atrasado.
			const faltaD = votando(abrir(estado, b), [
				[a, false],
				[c, true],
			]);

			const depois = aceito(faltaD, sair(d) as never, em(faltaD, 21_005));

			expect(mesaDe(depois).ultimaVotacao?.resultado).toBe("FALHOU");
		},
	);

	it.each(saidas)(
		"o alvo %s: ela é cancelada, e o custo não volta",
		(_caso, sair) => {
			const { estado, a, b } = mesaDeQuatro();
			const aberta = abrir(estado, b);

			const depois = aceito(aberta, sair(a) as never);

			expect(mesaDe(depois).ultimaVotacao).toMatchObject({
				alvo: a,
				resultado: "CANCELADA",
			});
			expect(rodadaDe(depois)).toMatchObject({
				vez: b,
				votacao: null,
				votacaoFeita: false,
			});
			expect(saldoDe(depois, b)).toBe(440);
		},
	);

	it("o alvo é removido da sala: também é cancelada", () => {
		const { estado, a, b } = mesaDeQuatro();
		const comOutroLider = { ...estado, idLider: b };

		const depois = aceito(abrir(comOutroLider, b), {
			tipo: "REMOVER_JOGADOR",
			idJogador: b,
			jogador: a,
		});

		expect(mesaDe(depois).ultimaVotacao?.resultado).toBe("CANCELADA");
	});

	it("a partida acaba: ela é cancelada", () => {
		const { estado, b } = mesaDeQuatro();

		const fim = aceito(abrir(estado, b), {
			tipo: "DECLARAR_VENCEDOR_PARTIDA",
			idJogador: "j1",
			jogador: b,
		});

		expect(fim.fase).toBe("FIM");
		expect(mesaDe(fim).ultimaVotacao?.resultado).toBe("CANCELADA");
	});

	it("a rodada acaba porque só resta o alvo (APO-09): ela é cancelada, e ele vence", () => {
		const estado = rodadaCom(100, 500, 500);
		const [a, b, c] = ordemDe(estado) as [string, string, string];
		const deNovo = agindo(estado, "PASSAR", 40, "SAIR");
		const aberta = abrir(deNovo, c);

		const depois = aceito(aberta, { tipo: "SAIR_DA_SALA", idJogador: b });

		expect(mesaDe(depois)).toMatchObject({
			ultimaVotacao: { alvo: a, resultado: "CANCELADA" },
			ultimaRodada: { tipo: "VITORIA_AUTOMATICA", recebidos: [{ id: a }] },
		});
	});
});

describe("ARQ-07 o que cada um vê da votação", () => {
	it("o alvo, o prazo e o próprio voto, sem os votos dos outros nem quem abriu", () => {
		const { estado, a, b, c, d } = mesaDeQuatro();
		const aberta = votando(abrir(estado, b, em(estado, 2_000, d)), [[c, true]]);
		const { id } = votacaoDe(aberta);
		const vista = (quem: string) => visaoDoJogador(aberta, quem).mesa?.votacao;
		const comum = { id, alvo: a, prazo: 22_000 };

		expect(vista(a)).toEqual({ ...comum, eleitor: true, votou: false });
		expect(vista(b)).toEqual({ ...comum, eleitor: true, votou: true });
		expect(vista(c)).toEqual({ ...comum, eleitor: true, votou: true });
		expect(vista(d)).toEqual({ ...comum, eleitor: false, votou: false });
	});

	it("CONF-03: a prévia dá o saldo depois de abrir, ou o motivo de não poder", () => {
		const { estado, a, b, c } = mesaDeQuatro();
		const previa = (de: Estado) => previaAbrirVotacao(visaoDoJogador(de, c));
		const aberta = abrir(estado, b);

		expect(previa(estado)).toEqual({
			alvo: a,
			custo: 50,
			saldo: 440,
			impedimento: null,
		});
		expect(previa(aberta)?.impedimento).toBe("VOTACAO_ABERTA");
		expect(
			previa(aceito(aberta, esgotado, em(aberta, 21_000)))?.impedimento,
		).toBe("VOTACAO_JA_FEITA");
	});
});
