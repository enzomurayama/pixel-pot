import { describe, expect, it } from "vitest";
import { comoAcabou, frase, nomes, saldoComOAnte } from "./resultado.ts";

const visao = {
	eu: "beto",
	jogadores: [
		{ id: "ana", apelido: "Ana", cor: "rosa" as const, conectado: true },
		{ id: "beto", apelido: "Beto", cor: "lima" as const, conectado: true },
		{ id: "caio", apelido: "Caio", cor: "ouro" as const, conectado: true },
	],
};
const mesa = {
	removidos: [{ id: "duda", apelido: "Duda", cor: "azul" as const }],
};
const rodada = {
	numero: 3,
	seguros: [],
	bonus: [],
	eliminados: [],
	compras: [],
};

describe("o ante de quem lê", () => {
	const saldo = (campos: {
		saldo?: number;
		aposta?: number;
		fora?: boolean;
		compra?: string;
	}) =>
		saldoComOAnte(
			{
				eu: "beto",
				configuracao: {
					valorMinimo: 10,
					saldoInicial: 500,
					tempoTurno: 60,
					custoVotacao: 5,
					aprimoramentos: [],
					personalizados: [],
				},
			},
			{
				minhaCompra: campos.compra
					? { aprimoramento: campos.compra, alvo: null }
					: null,
				lugares: [
					{
						id: "beto",
						saldo: campos.saldo ?? 490,
						aposta: campos.aposta ?? 0,
						situacao: campos.fora ? "ELIMINADO" : "ATIVO",
					},
				],
			},
		);

	it("APO-11: o saldo antes e depois do ante, também lido depois de apostar", () => {
		expect(saldo({})).toEqual({ antes: 500, depois: 490 });
		expect(saldo({ saldo: 450, aposta: 40 })).toEqual({
			antes: 500,
			depois: 490,
		});
		expect(saldo({ saldo: 430, aposta: 40, compra: "seguro" })).toEqual({
			antes: 500,
			depois: 490,
		});
	});

	it("ELI-05: quem está fora da partida não paga", () => {
		expect(saldo({ saldo: 4, fora: true })).toBeNull();
	});
});

describe("o resultado da rodada em palavras", () => {
	it("junta os nomes, com quem lê por último", () => {
		expect(nomes(visao, mesa, ["ana"])).toBe("Ana");
		expect(nomes(visao, mesa, ["beto", "ana"])).toBe("Ana e você");
		expect(nomes(visao, mesa, ["beto", "caio", "ana"])).toBe(
			"Caio, Ana e você",
		);
		expect(frase(nomes(visao, mesa, ["beto"]))).toBe("Você");
	});

	it("VEN-02: diz quem venceu e quanto levou", () => {
		const venceu = (id: string) =>
			comoAcabou(visao, mesa, {
				...rodada,
				tipo: "VITORIA",
				recebidos: [{ id, valor: 1060 }],
			});
		expect(venceu("ana")).toBe("Ana venceu e levou 1.060.");
		expect(venceu("beto")).toBe("Você venceu e levou 1.060.");
	});

	it("VEN-04: no empate, o pote inteiro, dividido", () => {
		expect(
			comoAcabou(visao, mesa, {
				...rodada,
				tipo: "EMPATE",
				recebidos: [
					{ id: "ana", valor: 18 },
					{ id: "caio", valor: 17 },
				],
			}),
		).toBe("Empate: Ana e Caio dividem 35.");
	});

	it("APO-09: na vitória automática, quem ficou só", () => {
		expect(
			comoAcabou(visao, mesa, {
				...rodada,
				tipo: "VITORIA_AUTOMATICA",
				recebidos: [{ id: "beto", valor: 30 }],
			}),
		).toBe("Só você continuou na rodada e levou 30.");
	});

	it("VEN-06: a rodada anulada devolve o dinheiro", () => {
		expect(
			comoAcabou(visao, mesa, {
				...rodada,
				tipo: "ANULADA",
				recebidos: [{ id: "ana", valor: 10 }],
			}),
		).toMatch(/^Rodada anulada/);
	});

	it("INA-04: ainda sabe o apelido de quem foi removido", () => {
		expect(
			comoAcabou(visao, mesa, {
				...rodada,
				tipo: "VITORIA",
				recebidos: [{ id: "duda", valor: 40 }],
			}),
		).toBe("Duda venceu e levou 40.");
	});
});
