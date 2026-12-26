import { describe, expect, it } from "vitest";
import { CATALOGO } from "./aprimoramentos.ts";
import {
	CONFIGURACAO_PADRAO,
	type Configuracao,
	saldoInicialCurto,
	saldoInicialPadrao,
} from "./configuracao.ts";
import { MAXIMO_JOGADORES } from "./estado.ts";
import { poteDa } from "./mesa.ts";
import { previaComecarJogo } from "./previas.ts";
import {
	aceito,
	configuracao,
	mandar,
	mesaDe,
	ordemDe,
	partidaDe,
	rodadaDe,
	salaCom,
	salaDe,
	saldoDe,
	todosConectados,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const comecar = { tipo: "COMECAR_JOGO", idJogador: "j1" } as const;

function configurar(mudancas: Partial<Configuracao>, idJogador = "j1") {
	return mandar(salaCom("Enzo", "Ana"), {
		tipo: "CONFIGURAR_SALA",
		idJogador,
		configuracao: { ...configuracao, ...mudancas },
	});
}

describe("SALA-04, SALA-05 e SALA-06 o líder configura a sala", () => {
	it("SALA-04, SALA-05 e SALA-06: define o saldo inicial, o valor mínimo e o tempo de turno", () => {
		const nova = {
			valorMinimo: 20,
			saldoInicial: 2_000,
			tempoTurno: 90,
			custoVotacao: 3,
			aprimoramentos: [],
			personalizados: [],
		};

		const resultado = configurar(nova);

		expect(resultado.ok && resultado.estado.configuracao).toEqual(nova);
	});

	it("a sala nova já tem a configuração padrão", () => {
		expect(salaCom("Enzo").configuracao).toEqual(CONFIGURACAO_PADRAO);
	});

	it("só o líder configura", () => {
		expect(configurar({}, "j2")).toEqual({ ok: false, erro: "SO_O_LIDER" });
		expect(configurar({}, "j9")).toEqual({ ok: false, erro: "SO_O_LIDER" });
	});

	it("não configura durante a partida", () => {
		const resultado = mandar(partidaDe(2), {
			tipo: "CONFIGURAR_SALA",
			idJogador: "j1",
			configuracao,
		});

		expect(resultado).toEqual({ ok: false, erro: "FORA_DA_FASE" });
	});

	it("SALA-05: o aviso aparece abaixo de 10 vezes o mínimo", () => {
		expect(saldoInicialCurto({ ...configuracao, saldoInicial: 99 })).toBe(true);
		expect(saldoInicialCurto({ ...configuracao, saldoInicial: 100 })).toBe(
			false,
		);
	});
});

describe("SALA-15 faixas e padrões da configuração", () => {
	it("PERS-01: o padrão é mínimo 10, saldo de 50 vezes o mínimo, turno de 60 s, votação de 5 vezes o mínimo e o catálogo inteiro", () => {
		expect(CONFIGURACAO_PADRAO).toEqual({
			valorMinimo: 10,
			saldoInicial: 500,
			tempoTurno: 60,
			custoVotacao: 5,
			aprimoramentos: CATALOGO.map(({ id }) => id),
			personalizados: [],
		});
		expect(saldoInicialPadrao(30)).toBe(1_500);
	});

	it.each<[string, Partial<Configuracao>]>([
		["valor mínimo 1", { valorMinimo: 1 }],
		["valor mínimo 1.000", { valorMinimo: 1_000, saldoInicial: 50_000 }],
		["saldo logo acima do mínimo", { saldoInicial: 11 }],
		["saldo de 1.000.000", { saldoInicial: 1_000_000 }],
		["turno de 15 s", { tempoTurno: 15 }],
		["turno de 180 s", { tempoTurno: 180 }],
		["votação de 1 vez o mínimo", { custoVotacao: 1 }],
		["votação de 20 vezes o mínimo", { custoVotacao: 20 }],
	])("aceita %s", (_caso, mudancas) => {
		expect(configurar(mudancas).ok).toBe(true);
	});

	it.each<[string, Partial<Configuracao>]>([
		["valor mínimo 0", { valorMinimo: 0 }],
		["valor mínimo 1.001", { valorMinimo: 1_001, saldoInicial: 50_000 }],
		["valor mínimo quebrado", { valorMinimo: 2.5 }],
		["saldo igual ao mínimo", { saldoInicial: 10 }],
		["saldo menor que o mínimo", { saldoInicial: 5 }],
		["saldo acima de 1.000.000", { saldoInicial: 1_000_001 }],
		["saldo quebrado", { saldoInicial: 100.5 }],
		["saldo que não é número", { saldoInicial: Number.NaN }],
		["turno de 14 s", { tempoTurno: 14 }],
		["turno de 181 s", { tempoTurno: 181 }],
		["votação de graça", { custoVotacao: 0 }],
		["votação de 21 vezes o mínimo", { custoVotacao: 21 }],
		["votação de 1,5 vez o mínimo", { custoVotacao: 1.5 }],
	])("recusa %s", (_caso, mudancas) => {
		expect(configurar(mudancas)).toEqual({
			ok: false,
			erro: "CONFIGURACAO_INVALIDA",
		});
	});
});

describe("SALA-11 começar com pelo menos 2 jogadores conectados", () => {
	it("começa com 2 conectados, e quem está desconectado também joga", () => {
		const sala = salaDe(3);

		const estado = aceito(sala, comecar, {
			...todosConectados(sala),
			conectados: ["j1", "j3"],
		});

		expect(ordemDe(estado).sort()).toEqual(["j1", "j2", "j3"]);
	});

	it("recusa com um só conectado", () => {
		const resultado = mandar(salaDe(3), comecar, {
			agora: 1,
			conectados: ["j1"],
		});

		expect(resultado).toEqual({ ok: false, erro: "POUCOS_CONECTADOS" });
	});

	it("os visitantes conectados não contam", () => {
		const resultado = mandar(salaDe(3), comecar, {
			agora: 1,
			conectados: ["j1", "visitante-1", "visitante-2"],
		});

		expect(resultado).toEqual({ ok: false, erro: "POUCOS_CONECTADOS" });
	});

	it("só o líder começa, e só no lobby", () => {
		expect(mandar(salaDe(2), { ...comecar, idJogador: "j2" })).toEqual({
			ok: false,
			erro: "SO_O_LIDER",
		});
		expect(mandar(partidaDe(2), comecar)).toEqual({
			ok: false,
			erro: "FORA_DA_FASE",
		});
	});
});

describe("SALA-07 a sala é travada durante a partida", () => {
	it("ninguém entra depois que o jogo começa", () => {
		const resultado = mandar(partidaDe(2), {
			tipo: "ENTRAR",
			idJogador: "j3",
			apelido: "Zé",
		});

		expect(resultado).toEqual({ ok: false, erro: "SALA_TRAVADA" });
	});

	it("SALA-07 e ARQ-07: quem não tem assento não vê a mesa nem quem joga", () => {
		const visao = visaoDoJogador(partidaDe(3), "visitante");

		expect(visao).toMatchObject({
			fase: "APOSTAS",
			eu: null,
			mesa: null,
			jogadores: [],
			idLider: null,
		});
	});
});

describe("SALA-02 o apelido não muda durante a partida", () => {
	it("recusa trocar o apelido fora do lobby", () => {
		const resultado = mandar(partidaDe(2), {
			tipo: "TROCAR_APELIDO",
			idJogador: "j2",
			apelido: "Outro",
		});

		expect(resultado).toEqual({ ok: false, erro: "FORA_DA_FASE" });
	});
});

describe("ORD-01 a ordem é sorteada no começo do jogo", () => {
	it("todos entram na ordem, uma vez cada", () => {
		expect(ordemDe(partidaDe(10)).sort()).toEqual(
			salaDe(10)
				.jogadores.map(({ id }) => id)
				.sort(),
		);
	});

	it("a mesma semente dá a mesma ordem", () => {
		expect(ordemDe(partidaDe(6, {}, 42))).toEqual(
			ordemDe(partidaDe(6, {}, 42)),
		);
	});

	it("o sorteio alcança todas as 6 ordens de 3 jogadores, sem favorecer uma", () => {
		const vezes = new Map<string, number>();
		for (let semente = 0; semente < 3_000; semente++) {
			const ordem = ordemDe(partidaDe(3, {}, semente)).join();
			vezes.set(ordem, (vezes.get(ordem) ?? 0) + 1);
		}

		expect(vezes.size).toBe(6);
		// O esperado é 500 de cada.
		expect(Math.min(...vezes.values())).toBeGreaterThan(400);
		expect(Math.max(...vezes.values())).toBeLessThan(600);
	});

	it("os lugares seguem a ordem sorteada", () => {
		const estado = partidaDe(5);

		expect(mesaDe(estado).lugares.map(({ id }) => id)).toEqual(ordemDe(estado));
	});
});

describe("APO-11 ante", () => {
	it("cobra o valor mínimo de todos e o põe no pote", () => {
		const estado = partidaDe(4, { valorMinimo: 25, saldoInicial: 1_000 });

		expect(mesaDe(estado).lugares.map(({ saldo }) => saldo)).toEqual([
			975, 975, 975, 975,
		]);
		expect(poteDa(rodadaDe(estado))).toBe(100);
	});

	it("APR-07: o ante nunca deixa o saldo negativo, nem com o menor saldo inicial", () => {
		const estado = partidaDe(2, { valorMinimo: 10, saldoInicial: 11 });

		expect(saldoDe(estado, "j1")).toBe(1);
	});
});

describe("PERS-08 sem aprimoramentos ativos", () => {
	it("nenhum aprimoramento ativo: a rodada vai direto às apostas", () => {
		expect(partidaDe(2).fase).toBe("APOSTAS");
	});
});

describe("ARQ-04 número da partida", () => {
	it("é 0 no lobby e sobe quando o jogo começa", () => {
		expect(salaDe(2).partida).toBe(0);
		expect(partidaDe(2).partida).toBe(1);
	});
});

describe("ARQ-07 a visão da mesa", () => {
	it("traz a configuração, a fase, a ordem, os saldos, o pote e o número da rodada", () => {
		const estado = partidaDe(3);

		const visao = visaoDoJogador(estado, "j2");

		expect(visao).toMatchObject({
			fase: "APOSTAS",
			eu: "j2",
			configuracao,
			mesa: {
				rodada: 1,
				ordem: ordemDe(estado),
				lugares: ordemDe(estado).map((id) => ({ id, saldo: 490 })),
				pote: 30,
			},
		});
	});

	it("no lobby não há mesa", () => {
		expect(visaoDoJogador(salaDe(2), "j1").mesa).toBeNull();
	});
});

describe("CONF-03 pré-visualização de começar o jogo", () => {
	it("dá o saldo de cada um depois do ante, igual ao que o jogo cobra", () => {
		const sala = salaDe(MAXIMO_JOGADORES);

		const previa = previaComecarJogo(
			visaoDoJogador(sala, "j2"),
			sala.configuracao,
		);

		expect(previa).toHaveLength(MAXIMO_JOGADORES);
		const depois = aceito(sala, comecar);
		for (const { id, saldo } of previa) {
			expect(saldo).toBe(saldoDe(depois, id));
		}
	});
});
