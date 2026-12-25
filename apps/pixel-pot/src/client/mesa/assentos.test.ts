import {
	CONFIGURACAO_PADRAO,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import { assentosDe } from "./assentos.ts";

const mesa: VisaoMesa = {
	partida: 1,
	rodada: 2,
	lugares: [
		{ id: "ana", saldo: 490, aposta: 0, situacao: "ATIVO" },
		{ id: "beto", saldo: 440, aposta: 50, situacao: "ATIVO" },
		{ id: "caio", saldo: 3, aposta: 0, situacao: "ELIMINADO" },
		{ id: "duda", saldo: 490, aposta: 0, situacao: "SAIU" },
	],
	ordem: ["beto", "duda", "ana"],
	pote: 80,
	compras: null,
	minhaCompra: null,
	comprasReveladas: null,
	efeitosACumprir: [],
	aumentoBloqueado: false,
	vez: "ana",
	prazo: null,
	votacao: null,
	votacaoFeita: false,
	ultimaVotacao: null,
	teto: 440,
	maiorAposta: 50,
	ultimaRodada: null,
	historico: [],
	vencedores: [],
	removidos: [],
};

const visao: VisaoJogador = {
	idSala: "a".repeat(22),
	versao: 9,
	fase: "APOSTAS",
	eu: "beto",
	idLider: "ana",
	podeAssumirLideranca: false,
	// Na ordem de chegada, que não é a da mesa.
	jogadores: [
		{ id: "duda", apelido: "Duda", cor: "azul", conectado: true },
		{ id: "ana", apelido: "Ana", cor: "rosa", conectado: true },
		{ id: "beto", apelido: "Beto", cor: "lima", conectado: true },
		{ id: "caio", apelido: "Caio", cor: "ouro", conectado: true },
	],
	configuracao: CONFIGURACAO_PADRAO,
	mesa,
};

describe("ORD-01 os assentos a partir de quem olha", () => {
	it("você, e os outros no sentido dos turnos a partir do seguinte", () => {
		const { eu, outros } = assentosDe(visao, mesa);
		expect(eu?.apelido).toBe("Beto");
		expect(outros.map(({ apelido }) => apelido)).toEqual([
			"Caio",
			"Duda",
			"Ana",
		]);
	});

	it.each([
		["ana", ["Beto", "Caio", "Duda"]],
		["duda", ["Ana", "Beto", "Caio"]],
	])("%s vê a mesma volta, do lugar dele", (eu, apelidos) => {
		const { outros } = assentosDe({ ...visao, eu }, mesa);
		expect(outros.map(({ apelido }) => apelido)).toEqual(apelidos);
	});

	it("leva o apelido, a cor, a liderança, a vez, o saldo e a aposta", () => {
		const { eu, outros } = assentosDe(visao, mesa);
		expect(eu).toEqual({
			id: "beto",
			apelido: "Beto",
			cor: "lima",
			lider: false,
			conectado: true,
			saldo: 440,
			aposta: 50,
			noPote: 60,
			situacao: "ATIVO",
			vez: false,
		});
		expect(outros.at(-1)).toMatchObject({
			apelido: "Ana",
			lider: true,
			vez: true,
		});
	});

	it("APO-11: o que cada um pôs no pote conta o ante, e soma o pote", () => {
		const { eu, outros } = assentosDe(visao, mesa);
		const noPote = [eu, ...outros].map((assento) => assento?.noPote ?? 0);
		// O eliminado não pagou o ante; quem saiu deixou o dele.
		expect(noPote).toEqual([60, 0, 10, 10]);
		expect(noPote.reduce((soma, valor) => soma + valor)).toBe(mesa.pote);
	});

	it("sem lugar na mesa, vê todos os outros", () => {
		const { eu, outros } = assentosDe({ ...visao, eu: null }, mesa);
		expect(eu).toBeNull();
		expect(outros).toHaveLength(4);
	});
});
