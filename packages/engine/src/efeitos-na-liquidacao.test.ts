import { describe, expect, it } from "vitest";
import { CATALOGO, DINHEIRO_DO_EFEITO } from "./aprimoramentos.ts";
import type { Estado, IdJogador } from "./estado.ts";
import {
	pagamentosPrevistos,
	previaDeclararVencedores,
	previaEliminar,
} from "./previas.ts";
import {
	aceito,
	agindo,
	ateRodadaReal,
	comprando,
	comSaldos,
	mesaDe,
	ordemDe,
	partidaDe,
	saldoDe,
	semComprar,
	vencendo,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

type Lista = [quem: IdJogador, aprimoramento: string, alvo?: IdJogador][];

/** Uma partida de três com o catálogo ligado, com estes saldos de antes do ante. */
function tres(...saldos: number[]) {
	const partida = partidaDe(3, {
		aprimoramentos: CATALOGO.map(({ id }) => id),
	});
	const inicio = saldos.length > 0 ? comSaldos(partida, ...saldos) : partida;
	const [a, b, c] = ordemDe(inicio) as [string, string, string];
	return { inicio, a, b, c };
}

/** Estes compram, os outros não, e a fase fecha. */
function comprado(inicio: Estado, ...lista: Lista): Estado {
	const faltam = ordemDe(inicio).filter(
		(id) => !lista.some(([quem]) => quem === id),
	);
	return semComprar(
		lista.reduce(
			(estado, [quem, id, alvo]) => comprando(estado, quem, id, alvo ?? null),
			inicio,
		),
		...faltam,
	);
}

const resultadoDe = (estado: Estado) => {
	const { ultimaRodada } = mesaDe(estado);
	if (ultimaRodada === null) {
		throw new Error("nenhuma rodada acabou");
	}
	return ultimaRodada;
};

describe("EFE-02 seguro", () => {
	it("o perdedor recupera 20% do ante e da aposta, para baixo, do pote", () => {
		const { inicio, a, b, c } = tres();
		const estado = ateRodadaReal(
			agindo(comprado(inicio, [b, "seguro"]), 33, "COBRIR", "COBRIR"),
		);

		const depois = vencendo(estado, a);

		// 20% de 43 é 8,6; o pote é de 129.
		expect(resultadoDe(depois)).toMatchObject({
			recebidos: [{ id: a, valor: 121 }],
			seguros: [{ id: b, valor: 8 }],
			bonus: [],
		});
		// Já com o ante da rodada 2, e com o preço da compra.
		expect(saldoDe(depois, b)).toBe(500 - 20 - 43 + 8 - 10);
		expect(saldoDe(depois, c)).toBe(500 - 43 - 10);
	});

	it("APR-13: os seguros saem antes da divisão entre os vencedores", () => {
		const { inicio, a, b, c } = tres();
		const estado = ateRodadaReal(
			agindo(comprado(inicio, [c, "seguro"]), 40, "COBRIR", "COBRIR"),
		);

		// O pote de 150 paga 10 de seguro, e 140 são divididos.
		expect(resultadoDe(vencendo(estado, a, b))).toMatchObject({
			tipo: "EMPATE",
			recebidos: [
				{ id: a, valor: 70 },
				{ id: b, valor: 70 },
			],
			seguros: [{ id: c, valor: 10 }],
		});
	});

	it("não paga quem venceu, quem saiu da rodada nem a vitória automática", () => {
		const { inicio, a, b, c } = tres();
		const compras: Lista = [
			[a, "seguro"],
			[b, "seguro"],
			[c, "seguro"],
		];
		const real = ateRodadaReal(
			agindo(comprado(inicio, ...compras), "SAIR", 50, "COBRIR"),
		);
		const depois = vencendo(real, b);
		expect(resultadoDe(depois).seguros).toEqual([{ id: c, valor: 12 }]);
		expect(resultadoDe(depois).compras.map(({ situacao }) => situacao)).toEqual(
			["SEM_EFEITO", "VALE", "VALE"],
		);

		const sozinho = agindo(comprado(inicio, ...compras), "SAIR", 50, "SAIR");
		expect(resultadoDe(sozinho)).toMatchObject({
			tipo: "VITORIA_AUTOMATICA",
			recebidos: [{ id: b, valor: 80 }],
			seguros: [],
		});
	});

	it("sabotado, não paga", () => {
		const { inicio, a, b, c } = tres();
		const estado = ateRodadaReal(
			comprado(inicio, [b, "seguro"], [c, "sabotagem", b]),
		);

		expect(resultadoDe(vencendo(estado, a)).seguros).toEqual([]);
	});

	it("ELI-01: pode salvar da eliminação quem perdeu tudo", () => {
		// Depois do ante e do seguro de 20, sobram 45: o teto da rodada.
		const { inicio, a, b } = tres(500, 75, 500);
		const estado = agindo(
			comprado(inicio, [b, "seguro"]),
			"MAXIMO",
			"COBRIR",
			"COBRIR",
		);
		expect(saldoDe(estado, b)).toBe(0);

		const depois = vencendo(ateRodadaReal(estado), a);

		// 20% de 55 é 11: paga o ante, e fica com 1.
		expect(resultadoDe(depois).eliminados).toEqual([]);
		expect(saldoDe(depois, b)).toBe(1);
	});
});

describe("EFE-01 e EFE-10 bônus de vitória", () => {
	it("o banco paga 20% do que o vencedor levou, depois dos seguros", () => {
		const { inicio, a, b } = tres();
		const estado = ateRodadaReal(
			agindo(
				comprado(inicio, [a, "pote-gordo"], [b, "seguro"]),
				33,
				"COBRIR",
				"COBRIR",
			),
		);

		// 20% de 121, e não de 129, é 24,2.
		expect(resultadoDe(vencendo(estado, a))).toMatchObject({
			recebidos: [{ id: a, valor: 121 }],
			seguros: [{ id: b, valor: 8 }],
			bonus: [{ id: a, valor: 24 }],
		});
		expect(resultadoDe(vencendo(estado, b)).bonus).toEqual([]);
	});

	it("no empate, sobre a parte de cada um", () => {
		const { inicio, a, b, c } = tres();
		const estado = ateRodadaReal(
			agindo(comprado(inicio, [b, "pote-gordo"]), 40, "COBRIR", "COBRIR"),
		);

		expect(resultadoDe(vencendo(estado, b, c))).toMatchObject({
			recebidos: [
				{ id: b, valor: 75 },
				{ id: c, valor: 75 },
			],
			bonus: [{ id: b, valor: 15 }],
		});
		expect(resultadoDe(vencendo(estado, a)).bonus).toEqual([]);
	});

	it("vale na vitória automática, também na própria fase de compras", () => {
		const { inicio, a, b, c } = tres();
		const nasApostas = agindo(
			comprado(inicio, [b, "pote-gordo"]),
			"SAIR",
			"PASSAR",
			"SAIR",
		);
		expect(resultadoDe(nasApostas)).toMatchObject({
			tipo: "VITORIA_AUTOMATICA",
			recebidos: [{ id: b, valor: 30 }],
			bonus: [{ id: b, valor: 6 }],
		});

		const eliminar = (estado: Estado, jogador: IdJogador) =>
			aceito(estado, { tipo: "ELIMINAR_JOGADOR", idJogador: "j1", jogador });
		const nasCompras = eliminar(
			eliminar(comprando(inicio, b, "pote-gordo"), a),
			c,
		);
		expect(resultadoDe(nasCompras).bonus).toEqual([{ id: b, valor: 6 }]);
	});
});

describe("VEN-06 a rodada anulada", () => {
	it("devolve o que cada um pôs, sem seguro nem bônus", () => {
		const { inicio, a, b, c } = tres();
		const estado = ateRodadaReal(
			agindo(
				comprado(inicio, [a, "pote-gordo"], [b, "seguro"], [c, "gira-a-mesa"]),
				40,
				"COBRIR",
				"COBRIR",
			),
		);

		const depois = aceito(estado, { tipo: "ANULAR_RODADA", idJogador: "j1" });

		expect(resultadoDe(depois)).toMatchObject({
			recebidos: [a, b, c].map((id) => ({ id, valor: 50 })),
			seguros: [],
			bonus: [],
			compras: [
				{ comprador: a, situacao: "SEM_EFEITO", atingidos: [] },
				{ comprador: b, situacao: "SEM_EFEITO", atingidos: [] },
				// Os efeitos físicos já tinham sido cumpridos.
				{ comprador: c, situacao: "VALE" },
			],
		});
	});
});

describe("APR-12 a origem do dinheiro", () => {
	it("só o bônus de vitória vem do banco", () => {
		const doBanco = Object.entries(DINHEIRO_DO_EFEITO).filter(
			([, dinheiro]) => dinheiro?.origem === "BANCO",
		);

		expect(doBanco.map(([tipo]) => tipo)).toEqual(["BONUS_VITORIA"]);
		expect(DINHEIRO_DO_EFEITO.SEGURO.origem).toBe("POTE");
	});
});

describe("CONF-03 a prévia de declarar os vencedores", () => {
	it("já conta o seguro e o bônus, e separa cada parte", () => {
		const { inicio, a, b, c } = tres();
		const estado = ateRodadaReal(
			agindo(
				comprado(inicio, [a, "pote-gordo"], [b, "seguro"]),
				33,
				"COBRIR",
				"COBRIR",
			),
		);
		const visao = visaoDoJogador(estado, c);

		const depois = vencendo(estado, a);

		const { recebidos, seguros, bonus } = resultadoDe(depois);
		expect(pagamentosPrevistos(visao, [a])).toEqual({
			recebidos,
			seguros,
			bonus,
		});
		expect(previaDeclararVencedores(visao, [a])).toMatchObject(
			mesaDe(depois).lugares.map(({ id, saldo }) => ({ id, saldo })),
		);
	});

	it("antes da revelação, conta o bônus de quem vê, mas não o dos outros", () => {
		const { inicio } = tres();
		const outro = ordemDe(inicio).filter((id) => id !== "j1");
		const [x = "", y = ""] = outro;
		const saldoPrevisto = (estado: Estado, de: IdJogador) =>
			previaEliminar(visaoDoJogador(estado, "j1"), x).saldos.find(
				({ id }) => id === de,
			)?.saldo;
		const com = (quem: IdJogador, fora: IdJogador) =>
			eliminado(comprado(inicio, [quem, "pote-gordo"]), fora);

		// O pote de 30, com 6 de bônus; a partida acaba, e não há outro ante.
		const meu = com("j1", y);
		expect(saldoPrevisto(meu, "j1")).toBe(470 + 30 + 6);
		expect(saldoPrevisto(meu, "j1")).toBe(saldoDe(eliminado(meu, x), "j1"));

		const doOutro = com(y, "j1");
		expect(saldoPrevisto(doOutro, y)).toBe(490 + 30);
		expect(saldoDe(eliminado(doOutro, x), y)).toBe(470 + 30 + 6);
	});

	it("EFE-02: quem está saindo não conta como perdedor com seguro", () => {
		const { inicio, a, b, c } = tres();
		const revelada = agindo(
			comprado(inicio, [b, "seguro"], [a, "pote-gordo"]),
			"PASSAR",
			"PASSAR",
			"SAIR",
		);
		const lider = visaoDoJogador(revelada, c);

		expect(revelada.fase).toBe("AGUARDANDO_RODADA_REAL");
		expect(pagamentosPrevistos(lider, [a]).seguros).toEqual([
			{ id: b, valor: 2 },
		]);
		expect(resultadoDe(eliminado(revelada, b))).toMatchObject({
			seguros: [],
			bonus: [{ id: a, valor: 6 }],
		});
	});
});

const eliminado = (estado: Estado, jogador: IdJogador) =>
	aceito(estado, { tipo: "ELIMINAR_JOGADOR", idJogador: "j1", jogador });
