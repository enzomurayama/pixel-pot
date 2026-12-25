import { describe, expect, it } from "vitest";
import { CATALOGO } from "./aprimoramentos.ts";
import type { Estado, IdJogador } from "./estado.ts";
import { acoesDeAposta } from "./previas.ts";
import {
	aceito,
	agindo,
	ateRodadaReal,
	comprando,
	comSaldos,
	mandar,
	mesaDe,
	ordemDe,
	partidaDe,
	rodadaDe,
	saldoDe,
	semComprar,
	tentar,
	todosConectados,
	vencendo,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

type Lista = [quem: IdJogador, aprimoramento: string, alvo?: IdJogador][];

/** Uma partida de quatro, na fase de compras, com o catálogo inteiro ligado. */
function quatro() {
	const inicio = partidaDe(4, { aprimoramentos: CATALOGO.map(({ id }) => id) });
	const [a, b, c, d] = ordemDe(inicio) as [string, string, string, string];
	return { inicio, a, b, c, d };
}

/** Estes compram, os outros não, e a fase fecha. */
function comprado(inicio: Estado, ...lista: Lista): Estado {
	const comprou = lista.reduce(
		(estado, [quem, id, alvo]) => comprando(estado, quem, id, alvo ?? null),
		inicio,
	);
	const faltam = ordemDe(inicio).filter(
		(id) => !lista.some(([quem]) => quem === id),
	);
	return semComprar(comprou, ...faltam);
}

const mesaPara = (estado: Estado, id: IdJogador) => {
	const { mesa } = visaoDoJogador(estado, id);
	if (mesa === null) {
		throw new Error(`${id} não vê a mesa`);
	}
	return mesa;
};

/** Todos passam, e as compras aparecem. */
const revelada = (estado: Estado) =>
	rodadaDe(estado)
		.participantes.filter(({ saiu }) => !saiu)
		.reduce((atual) => agindo(atual, "PASSAR"), estado);

/** A situação de cada compra na revelação, pelo comprador. */
const situacoes = (estado: Estado) =>
	Object.fromEntries(
		(mesaPara(estado, ordemDe(estado)[0] ?? "").comprasReveladas ?? []).map(
			({ comprador, situacao }) => [comprador, situacao],
		),
	);

const bloqueados = (estado: Estado) =>
	ordemDe(estado).filter((id) => mesaPara(estado, id).aumentoBloqueado);

const efeitos = (estado: Estado) =>
	mesaPara(estado, ordemDe(estado)[0] ?? "").efeitosACumprir;

const eliminar = (estado: Estado, jogador: IdJogador) =>
	aceito(estado, { tipo: "ELIMINAR_JOGADOR", idJogador: "j1", jogador });

describe("EFE-03 e APR-10 bloquear o aumento", () => {
	it("o alvo só passa, cobre ou sai, e até o máximo dos outros", () => {
		const { inicio, a, b } = quatro();
		const estado = comprado(inicio, [b, "cadeado", a]);

		expect(tentar(estado, 10)).toEqual({
			ok: false,
			erro: "AUMENTO_BLOQUEADO",
		});
		expect(tentar(estado, "MAXIMO")).toEqual({
			ok: false,
			erro: "AUMENTO_BLOQUEADO",
		});
		expect(acoesDeAposta(visaoDoJogador(estado, a))).toMatchObject({
			passar: { paga: 0 },
			aumentar: null,
			maximo: null,
		});

		const aumentado = agindo(estado, "PASSAR", "MAXIMO", "SAIR", "SAIR");
		expect(acoesDeAposta(visaoDoJogador(aumentado, a))?.cobrir).toMatchObject({
			novoTotal: rodadaDe(aumentado).teto,
		});
		expect(agindo(aumentado, "COBRIR").fase).toBe("AGUARDANDO_RODADA_REAL");
	});

	it("o aviso é só do alvo, sem dizer quem comprou, e só vale nesta rodada", () => {
		const { inicio, a, b, c, d } = quatro();
		const comprando4 = comprando(inicio, b, "cadeado", a);
		expect(mesaPara(comprando4, a).aumentoBloqueado).toBe(false);

		const estado = semComprar(comprando4, a, c, d);
		expect(bloqueados(estado)).toEqual([a]);
		expect(JSON.stringify(mesaPara(estado, a))).not.toContain("cadeado");
		expect(mesaPara(estado, a).comprasReveladas).toBeNull();

		const proxima = vencendo(ateRodadaReal(estado), a);
		expect(bloqueados(semComprar(proxima, a, b, c, d))).toEqual([]);
	});

	it("APR-02: contra todos os outros, o comprador continua livre", () => {
		const { inicio, a, b, c, d } = quatro();

		expect(bloqueados(comprado(inicio, [b, "cadeado-geral"]))).toEqual([
			a,
			c,
			d,
		]);
	});

	it("APR-17: continua valendo se o comprador sair da rodada", () => {
		const { inicio, a, b } = quatro();
		const estado = agindo(comprado(inicio, [a, "cadeado", b]), "SAIR");

		expect(bloqueados(estado)).toEqual([b]);
		expect(situacoes(revelada(estado))).toEqual({ [a]: "VALE" });
	});
});

describe("EFE-04 escudo", () => {
	it("anula qualquer efeito que inclua o dono, também o físico e o de todos", () => {
		const { inicio, a, b, c, d } = quatro();
		const estado = comprado(
			inicio,
			[a, "escudo"],
			[b, "cadeado", a],
			[c, "carta-aberta", a],
			[d, "gira-a-mesa"],
		);

		expect(bloqueados(estado)).toEqual([]);
		expect(situacoes(revelada(estado))).toEqual({
			[a]: "VALE",
			[b]: "ANULADA",
			[c]: "ANULADA",
			[d]: "VALE",
		});
		expect(efeitos(revelada(estado))).toEqual([
			{
				aprimoramento: "gira-a-mesa",
				compradores: [d],
				alvo: null,
				participantes: [b, c, d],
			},
		]);
	});

	it("contra todos os outros, só tira o dono; se todos têm, o efeito é anulado", () => {
		const { inicio, a, b, c, d } = quatro();
		const um = comprado(inicio, [a, "escudo"], [b, "cadeado-geral"]);
		expect(bloqueados(um)).toEqual([c, d]);

		const todos = comprado(
			inicio,
			[a, "escudo"],
			[b, "cadeado-geral"],
			[c, "espelho"],
			[d, "escudo"],
		);
		expect(bloqueados(todos)).toEqual([]);
		expect(situacoes(revelada(todos))[b]).toBe("ANULADA");
	});

	it("APR-17: continua protegendo quem saiu da rodada", () => {
		const { inicio, a, b, c, d } = quatro();
		const estado = agindo(
			comprado(inicio, [a, "escudo"], [b, "gira-a-mesa"]),
			"SAIR",
		);

		expect(efeitos(revelada(estado))[0]?.participantes).toEqual([b, c, d]);
	});
});

describe("EFE-05 e EFE-09 sabotagem", () => {
	it("anula a compra do alvo, sem devolver o dinheiro, e ele só descobre na revelação", () => {
		const { inicio, a, b, c } = quatro();
		const sabotado = comprado(inicio, [a, "cadeado", c], [b, "sabotagem", a]);
		const livre = comprado(inicio, [a, "cadeado", c], [b, "escudo"]);

		expect(bloqueados(sabotado)).toEqual([]);
		expect(bloqueados(livre)).toEqual([c]);
		// Antes da revelação, a visão do sabotado é a mesma de quem não foi.
		expect(mesaPara(sabotado, a).minhaCompra).toEqual({
			aprimoramento: "cadeado",
			alvo: c,
		});
		expect(mesaPara(sabotado, a)).toEqual({
			...mesaPara(livre, a),
			teto: mesaPara(sabotado, a).teto,
		});
		expect(saldoDe(sabotado, a)).toBe(480);
		expect(situacoes(revelada(sabotado))).toEqual({
			[a]: "SABOTADA",
			[b]: "VALE",
		});
	});

	it("não anula outra sabotagem, e não faz nada contra quem não comprou", () => {
		const { inicio, a, b, c, d } = quatro();
		const estado = comprado(
			inicio,
			[a, "sabotagem", b],
			[b, "sabotagem", a],
			[c, "sabotagem", d],
		);

		expect(situacoes(revelada(estado))).toEqual({
			[a]: "SEM_EFEITO",
			[b]: "SEM_EFEITO",
			[c]: "SEM_EFEITO",
		});
	});

	it("um escudo a anula, e um espelho a devolve sem fazer nada", () => {
		const { inicio, a, b, c, d } = quatro();
		const estado = comprado(
			inicio,
			[a, "escudo"],
			[b, "sabotagem", a],
			[c, "espelho"],
			[d, "sabotagem", c],
		);

		expect(mesaPara(revelada(estado), a).comprasReveladas).toMatchObject([
			{ comprador: a, situacao: "VALE" },
			{ comprador: b, situacao: "ANULADA", atingidos: [] },
			{ comprador: d, situacao: "REFLETIDA", atingidos: [] },
			{ comprador: c, situacao: "VALE" },
		]);
	});
});

describe("EFE-06 e EFE-12 reflexo", () => {
	it("o efeito de um jogador volta para quem o comprou; o de vários só deixa de atingir o dono", () => {
		const { inicio, a, b, c, d } = quatro();
		const estado = comprado(
			inicio,
			[a, "espelho"],
			[b, "cadeado", a],
			[c, "carta-aberta", a],
			[d, "passa-uma"],
		);

		expect(bloqueados(estado)).toEqual([b]);
		expect(situacoes(revelada(estado))).toEqual({
			[a]: "VALE",
			[b]: "REFLETIDA",
			[c]: "REFLETIDA",
			[d]: "VALE",
		});
		expect(efeitos(revelada(estado))).toEqual([
			{
				aprimoramento: "carta-aberta",
				compradores: [c],
				alvo: c,
				participantes: [c],
			},
			{
				aprimoramento: "passa-uma",
				compradores: [d],
				alvo: null,
				participantes: [b, c, d],
			},
		]);
	});

	it("o refletido contra quem já é o alvo do mesmo efeito físico conta uma vez só", () => {
		const { inicio, a, b, c } = quatro();
		const estado = comprado(
			inicio,
			[a, "espelho"],
			[b, "carta-aberta", a],
			[c, "carta-aberta", b],
		);

		expect(efeitos(revelada(estado))).toEqual([
			{
				aprimoramento: "carta-aberta",
				compradores: [b, c],
				alvo: b,
				participantes: [b],
			},
		]);
	});
});

describe("EFE-07 e EFE-11 voto duplo", () => {
	const votar = (estado: Estado, idJogador: IdJogador, sim: boolean) =>
		aceito(estado, {
			tipo: "VOTAR",
			idJogador,
			votacao: rodadaDe(estado).votacao?.id ?? -1,
			sim,
		});
	const abrir = (estado: Estado, idJogador: IdJogador) =>
		aceito(estado, { tipo: "ABRIR_VOTACAO", idJogador });

	/** O primeiro tem a menor pilha: os outros podem abrir a votação. */
	const mesaDeVotacao = () => {
		const { inicio, a, b, c, d } = quatro();
		return { inicio: comSaldos(inicio, 100, 500, 500, 500), a, b, c, d };
	};

	it("a maioria é contada sobre o total de votos possíveis, com o peso 2", () => {
		const { inicio, a, b, c, d } = mesaDeVotacao();
		const com = (lista: Lista) => comprado(inicio, ...lista);
		// 2 + 1 de 5 passa; sem o voto duplo, 2 de 4 não.
		const placar = (estado: Estado) =>
			mesaDe(votar(votar(votar(abrir(estado, b), c, true), d, false), a, false))
				.ultimaVotacao?.resultado;
		expect(placar(com([[b, "voz-dupla"]]))).toBe("PASSOU");
		expect(placar(com([]))).toBe("FALHOU");
		// 1 + 1 de 5: o "não" também pesa.
		expect(placar(com([[d, "voz-dupla"]]))).toBe("FALHOU");
		// Sabotado, vale 1.
		expect(
			placar(
				com([
					[b, "voz-dupla"],
					[d, "sabotagem", b],
				]),
			),
		).toBe("FALHOU");
	});

	it("o peso é fixado na abertura, e quem saiu da rodada vota com 1", () => {
		const { inicio, a, b, c, d } = mesaDeVotacao();
		const estado = comprado(inicio, [a, "voz-dupla"], [c, "voz-dupla"]);
		const semA = abrir(agindo(estado, "SAIR"), d);

		expect(
			rodadaDe(semA).votacao?.eleitores.map(({ id, peso }) => [id, peso]),
		).toEqual(mesaDe(semA).lugares.map(({ id }) => [id, id === c ? 2 : 1]));
		expect(rodadaDe(semA).votacao?.alvo).toBe(b);
	});

	it("EFE-09: a votação não mostra o peso de ninguém", () => {
		const { inicio, a, b, c } = mesaDeVotacao();
		const visoes = [
			comprado(inicio, [c, "voz-dupla"], [b, "escudo"]),
			comprado(inicio, [c, "voz-dupla"], [b, "sabotagem", c]),
		].map((estado) => mesaPara(abrir(estado, b), c).votacao);

		expect(visoes[0]).toEqual(visoes[1]);
		expect(visoes[0]?.alvo).toBe(a);
	});
});

describe("APR-14 compras repetidas", () => {
	it("Dois jogadores compram o mesmo efeito contra o mesmo alvo: vale uma vez, e todos pagam", () => {
		const { inicio, a, b, c, d } = quatro();
		const estado = comprado(
			inicio,
			[a, "carta-aberta", d],
			[b, "carta-aberta", d],
			[c, "gira-a-mesa"],
			[d, "gira-a-mesa"],
		);

		expect([a, b, c, d].map((id) => saldoDe(estado, id))).toEqual([
			475, 475, 460, 460,
		]);
		expect(efeitos(revelada(estado))).toEqual([
			{
				aprimoramento: "gira-a-mesa",
				compradores: [c, d],
				alvo: null,
				participantes: [a, b, c, d],
			},
			{
				aprimoramento: "carta-aberta",
				compradores: [a, b],
				alvo: d,
				participantes: [d],
			},
		]);
	});

	it("o mesmo aprimoramento para o próprio comprador não é repetido", () => {
		const { inicio, a, b } = quatro();
		const estado = comprado(
			inicio,
			[a, "descarte-e-compra"],
			[b, "descarte-e-compra"],
		);

		expect(
			efeitos(revelada(estado)).map(({ participantes }) => participantes),
		).toEqual([[a], [b]]);
	});
});

describe("APR-16 e APR-17 quem sai da rodada", () => {
	it("o alvo que saiu não cumpre o efeito físico, que fica fora da lista; o de todos o inclui", () => {
		const { inicio, a, b, c, d } = quatro();
		const estado = revelada(
			agindo(
				comprado(inicio, [b, "carta-aberta", a], [c, "rodada-de-compra"]),
				"SAIR",
			),
		);

		expect(situacoes(estado)).toEqual({ [b]: "SEM_EFEITO", [c]: "VALE" });
		expect(efeitos(estado)).toEqual([
			{
				aprimoramento: "rodada-de-compra",
				compradores: [c],
				alvo: null,
				participantes: [a, b, c, d],
			},
		]);
	});

	it("o efeito para o próprio comprador deixa de valer se ele sair; o contra os outros, não", () => {
		const { inicio, a, b, c, d } = quatro();
		const estado = revelada(
			agindo(
				comprado(
					inicio,
					[a, "descarte-e-compra"],
					[b, "carta-aberta", d],
					[c, "seguro"],
				),
				"SAIR",
				"SAIR",
			),
		);

		expect(situacoes(estado)).toEqual({
			[a]: "SEM_EFEITO",
			[b]: "VALE",
			[c]: "VALE",
		});
	});

	it("eliminado antes da rodada real, sai até dos efeitos de todos; depois que ela começa, eles já foram cumpridos", () => {
		const { inicio, a, b, c, d } = quatro();
		const estado = revelada(
			comprado(inicio, [b, "carta-aberta", a], [c, "passa-uma"]),
		);
		const antes = eliminar(estado, a);
		const depois = eliminar(ateRodadaReal(estado), a);

		expect(situacoes(antes)).toEqual({ [b]: "SEM_EFEITO", [c]: "VALE" });
		expect(efeitos(antes)[0]?.participantes).toEqual([b, c, d]);
		expect(situacoes(depois)).toEqual({ [b]: "VALE", [c]: "VALE" });
		// E o que valia quando ela começou fica como estava.
		expect(situacoes(ateRodadaReal(antes))[b]).toBe("SEM_EFEITO");
	});

	it("eliminado na própria fase de compras, o alvo não é atingido", () => {
		const { inicio, a, b, c, d } = quatro();
		const estado = semComprar(
			eliminar(comprando(inicio, b, "cadeado", a), a),
			c,
			d,
		);

		expect(situacoes(revelada(estado))).toEqual({ [b]: "SEM_EFEITO" });
	});
});

describe("APR-11 as compras no resultado da rodada", () => {
	const doResultado = (estado: Estado) =>
		mesaDe(estado).ultimaRodada?.compras.map(({ comprador, situacao }) => [
			comprador,
			situacao,
		]);

	it("trazem o que aconteceu com cada uma, com os efeitos físicos já cumpridos", () => {
		const { inicio, a, b, c } = quatro();
		const estado = ateRodadaReal(
			comprado(inicio, [a, "carta-aberta", b], [c, "sabotagem", b]),
		);

		expect(doResultado(vencendo(estado, a))).toEqual([
			[c, "SEM_EFEITO"],
			[a, "VALE"],
		]);
	});

	it("sem rodada real, nenhum efeito físico foi cumprido", () => {
		const { inicio, a, b, d } = quatro();
		const estado = comprado(inicio, [a, "cadeado", b], [d, "gira-a-mesa"]);

		expect(doResultado(agindo(estado, "SAIR", "SAIR", "SAIR"))).toEqual([
			[a, "VALE"],
			[d, "SEM_EFEITO"],
		]);
	});

	it("também são resolvidas se a rodada acaba na própria fase de compras", () => {
		const { inicio, a, b, c } = quatro();
		const estado = comprando(
			comprando(inicio, a, "escudo"),
			b,
			"carta-aberta",
			a,
		);
		const fim = aceito(estado, {
			tipo: "DECLARAR_VENCEDOR_PARTIDA",
			idJogador: "j1",
			jogador: c,
		});

		expect(doResultado(fim)).toEqual([
			[a, "VALE"],
			[b, "ANULADA"],
		]);
	});
});

it("CONF-04: o comando de aumentar feito com a tela de antes do bloqueio é recusado", () => {
	const { inicio, a, b } = quatro();
	const estado = comprado(inicio, [b, "cadeado", a]);

	expect(
		mandar(
			estado,
			{ tipo: "AUMENTAR", idJogador: a, novoTotal: 20 },
			todosConectados(estado),
		),
	).toEqual({ ok: false, erro: "AUMENTO_BLOQUEADO" });
});
