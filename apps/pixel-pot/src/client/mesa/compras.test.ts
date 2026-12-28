import type { VisaoMesa } from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import {
	aprimoramentoDe,
	comprasSecretas,
	compreiUm,
	foraDaLista,
	minhaEscolha,
	type naoValeu,
	nomeDoAprimoramento,
	oQueComprei,
	pagosPelosEfeitos,
	porAprimoramento,
	quemContraQuem,
	quemCumpre,
	quemEstaNaPartida,
	quemFalta,
	situacaoDaMinhaCompra,
} from "./compras.ts";

const configuracao = {
	valorMinimo: 10,
	saldoInicial: 500,
	tempoTurno: 60,
	custoVotacao: 5,
	aprimoramentos: ["seguro", "carta-aberta"],
	personalizados: [],
};
const visao = {
	eu: "beto",
	configuracao,
	jogadores: ["Ana", "Beto", "Caio", "Duda"].map((apelido) => ({
		id: apelido.toLowerCase(),
		apelido,
		cor: "rosa" as const,
		conectado: true,
	})),
};
const lugares = (
	saldo = 490,
	dudaEsta: VisaoMesa["lugares"][number]["situacao"] = "ATIVO",
) =>
	["ana", "beto", "caio", "duda"].map((id) => ({
		id,
		saldo,
		aposta: 0,
		situacao: id === "duda" ? dudaEsta : ("ATIVO" as const),
	}));
const mesa = { removidos: [], lugares: lugares(), minhaCompra: null };

describe("APR-04 o que a tela diz na fase de compras", () => {
	it("diz o que quem lê escolheu, só depois da escolha", () => {
		const minhaCompra = { aprimoramento: "carta-aberta", alvo: "ana" };
		expect(minhaEscolha(visao, mesa, { escolheram: ["ana"] })).toBe("");
		expect(minhaEscolha(visao, mesa, { escolheram: ["beto"] })).toBe(
			"Você não comprou nada.",
		);
		expect(
			minhaEscolha(visao, { ...mesa, minhaCompra }, { escolheram: ["beto"] }),
		).toBe("Você comprou Carta aberta contra Ana.");
		expect(
			minhaEscolha(
				visao,
				{ ...mesa, minhaCompra: { aprimoramento: "seguro", alvo: null } },
				{ escolheram: ["beto"] },
			),
		).toBe("Você comprou Seguro.");
	});

	it("explica por que quem não tem saldo já aparece como quem escolheu", () => {
		expect(
			minhaEscolha(
				visao,
				{ ...mesa, lugares: lugares(4) },
				{ escolheram: ["beto"] },
			),
		).toBe("Seu saldo não dá para nenhum aprimoramento.");
	});

	it("diz quem falta: os nomes até dois, e depois só quantos", () => {
		expect(quemFalta(visao, mesa, { escolheram: [] })).toBe(
			"Faltam 4 jogadores.",
		);
		expect(quemFalta(visao, mesa, { escolheram: ["beto", "duda"] })).toBe(
			"Faltam Ana e Caio.",
		);
		expect(
			quemFalta(
				visao,
				{ ...mesa, lugares: lugares(490, "SAIU") },
				{ escolheram: ["beto", "ana"] },
			),
		).toBe("Falta Caio.");
	});
});

