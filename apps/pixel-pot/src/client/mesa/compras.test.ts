import type { VisaoMesa } from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import {
	comprasSecretas,
	foraDaLista,
	minhaEscolha,
	nomeDoAprimoramento,
	quemContraQuem,
	quemFalta,
} from "./compras.ts";

const configuracao = {
	valorMinimo: 10,
	saldoInicial: 500,
	tempoTurno: 60,
	custoVotacao: 5,
	aprimoramentos: ["seguro", "carta-aberta"],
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

	it("APR-15: os banners levam os efeitos físicos que valem, e a outra lista, o resto", () => {
		const compra = (aprimoramento: string, atingidos: string[]) => ({
			comprador: "ana",
			aprimoramento,
			alvo: null,
			situacao: atingidos.length > 0 ? ("VALE" as const) : ("ANULADA" as const),
			atingidos,
		});
		expect(
			foraDaLista([
				compra("seguro", ["ana"]),
				compra("carta-aberta", []),
				compra("gira-a-mesa", ["ana", "beto"]),
			]).map(({ aprimoramento }) => nomeDoAprimoramento(aprimoramento)),
		).toEqual(["Seguro", "Carta aberta"]);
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
