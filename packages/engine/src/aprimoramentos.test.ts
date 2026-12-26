import { describe, expect, it } from "vitest";
import { CATALOGO, type Efeito, precoDe } from "./aprimoramentos.ts";
import { type Configuracao, esquemaConfiguracao } from "./configuracao.ts";
import type { Estado } from "./estado.ts";
import { aprimoramentosAtivos } from "./personalizados.ts";
import {
	aceito,
	configuracao,
	mandar,
	partidaDe,
	rodadaDe,
	salaDe,
	todosConectados,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const configurar = (
	estado: Estado,
	mudancas: Partial<Configuracao>,
	idJogador = "j1",
) =>
	({
		tipo: "CONFIGURAR_SALA",
		idJogador,
		configuracao: { ...estado.configuracao, ...mudancas },
	}) as const;

describe("CAT-01 a CAT-13 o catálogo de fábrica", () => {
	/** A tabela da seção 6.12 da especificação. */
	const tabela: [string, string, string, string, Efeito, number][] = [
		[
			"CAT-01",
			"pote-gordo",
			"Pote gordo",
			"COMPRADOR",
			{ tipo: "BONUS_VITORIA", percentual: 20 },
			2,
		],
		[
			"CAT-02",
			"seguro",
			"Seguro",
			"COMPRADOR",
			{ tipo: "SEGURO", percentual: 20 },
			2,
		],
		[
			"CAT-03",
			"cadeado",
			"Cadeado",
			"UM_JOGADOR",
			{ tipo: "BLOQUEAR_AUMENTO" },
			1,
		],
		[
			"CAT-04",
			"cadeado-geral",
			"Cadeado geral",
			"TODOS_OS_OUTROS",
			{ tipo: "BLOQUEAR_AUMENTO" },
			3,
		],
		["CAT-05", "escudo", "Escudo", "COMPRADOR", { tipo: "ESCUDO" }, 1.5],
		[
			"CAT-06",
			"sabotagem",
			"Sabotagem",
			"UM_JOGADOR",
			{ tipo: "SABOTAGEM" },
			2,
		],
		["CAT-07", "espelho", "Espelho", "COMPRADOR", { tipo: "REFLEXO" }, 2.5],
		[
			"CAT-08",
			"voz-dupla",
			"Voz dupla",
			"COMPRADOR",
			{ tipo: "VOTO_DUPLO" },
			0.5,
		],
		["CAT-09", "gira-a-mesa", "Gira a mesa", "TODOS", { tipo: "FISICO" }, 3],
		[
			"CAT-10",
			"rodada-de-compra",
			"Rodada de compra",
			"TODOS",
			{ tipo: "FISICO" },
			1,
		],
		[
			"CAT-11",
			"carta-aberta",
			"Carta aberta",
			"UM_JOGADOR",
			{ tipo: "FISICO" },
			1.5,
		],
		["CAT-12", "passa-uma", "Passa uma", "TODOS", { tipo: "FISICO" }, 1],
		[
			"CAT-13",
			"descarte-e-compra",
			"Descarte e compra",
			"COMPRADOR",
			{ tipo: "FISICO" },
			1.5,
		],
	];

	it("tem os 13 itens, na ordem da especificação", () => {
		expect(CATALOGO.map(({ id }) => id)).toEqual(tabela.map(([, id]) => id));
	});

	it.each(tabela)("%s: %s", (_regra, id, nome, alvo, efeito, precoMultiplo) => {
		expect(CATALOGO.find((item) => item.id === id)).toEqual({
			id,
			nome,
			descricao: expect.stringMatching(/^\S.{10,138}\.$/),
			alvo,
			efeito,
			precoMultiplo,
			origem: "padrao",
		});
	});
});

describe("ARQ-05 e APR-06 aprimoramentos como dados", () => {
	it("há efeitos executados pelo app, dos 7 tipos, e efeitos físicos", () => {
		const tipos = new Set(CATALOGO.map(({ efeito }) => efeito.tipo));

		expect([...tipos].sort()).toEqual([
			"BLOQUEAR_AUMENTO",
			"BONUS_VITORIA",
			"ESCUDO",
			"FISICO",
			"REFLEXO",
			"SABOTAGEM",
			"SEGURO",
			"VOTO_DUPLO",
		]);
	});
});

describe("PERS-12 e VEN-07 preços em múltiplos do valor mínimo", () => {
	it.each([
		// 2x, 1x, 3x, 1,5x, 2,5x e 0,5x, com M = 10.
		[2, 10, 20],
		[1, 10, 10],
		[3, 10, 30],
		[1.5, 10, 15],
		[2.5, 10, 25],
		[0.5, 10, 5],
		// ,5 vai para cima.
		[1.5, 5, 8],
		[2.5, 1, 3],
		[0.5, 1, 1],
		[0.5, 3, 2],
		[2.5, 999, 2_498],
	])("%d x %i = %i", (precoMultiplo, valorMinimo, esperado) => {
		expect(precoDe({ precoMultiplo }, valorMinimo)).toBe(esperado);
	});

	it("nunca fica abaixo de 1", () => {
		for (const item of CATALOGO) {
			expect(precoDe(item, 1)).toBeGreaterThanOrEqual(1);
		}
	});

	it("se o líder muda o valor mínimo, os preços se ajustam sozinhos", () => {
		const sala = salaDe(2, { aprimoramentos: ["cadeado"] });
		const precos = ({ configuracao }: Estado) =>
			aprimoramentosAtivos(configuracao).map((item) =>
				precoDe(item, configuracao.valorMinimo),
			);

		expect(precos(sala)).toEqual([10]);
		expect(precos(aceito(sala, configurar(sala, { valorMinimo: 25 })))).toEqual(
			[25],
		);
	});
});

describe("PERS-01, PERS-05 e APR-08 o líder liga e desliga cada aprimoramento", () => {
	it("a configuração guarda os ligados, e todos os veem no lobby", () => {
		const sala = salaDe(2);
		const depois = aceito(
			sala,
			configurar(sala, { aprimoramentos: ["escudo", "cadeado"] }),
		);

		for (const id of ["j1", "j2", null]) {
			// Na ordem do catálogo, e não na que o líder ligou.
			expect(
				aprimoramentosAtivos(visaoDoJogador(depois, id).configuracao).map(
					(item) => item.id,
				),
			).toEqual(["cadeado", "escudo"]);
		}
	});

	it("dá para ligar o catálogo inteiro e desligar tudo", () => {
		const todos = CATALOGO.map(({ id }) => id);
		const sala = salaDe(2, { aprimoramentos: todos });
		expect(aprimoramentosAtivos(sala.configuracao)).toEqual(CATALOGO);

		const nada = aceito(sala, configurar(sala, { aprimoramentos: [] }));
		expect(aprimoramentosAtivos(nada.configuracao)).toEqual([]);
	});

	it("só o líder", () => {
		const sala = salaDe(2);
		expect(
			mandar(sala, configurar(sala, { aprimoramentos: ["seguro"] }, "j2")),
		).toEqual({ ok: false, erro: "SO_O_LIDER" });
	});

	it.each([
		["que não existe", ["seguro", "bomba"]],
		["repetido", ["seguro", "seguro"]],
	])("recusa um aprimoramento %s", (_caso, aprimoramentos) => {
		const sala = salaDe(2);
		expect(mandar(sala, configurar(sala, { aprimoramentos }))).toEqual({
			ok: false,
			erro: "CONFIGURACAO_INVALIDA",
		});
		expect(
			esquemaConfiguracao.safeParse({ ...configuracao, aprimoramentos })
				.success,
		).toBe(false);
	});
});

describe("PERS-06 a lista congela durante a partida", () => {
	it("líder altera aprimoramentos no meio da partida: bloqueado, também para um líder novo", () => {
		const partida = partidaDe(3, { aprimoramentos: ["seguro"] });
		const mudar = { aprimoramentos: ["seguro", "escudo"] };
		expect(mandar(partida, configurar(partida, mudar))).toEqual({
			ok: false,
			erro: "FORA_DA_FASE",
		});

		const comOutroLider = aceito(
			partida,
			{ tipo: "PASSAR_LIDERANCA", idJogador: "j1", jogador: "j2" },
			todosConectados(partida),
		);
		expect(comOutroLider.configuracao.aprimoramentos).toEqual(["seguro"]);
		expect(
			mandar(comOutroLider, configurar(comOutroLider, mudar, "j2")),
		).toEqual({ ok: false, erro: "FORA_DA_FASE" });
	});

	it("descongela no lobby de uma nova partida, com a mesma lista", () => {
		const partida = partidaDe(2, { aprimoramentos: ["seguro"] });
		const fim = aceito(partida, {
			tipo: "DECLARAR_VENCEDOR_PARTIDA",
			idJogador: "j1",
			jogador: "j1",
		});
		expect(mandar(fim, configurar(fim, { aprimoramentos: [] })).ok).toBe(false);

		const lobby = aceito(fim, { tipo: "NOVA_PARTIDA", idJogador: "j1" });
		expect(lobby.configuracao.aprimoramentos).toEqual(["seguro"]);
		const depois = aceito(lobby, configurar(lobby, { aprimoramentos: [] }));
		expect(depois.configuracao.aprimoramentos).toEqual([]);
	});
});

describe("PERS-08 nenhum aprimoramento ativo", () => {
	it("o jogo roda sem a etapa de compra: a rodada começa nas apostas", () => {
		const partida = partidaDe(3);

		expect(partida.fase).toBe("APOSTAS");
		expect(rodadaDe(partida).vez).not.toBeNull();
	});
});