describe("APR-11 o que a tela diz na revelação", () => {
	it("diz quem comprou e contra quem, com você no lugar do seu apelido", () => {
		expect(quemContraQuem(visao, mesa, ["beto"], null)).toBe("Você");
		expect(quemContraQuem(visao, mesa, ["beto", "ana"], "caio")).toBe(
			"Ana e você contra Caio",
		);
		expect(quemContraQuem(visao, mesa, ["ana"], "beto")).toBe(
			"Ana contra você",
		);
	});

	it("EFE-06: um efeito refletido não aparece como de alguém contra si mesmo", () => {
		expect(quemContraQuem(visao, mesa, ["ana"], "ana")).toBe("Ana");
	});

	it("EFE-06: se outro mirou quem recebeu o reflexo, o alvo dele aparece", () => {
		expect(quemContraQuem(visao, mesa, ["ana", "caio"], "ana")).toBe(
			"Caio contra Ana",
		);
	});

	it("APR-15: os banners levam os efeitos físicos que valem, e a outra lista, o resto", () => {
		const compra = (aprimoramento: string, atingidos: string[]) => ({
			comprador: "ana",
			aprimoramento,
			alvo: null,
			situacao: atingidos.length > 0 ? ("VALE" as const) : ("ANULADA" as const),
			atingidos,
		});
		expect(
			foraDaLista(visao, [
				compra("seguro", ["ana"]),
				compra("carta-aberta", []),
				compra("gira-a-mesa", ["ana", "beto"]),
			]).map(({ aprimoramento }) => nomeDoAprimoramento(visao, aprimoramento)),
		).toEqual(["Seguro", "Carta aberta"]);
	});
});

describe("PERS-05 os personalizados da sala", () => {
	const comTroca = {
		...visao,
		configuracao: {
			...configuracao,
			personalizados: [
				{
					id: "personalizado-1",
					nome: "Troca",
					descricao: "Todos trocam uma carta.",
					precoMultiplo: 1,
					alvo: "TODOS" as const,
					efeito: { tipo: "FISICO" as const },
					icone: "lixeira" as const,
					cor: "azul" as const,
				},
			],
		},
	};

	it("têm o nome, a descrição e quem cumpre, como os oficiais", () => {
		const minhaCompra = { aprimoramento: "personalizado-1", alvo: null };
		expect(oQueComprei(comTroca, { removidos: [], minhaCompra })).toBe(
			"Você comprou Troca.",
		);
		expect(aprimoramentoDe(comTroca, "personalizado-1")?.descricao).toBe(
			"Todos trocam uma carta.",
		);
		expect(compreiUm(comTroca, { minhaCompra }, "FISICO")).toBe(true);
		expect(
			quemCumpre(
				comTroca,
				mesa,
				{
					aprimoramento: "personalizado-1",
					compradores: ["ana"],
					alvo: null,
					participantes: ["ana", "beto"],
				},
				["ana", "beto"],
			),
		).toBe("Todos participam.");
	});

	it("APR-15: no físico contra todos os outros, quem comprou não conta como fora", () => {
		const [troca] = comTroca.configuracao.personalizados;
		const contraOsOutros = {
			...comTroca,
			configuracao: {
				...comTroca.configuracao,
				personalizados: troca
					? [{ ...troca, alvo: "TODOS_OS_OUTROS" as const }]
					: [],
			},
		};
		const cumpre = (participantes: string[]) =>
			quemCumpre(
				contraOsOutros,
				mesa,
				{
					aprimoramento: "personalizado-1",
					compradores: ["ana"],
					alvo: null,
					participantes,
				},
				["ana", "beto", "caio"],
			);
		expect(cumpre(["beto", "caio"])).toBe("Todos os outros participam.");
		expect(cumpre(["beto"])).toBe("Todos os outros participam, menos Caio.");
	});

	it("um físico que vale fica nos banners, e não na outra lista", () => {
		const revelada = {
			comprador: "ana",
			aprimoramento: "personalizado-1",
			alvo: null,
			situacao: "VALE" as const,
			atingidos: ["ana", "beto"],
		};
		expect(foraDaLista(comTroca, [revelada])).toEqual([]);
	});
});

describe("As compras do mesmo aprimoramento", () => {
	const comprou = (aprimoramento: string, comprador: string) => ({
		aprimoramento,
		comprador,
	});

	it("ficam juntas, na ordem em que vieram, para a descrição aparecer uma vez", () => {
		const [ana, beto] = [comprou("seguro", "ana"), comprou("seguro", "beto")];
		const caio = comprou("escudo", "caio");

		expect(porAprimoramento([ana, beto, caio])).toEqual([[ana, beto], [caio]]);
		expect(porAprimoramento([])).toEqual([]);
	});
});

