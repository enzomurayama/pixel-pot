import {
	CONFIGURACAO_PADRAO,
	type ComandoCliente,
	type MensagemServidor,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import type { ComandoPendente } from "../sala/estado.ts";
import { sonsDaMensagem } from "./quais.ts";

type Situacao = "ATIVO" | "SAIU" | "ELIMINADO";
type Lugar = { aposta?: number; situacao?: Situacao };

/** A mesa de Ana, Beto e Caio, com o que muda em cada um. */
function mesa({
	ana,
	beto,
	caio,
	...campos
}: Partial<VisaoMesa> & Partial<Record<"ana" | "beto" | "caio", Lugar>> = {}) {
	return {
		partida: 1,
		rodada: 2,
		lugares: Object.entries({ ana, beto, caio }).map(([id, lugar]) => ({
			id,
			saldo: 100,
			aposta: 0,
			situacao: "ATIVO",
			...lugar,
		})),
		compras: null,
		minhaCompra: null,
		comprasReveladas: null,
		efeitosACumprir: [],
		vez: null,
		votacao: null,
		ultimaRodada: null,
		...campos,
	} as unknown as VisaoMesa;
}

/** O que a Ana, o Beto (de quem é o aparelho) ou outro vê. */
function visao(
	naMesa: VisaoMesa | null,
	campos: Partial<VisaoJogador> = {},
): VisaoJogador {
	return {
		idSala: "s",
		versao: 1,
		fase: "APOSTAS",
		eu: "beto",
		idLider: "ana",
		podeAssumirLideranca: false,
		jogadores: [],
		configuracao: CONFIGURACAO_PADRAO,
		mesa: naMesa,
		...campos,
	};
}

const pediu = (comando: ComandoCliente): ComandoPendente => ({
	tipo: "COMANDO",
	idComando: "c1",
	versao: 1,
	comando,
});

function sons(
	antes: VisaoJogador | null,
	depois: VisaoJogador,
	comando?: ComandoCliente,
) {
	return sonsDaMensagem(
		{ visao: antes, pendente: comando ? pediu(comando) : null },
		{ tipo: "VISAO", visao: depois, agora: 0 },
	);
}

const rodada = (
	numero: number,
	tipo: "VITORIA" | "ANULADA" | "VITORIA_AUTOMATICA" = "VITORIA",
) => ({ numero, tipo }) as VisaoMesa["ultimaRodada"];

describe("VIS-04 os sons de quem agiu", () => {
	const minhaVez = visao(mesa({ vez: "beto" }));

	it("cobrir, aumentar e ir ao máximo tocam a aposta, só em quem apostou", () => {
		const depois = mesa({ vez: "caio", beto: { aposta: 20 } });
		for (const comando of [
			{ tipo: "COBRIR" },
			{ tipo: "AUMENTAR", novoTotal: 20 },
			{ tipo: "MAXIMO" },
		] as const) {
			expect(sons(minhaVez, visao(depois), comando)).toEqual(["aposta"]);
		}
		expect(sons(minhaVez, visao(depois, { eu: "ana" }))).toEqual([]);
	});

	it("passar e sair tocam quando a mesa mostra", () => {
		expect(
			sons(minhaVez, visao(mesa({ vez: "caio" })), { tipo: "PASSAR" }),
		).toEqual(["passar"]);
		const saiu = mesa({ vez: "caio", beto: { situacao: "SAIU" } });
		expect(sons(minhaVez, visao(saiu), { tipo: "SAIR" })).toEqual(["sair"]);
	});

	it("INA-01: quando o tempo acaba e o app age pela pessoa, não toca", () => {
		const saiu = mesa({ vez: "caio", beto: { situacao: "SAIU" } });
		expect(sons(minhaVez, visao(saiu))).toEqual([]);
	});

	it("CONF-04: se outro comando passou na frente, a ação não toca", () => {
		const igual = visao(mesa({ vez: "beto" }), { versao: 2 });
		expect(sons(minhaVez, igual, { tipo: "COBRIR" })).toEqual([]);
		expect(sons(minhaVez, igual, { tipo: "PASSAR" })).toEqual([]);
	});

	it("APO-09: sair e deixar um só toca a saída e o fim da rodada", () => {
		const outra = mesa({
			rodada: 3,
			ultimaRodada: rodada(2, "VITORIA_AUTOMATICA"),
		});
		expect(sons(minhaVez, visao(outra), { tipo: "SAIR" })).toEqual([
			"sair",
			"vitoria-rodada",
		]);
		// A saída que acaba a partida: a rodada continua a mesma.
		const fim = visao(mesa({ ultimaRodada: rodada(2, "VITORIA_AUTOMATICA") }), {
			fase: "FIM",
		});
		expect(sons(minhaVez, fim, { tipo: "SAIR" })).toEqual([
			"sair",
			"vitoria-partida",
		]);
		// O líder anulou a rodada antes de a saída chegar.
		const anulada = mesa({ rodada: 3, ultimaRodada: rodada(2, "ANULADA") });
		expect(sons(minhaVez, visao(anulada), { tipo: "SAIR" })).toEqual([]);
	});

	it("comprar toca só com a compra feita", () => {
		const minhaCompra = { aprimoramento: "seguro" } as VisaoMesa["minhaCompra"];
		const comando = { tipo: "COMPRAR", compras: 1, aprimoramento: "seguro" };
		const pedido = comando as ComandoCliente;
		expect(sons(visao(mesa()), visao(mesa({ minhaCompra })), pedido)).toEqual([
			"compra",
		]);
		expect(sons(visao(mesa()), visao(mesa()), pedido)).toEqual([]);
	});

	it("o erro toca só na resposta ao comando desta pessoa", () => {
		const erro = (idComando: string | null): MensagemServidor => ({
			tipo: "ERRO",
			idComando,
			erro: "ACAO_INDISPONIVEL",
		});
		const antes = { visao: minhaVez, pendente: pediu({ tipo: "PASSAR" }) };
		expect(sonsDaMensagem(antes, erro("c1"))).toEqual(["erro"]);
		expect(sonsDaMensagem(antes, erro("outro"))).toEqual([]);
		expect(sonsDaMensagem({ ...antes, pendente: null }, erro(null))).toEqual(
			[],
		);
	});

	it("LID-01: o líder eliminado não ouve os próprios erros", () => {
		const eliminado = visao(mesa({ beto: { situacao: "ELIMINADO" } }));
		const pendente = pediu({ tipo: "ANULAR_RODADA" });
		expect(
			sonsDaMensagem(
				{ visao: eliminado, pendente },
				{ tipo: "ERRO", idComando: "c1", erro: "ACAO_INDISPONIVEL" },
			),
		).toEqual([]);
	});
});

describe("VIS-04 os sons da mesa", () => {
	/** O que toca em quem joga e em quem foi eliminado. */
	const emTodos = (antes: VisaoMesa, depois: VisaoMesa, fase = "APOSTAS") =>
		["beto", "ana"].map((eu) =>
			sons(
				visao(antes, { eu }),
				visao(depois, { eu, fase: fase as VisaoJogador["fase"] }),
			),
		);
	const fora = { ana: { situacao: "ELIMINADO" } } as const;

	it("a votação toca em todos quando abre, e não enquanto corre", () => {
		const aberta = mesa({ ...fora, votacao: { id: 1 } as never });
		expect(emTodos(mesa(fora), aberta)).toEqual([["votacao"], ["votacao"]]);
		expect(emTodos(aberta, aberta)).toEqual([[], []]);
	});

	it("APR-15: a revelação toca uma vez, e o efeito, se há algo a cumprir", () => {
		const comprasReveladas = [{}] as VisaoMesa["comprasReveladas"];
		const semEfeito = mesa({ ...fora, comprasReveladas });
		const comEfeito = mesa({
			...fora,
			comprasReveladas,
			efeitosACumprir: [{}] as VisaoMesa["efeitosACumprir"],
		});
		expect(emTodos(mesa(fora), semEfeito)[1]).toEqual(["revelacao"]);
		expect(emTodos(mesa(fora), comEfeito)).toEqual([
			["revelacao", "efeito"],
			["revelacao", "efeito"],
		]);
		expect(emTodos(comEfeito, comEfeito)).toEqual([[], []]);
		// Ninguém comprou.
		expect(
			emTodos(mesa(fora), mesa({ ...fora, comprasReveladas: [] })),
		).toEqual([[], []]);
	});

	it("o fim da rodada toca em todos, e a anulada não", () => {
		const fim = (tipo: "VITORIA" | "ANULADA") =>
			mesa({ ...fora, rodada: 3, ultimaRodada: rodada(2, tipo) });
		expect(emTodos(mesa(fora), fim("VITORIA"))).toEqual([
			["vitoria-rodada"],
			["vitoria-rodada"],
		]);
		expect(emTodos(mesa(fora), fim("ANULADA"))).toEqual([[], []]);
	});

	it("ELI-01: a eliminação vem antes, e o fim da partida toca só o dele", () => {
		const caiu = { ...fora, caio: { situacao: "ELIMINADO" } } as const;
		const depois = mesa({ ...caiu, ultimaRodada: rodada(2) });
		expect(emTodos(mesa(fora), depois)[1]).toEqual([
			"eliminacao",
			"vitoria-rodada",
		]);
		expect(emTodos(mesa(fora), depois, "FIM")).toEqual([
			["eliminacao", "vitoria-partida"],
			["eliminacao", "vitoria-partida"],
		]);
	});

	it("quem recarrega não ouve o que já passou, nem quem começa outra partida", () => {
		const fim = visao(mesa({ ...fora, ultimaRodada: rodada(2) }));
		expect(sons(null, fim)).toEqual([]);
		expect(sons(fim, visao(mesa({ partida: 2, rodada: 1 })))).toEqual([]);
	});
});

describe("VIS-04 o som da vez", () => {
	const doBeto = visao(mesa({ vez: "beto" }));

	it("toca quando a vez chega, só em quem ela é", () => {
		expect(sons(visao(mesa({ vez: "ana" })), doBeto)).toEqual(["sua-vez"]);
		expect(
			sons(visao(mesa({ vez: "caio" })), visao(mesa({ vez: "ana" }))),
		).toEqual([]);
		// A partida começou, e ela é a primeira.
		expect(sons(visao(null, { fase: "LOBBY" }), doBeto)).toEqual(["sua-vez"]);
	});

	it("INA-02: não repete quando a votação acaba e o turno continua", () => {
		expect(
			sons(visao(mesa({ vez: "beto", votacao: { id: 1 } as never })), doBeto),
		).toEqual([]);
	});

	it("toca de novo se ela também começa a rodada seguinte", () => {
		const seguinte = mesa({ rodada: 3, vez: "beto", ultimaRodada: rodada(2) });
		expect(sons(doBeto, visao(seguinte))).toEqual([
			"vitoria-rodada",
			"sua-vez",
		]);
	});
});
