import { describe, expect, it } from "vitest";
import { limitesDoAumento } from "./apostas.ts";
import { poteDa } from "./mesa.ts";
import { acoesDeAposta, previaAumentar } from "./previas.ts";
import {
	agindo,
	apostasDe,
	configuracao,
	mandar,
	mesaDe,
	ordemDe,
	partidaDe,
	rodadaCom,
	salaDe,
	saldosDe,
	tentar,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const vezDe = (estado: Parameters<typeof mesaDe>[0]) =>
	mesaDe(estado).rodada.vez;
const indisponivel = { ok: false, erro: "ACAO_INDISPONIVEL" };
const invalido = { ok: false, erro: "AUMENTO_INVALIDO" };

describe("APO-01 uma única fase de apostas por rodada", () => {
	it("depois que a fase fecha, ninguém mais aposta na rodada", () => {
		const estado = agindo(partidaDe(2), "PASSAR", "PASSAR");

		expect(estado.fase).toBe("AGUARDANDO_RODADA_REAL");
		expect(vezDe(estado)).toBeNull();
		for (const idJogador of ordemDe(estado)) {
			expect(mandar(estado, { tipo: "MAXIMO", idJogador })).toEqual({
				ok: false,
				erro: "FORA_DA_FASE",
			});
		}
	});

	it("não se aposta no lobby", () => {
		expect(mandar(salaDe(2), { tipo: "PASSAR", idJogador: "j1" })).toEqual({
			ok: false,
			erro: "FORA_DA_FASE",
		});
	});
});

describe("APO-02 as apostas são em turnos, na ordem da mesa", () => {
	it("a vez segue a ordem sorteada", () => {
		const inicio = partidaDe(4);
		const [a, b, c, d] = ordemDe(inicio);

		expect(vezDe(inicio)).toBe(a);
		expect(vezDe(agindo(inicio, "PASSAR"))).toBe(b);
		expect(vezDe(agindo(inicio, "PASSAR", "PASSAR"))).toBe(c);
		expect(vezDe(agindo(inicio, "PASSAR", "PASSAR", "PASSAR"))).toBe(d);
	});

	it("quem não tem a vez não age", () => {
		const estado = partidaDe(3);
		const [, b] = ordemDe(estado);

		for (const idJogador of [b ?? "", "visitante"]) {
			expect(mandar(estado, { tipo: "PASSAR", idJogador })).toEqual({
				ok: false,
				erro: "NAO_E_SUA_VEZ",
			});
		}
	});
});

describe("ORD-03 quem age primeiro é o primeiro da ordem", () => {
	it("a vez começa no primeiro da ordem sorteada", () => {
		for (let semente = 0; semente < 20; semente++) {
			const estado = partidaDe(5, {}, semente);
			expect(vezDe(estado)).toBe(ordemDe(estado)[0]);
		}
	});
});

describe("APO-03 opções na vez", () => {
	it("se ninguém aumentou: passar, aumentar, sair ou máximo, mas não cobrir", () => {
		const estado = partidaDe(3);

		expect(tentar(estado, "PASSAR").ok).toBe(true);
		expect(tentar(estado, 50).ok).toBe(true);
		expect(tentar(estado, "SAIR").ok).toBe(true);
		expect(tentar(estado, "MAXIMO").ok).toBe(true);
		expect(tentar(estado, "COBRIR")).toEqual(indisponivel);
	});

	it("se alguém aumentou: cobrir, aumentar, sair ou máximo, mas não passar", () => {
		const estado = agindo(partidaDe(3), 50);

		expect(tentar(estado, "COBRIR").ok).toBe(true);
		expect(tentar(estado, 100).ok).toBe(true);
		expect(tentar(estado, "SAIR").ok).toBe(true);
		expect(tentar(estado, "MAXIMO").ok).toBe(true);
		expect(tentar(estado, "PASSAR")).toEqual(indisponivel);
	});

	it("cobrir iguala a maior aposta e paga só a diferença", () => {
		const estado = agindo(partidaDe(2), 30, 80, "COBRIR");

		expect(apostasDe(estado)).toEqual([80, 80]);
		expect(saldosDe(estado)).toEqual([410, 410]);
	});

	it("o máximo aposta até o teto", () => {
		const estado = agindo(rodadaCom(500, 200, 300), "MAXIMO");

		expect(apostasDe(estado)).toEqual([190, 0, 0]);
		expect(saldosDe(estado)).toEqual([300, 190, 290]);
	});

	it("o máximo só é all-in quando o teto é o saldo inteiro do jogador", () => {
		const maximoDaVez = (...saldos: number[]) => {
			const estado = rodadaCom(...saldos);
			return acoesDeAposta(visaoDoJogador(estado, vezDe(estado)))?.maximo;
		};

		expect(maximoDaVez(500, 200)).toMatchObject({ allIn: false, saldo: 300 });
		expect(maximoDaVez(200, 500)).toMatchObject({ allIn: true, saldo: 0 });
	});

	it("o máximo continua all-in para quem já apostou parte do saldo", () => {
		const estado = agindo(rodadaCom(200, 500), 50, 100);

		expect(
			acoesDeAposta(visaoDoJogador(estado, vezDe(estado)))?.maximo,
		).toEqual({ novoTotal: 190, paga: 140, saldo: 0, allIn: true });
	});
});

describe("APO-04 o valor mínimo é fixo durante a partida", () => {
	it("o líder não muda o valor mínimo com a partida em andamento", () => {
		const estado = partidaDe(2);

		const resultado = mandar(estado, {
			tipo: "CONFIGURAR_SALA",
			idJogador: "j1",
			configuracao: { ...configuracao, valorMinimo: 20 },
		});

		expect(resultado.ok).toBe(false);
	});
});

describe("APO-05 não há limite de aumentos", () => {
	it("guerra de aumentos: os dois aumentam de mínimo em mínimo até o teto", () => {
		let estado = partidaDe(2);
		for (let total = 10; total <= 490; total += 10) {
			estado = agindo(estado, total);
		}

		expect(apostasDe(estado)).toEqual([490, 480]);
		expect(agindo(estado, "COBRIR").fase).toBe("AGUARDANDO_RODADA_REAL");
	});
});

describe("APO-06 um aumento reabre a vez, e a fase fecha com todos iguais", () => {
	it("todos passam: a fase fecha depois do último", () => {
		const estado = agindo(partidaDe(3), "PASSAR", "PASSAR");

		expect(estado.fase).toBe("APOSTAS");
		expect(agindo(estado, "PASSAR").fase).toBe("AGUARDANDO_RODADA_REAL");
	});

	it("quem já tinha passado volta a ter a vez depois de um aumento", () => {
		const inicio = partidaDe(3);
		const [a, b] = ordemDe(inicio);

		const estado = agindo(inicio, "PASSAR", "PASSAR", 50);

		expect(vezDe(estado)).toBe(a);
		const quaseFim = agindo(estado, "COBRIR");
		expect(vezDe(quaseFim)).toBe(b);
		expect(agindo(quaseFim, "COBRIR").fase).toBe("AGUARDANDO_RODADA_REAL");
	});

	it("quem saiu não volta a ter a vez, e a fase fecha sem ele", () => {
		const inicio = partidaDe(3);

		const estado = agindo(inicio, 20, "SAIR", 60);

		expect(vezDe(estado)).toBe(ordemDe(inicio)[0]);
		const fim = agindo(estado, "COBRIR");
		expect(fim.fase).toBe("AGUARDANDO_RODADA_REAL");
		expect(apostasDe(fim)).toEqual([60, 0, 60]);
	});
});

describe("APO-07 teto da menor pilha", () => {
	it("é o menor saldo entre os ativos, depois do ante", () => {
		expect(mesaDe(rodadaCom(500, 200, 300)).rodada.teto).toBe(190);
	});

	it("não deixa aumentar acima do teto", () => {
		const estado = rodadaCom(500, 200, 300);

		expect(tentar(estado, 191)).toEqual(invalido);
		expect(tentar(estado, 190).ok).toBe(true);
	});

	it("não muda quando o dono da menor pilha sai", () => {
		const estado = agindo(rodadaCom(500, 200, 300), 20, "SAIR");

		expect(mesaDe(estado).rodada.teto).toBe(190);
		expect(tentar(estado, 191)).toEqual(invalido);
	});

	it("com alguém sem saldo depois do ante, o teto é 0: só dá para passar ou sair", () => {
		const estado = rodadaCom(500, 10);

		expect(tentar(estado, "MAXIMO")).toEqual(indisponivel);
		expect(tentar(estado, 10)).toEqual(indisponivel);
		expect(agindo(estado, "PASSAR", "PASSAR").fase).toBe(
			"AGUARDANDO_RODADA_REAL",
		);
	});
});

describe("APO-10 a maior aposta no teto", () => {
	it("todos apostaram o teto: ninguém mais aumenta, os outros cobrem ou saem, e a fase fecha", () => {
		const estado = agindo(rodadaCom(500, 200, 300), "MAXIMO");

		expect(tentar(estado, "MAXIMO")).toEqual(indisponivel);
		expect(tentar(estado, 190)).toEqual(indisponivel);
		expect(tentar(estado, "SAIR").ok).toBe(true);
		const fim = agindo(estado, "COBRIR", "COBRIR");
		expect(fim.fase).toBe("AGUARDANDO_RODADA_REAL");
		expect(apostasDe(fim)).toEqual([190, 190, 190]);
	});
});

describe("APO-12 aumento mínimo e novo total", () => {
	it("o novo total passa a maior aposta em pelo menos o valor mínimo", () => {
		const estado = agindo(partidaDe(3), 50);

		expect(tentar(estado, 59)).toEqual(invalido);
		expect(tentar(estado, 50)).toEqual(invalido);
		expect(tentar(estado, 60).ok).toBe(true);
	});

	it("o primeiro aumento também é de pelo menos o valor mínimo", () => {
		expect(tentar(partidaDe(2), 9)).toEqual(invalido);
		expect(tentar(partidaDe(2), 0)).toEqual(invalido);
		expect(tentar(partidaDe(2), 10).ok).toBe(true);
	});

	it("se falta menos que o mínimo para o teto, só dá para aumentar até ele", () => {
		const estado = agindo(rodadaCom(500, 200), 185);

		expect(tentar(estado, 189)).toEqual(invalido);
		expect(tentar(estado, 190).ok).toBe(true);
		expect(tentar(estado, 195)).toEqual(invalido);
	});

	it("o valor é o novo total, não o acréscimo: de 20 para 50 paga mais 30", () => {
		const estado = agindo(partidaDe(2), 20, 40, 50);

		expect(apostasDe(estado)).toEqual([50, 40]);
		expect(saldosDe(estado)).toEqual([440, 450]);
	});

	it.each([12.5, Number.NaN, Number.POSITIVE_INFINITY, -20])(
		"recusa um novo total que não é um valor inteiro válido: %s",
		(novoTotal) => {
			expect(tentar(partidaDe(2), novoTotal)).toEqual(invalido);
		},
	);

	it("os limites do aumento somem quando a maior aposta chega ao teto", () => {
		expect(limitesDoAumento(0, 190, 10)).toEqual({ minimo: 10, maximo: 190 });
		expect(limitesDoAumento(185, 190, 10)).toEqual({
			minimo: 190,
			maximo: 190,
		});
		expect(limitesDoAumento(190, 190, 10)).toBeNull();
	});
});

describe("APO-11 quem sai da rodada perde o ante e o que apostou", () => {
	it("o dinheiro de quem saiu fica no pote", () => {
		const estado = agindo(partidaDe(3), 50, 100, "COBRIR", "SAIR");

		expect(poteDa(mesaDe(estado).rodada)).toBe(30 + 50 + 100 + 100);
		expect(saldosDe(estado)).toEqual([440, 390, 390]);
	});

	it("se só resta um ativo, a fase de apostas acaba", () => {
		const estado = agindo(partidaDe(3), "SAIR", "SAIR");

		expect(estado.fase).toBe("LIQUIDACAO");
		expect(vezDe(estado)).toBeNull();
	});
});

describe("CONF-03 pré-visualização das ações de aposta", () => {
	it("dá os limites, o que se paga e o saldo depois de cada ação", () => {
		const estado = agindo(rodadaCom(500, 300, 500), 40, "SAIR", 80);

		expect(acoesDeAposta(visaoDoJogador(estado, vezDe(estado)))).toEqual({
			passar: null,
			cobrir: { novoTotal: 80, paga: 40, saldo: 410 },
			aumentar: { minimo: 90, maximo: 290 },
			maximo: { novoTotal: 290, paga: 250, saldo: 200, allIn: false },
			sair: { novoTotal: 40, paga: 0, saldo: 450 },
		});
	});

	it("a prévia do aumento bate com o que o engine cobra", () => {
		const estado = agindo(partidaDe(2), 20, 40);
		const eu = vezDe(estado);

		const previa = previaAumentar(visaoDoJogador(estado, eu), 100);

		expect(previa).toEqual({ novoTotal: 100, paga: 80, saldo: 390 });
		expect(saldosDe(agindo(estado, 100))[0]).toBe(previa?.saldo);
	});

	it("fora da própria vez, não há ações", () => {
		const estado = partidaDe(3);
		const [, b] = ordemDe(estado);

		expect(acoesDeAposta(visaoDoJogador(estado, b ?? ""))).toBeNull();
		expect(acoesDeAposta(visaoDoJogador(estado, "visitante"))).toBeNull();
		expect(acoesDeAposta(visaoDoJogador(salaDe(2), "j1"))).toBeNull();
		expect(previaAumentar(visaoDoJogador(estado, "visitante"), 50)).toBeNull();
	});
});

describe("ARQ-07 a visão das apostas", () => {
	it("traz a vez, o teto, a maior aposta, a aposta de cada um e quem saiu", () => {
		const estado = agindo(rodadaCom(500, 200, 300), 40, "SAIR");
		const [a, b, c] = ordemDe(estado);

		expect(visaoDoJogador(estado, "j1").mesa).toMatchObject({
			vez: c,
			teto: 190,
			maiorAposta: 40,
			pote: 70,
			lugares: [
				{ id: a, saldo: 450, aposta: 40, situacao: "ATIVO" },
				{ id: b, saldo: 190, aposta: 0, situacao: "SAIU" },
				{ id: c, saldo: 290, aposta: 0, situacao: "ATIVO" },
			],
		});
	});
});