describe("APR-15 quem cumpre um efeito físico", () => {
	const cumpre = (
		aprimoramento: string,
		participantes: string[],
		alvo: string | null = null,
	) =>
		quemCumpre(
			visao,
			mesa,
			{
				aprimoramento,
				compradores: ["ana"],
				alvo,
				participantes,
			},
			quemEstaNaPartida(mesa),
		);

	it("no de todos, diz quem fica de fora por ter escudo ou espelho", () => {
		expect(cumpre("gira-a-mesa", ["ana", "beto", "caio", "duda"])).toBe(
			"Todos participam.",
		);
		expect(cumpre("gira-a-mesa", ["ana", "caio"])).toBe(
			"Todos participam, menos Duda e você.",
		);
	});

	it("EFE-06: o refletido junto com o de quem mirou a mesma pessoa", () => {
		const junto = (alvo: string) =>
			quemCumpre(
				visao,
				mesa,
				{
					aprimoramento: "carta-aberta",
					compradores: [alvo, "caio"],
					alvo,
					participantes: [alvo],
				},
				[],
			);
		expect(junto("ana")).toBe(
			"Ana também comprou, e o efeito voltou refletido.",
		);
		expect(junto("beto")).toBe(
			"Você também comprou, e o efeito voltou refletido.",
		);
	});

	it("nos outros, só fala se foi refletido", () => {
		expect(cumpre("carta-aberta", ["beto"], "beto")).toBe("");
		expect(cumpre("descarte-e-compra", ["ana"])).toBe("");
		expect(cumpre("carta-aberta", ["ana"], "ana")).toBe(
			"Refletida: quem cumpre é Ana.",
		);
	});
});

describe("EFE-09 e EFE-05 o que aconteceu com a minha compra", () => {
	const minha = (situacao?: Parameters<typeof naoValeu>[0]) =>
		situacaoDaMinhaCompra(visao, {
			comprasReveladas:
				situacao === undefined
					? null
					: [
							{
								comprador: "beto",
								aprimoramento: "seguro",
								alvo: null,
								situacao,
								atingidos: [],
							},
						],
		});

	it("antes da revelação, não diz se ela está valendo", () => {
		expect(minha()).toBe(
			"Ninguém sabe o que você comprou até as apostas fecharem.",
		);
	});

	it("depois, diz o que houve", () => {
		expect(minha("VALE")).toBe("Valeu nesta rodada.");
		expect(minha("SABOTADA")).toBe("Ela foi sabotada.");
		expect(minha("SEM_EFEITO")).toBe("Ela ficou sem efeito.");
	});
});

describe("EFE-01 e EFE-02 o seguro e o bônus", () => {
	const pagamentos = {
		seguros: [{ id: "ana", valor: 1000 }],
		bonus: [{ id: "beto", valor: 18 }],
	};

	it("uma frase para cada um, com a origem do dinheiro", () => {
		expect(pagosPelosEfeitos(visao, mesa, pagamentos)).toEqual([
			"Seguro: Ana recuperou 1.000 do pote.",
			"Bônus de vitória: você recebeu mais 18 do banco.",
		]);
	});

	it("CONF-03: no futuro, no modal que ainda não foi confirmado", () => {
		expect(pagosPelosEfeitos(visao, mesa, pagamentos, true)).toEqual([
			"Seguro: Ana recupera 1.000 do pote.",
			"Bônus de vitória: você recebe mais 18 do banco.",
		]);
	});
});

it("CONF-03: o aviso das compras secretas vale até a revelação, e só com aprimoramentos ligados", () => {
	const avisa = (
		fase: Parameters<typeof comprasSecretas>[0]["fase"],
		aprimoramentos = configuracao.aprimoramentos,
	) =>
		comprasSecretas({
			fase,
			configuracao: { ...configuracao, aprimoramentos },
		});
	expect(avisa("COMPRAS")).toBe(true);
	expect(avisa("APOSTAS")).toBe(true);
	expect(avisa("AGUARDANDO_RODADA_REAL")).toBe(false);
	expect(avisa("APOSTAS", [])).toBe(false);
});
