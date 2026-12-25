import { describe, expect, it } from "vitest";
import type { Estado } from "./estado.ts";
import { fecharRodada } from "./liquidacao.ts";
import {
	acoesDeAposta,
	previaAnularRodada,
	previaDeclararVencedores,
} from "./previas.ts";
import {
	aceito,
	agindo,
	ateRodadaReal,
	configuracao,
	mandar,
	mesaDe,
	ordemDe,
	partidaDe,
	rodadaCom,
	rodadaDe,
	saldoDe,
	vencendo,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const lider = "j1";
const iniciar = { tipo: "INICIAR_RODADA_REAL", idJogador: lider } as const;
const anular = { tipo: "ANULAR_RODADA", idJogador: lider } as const;
const nova = { tipo: "NOVA_PARTIDA", idJogador: lider } as const;
const declarar = (...vencedores: string[]) =>
	({ tipo: "DECLARAR_VENCEDORES", idJogador: lider, vencedores }) as const;

/** Os ids da ordem de ação, com nomes curtos para os exemplos. */
function assentos(estado: Estado) {
	const [a = "", b = "", c = "", d = ""] = ordemDe(estado);
	return { a, b, c, d };
}

const eliminados = (estado: Estado) =>
	mesaDe(estado)
		.lugares.filter(({ eliminado }) => eliminado)
		.map(({ id }) => id);

describe("VEN-01 o líder inicia a rodada real", () => {
	it("depois que a fase de apostas fecha", () => {
		const fechada = agindo(partidaDe(2), "PASSAR", "PASSAR");

		expect(aceito(fechada, iniciar).fase).toBe("RODADA_REAL");
	});

	it("não antes, e só o líder", () => {
		const fechada = agindo(partidaDe(2), "PASSAR", "PASSAR");

		expect(mandar(partidaDe(2), iniciar)).toEqual({
			ok: false,
			erro: "FORA_DA_FASE",
		});
		expect(mandar(fechada, { ...iniciar, idJogador: "j2" })).toEqual({
			ok: false,
			erro: "SO_O_LIDER",
		});
	});
});

describe("VEN-02 o vencedor leva o pote", () => {
	it("o líder declara, o vencedor recebe tudo e a próxima rodada começa", () => {
		const estado = ateRodadaReal(agindo(partidaDe(3), 100, "COBRIR", "COBRIR"));
		const { a, b, c } = assentos(estado);

		const depois = vencendo(estado, b);

		// O pote é de 330; todos já pagaram o ante da rodada 2.
		expect(depois.fase).toBe("APOSTAS");
		expect(rodadaDe(depois).numero).toBe(2);
		expect(saldoDe(depois, a)).toBe(500 - 110 - 10);
		expect(saldoDe(depois, b)).toBe(500 - 110 + 330 - 10);
		expect(saldoDe(depois, c)).toBe(500 - 110 - 10);
		expect(mesaDe(depois).ultimaRodada).toEqual({
			numero: 1,
			tipo: "VITORIA",
			recebidos: [{ id: b, valor: 330 }],
			seguros: [],
			bonus: [],
			eliminados: [],
			compras: [],
		});
	});

	it("só o líder declara, e só na rodada real", () => {
		const fechada = agindo(partidaDe(2), "PASSAR", "PASSAR");
		const real = aceito(fechada, iniciar);

		expect(mandar(fechada, declarar("j1"))).toEqual({
			ok: false,
			erro: "FORA_DA_FASE",
		});
		expect(mandar(real, { ...declarar("j2"), idJogador: "j2" })).toEqual({
			ok: false,
			erro: "SO_O_LIDER",
		});
	});
});

describe("VEN-03 só vence quem continua na rodada", () => {
	it("vencedor declarado era alguém que saiu: o servidor recusa", () => {
		const estado = ateRodadaReal(agindo(partidaDe(3), "SAIR"));
		const { a, b } = assentos(estado);

		for (const invalidos of [[a], [a, b], [], [b, b], ["ninguém"]]) {
			expect(mandar(estado, declarar(...invalidos))).toEqual({
				ok: false,
				erro: "VENCEDOR_INVALIDO",
			});
		}
	});
});

describe("VEN-04 empate", () => {
	it("o pote é dividido, e a sobra vai para o primeiro na ordem de ação", () => {
		const estado = ateRodadaReal(
			agindo(partidaDe(4), "SAIR", 21, "COBRIR", "COBRIR"),
		);
		const { b, c, d } = assentos(estado);

		// O pote é de 40 + 63 = 103. A ordem em que o líder marca não importa.
		const depois = vencendo(estado, d, b, c);

		expect(mesaDe(depois).ultimaRodada).toMatchObject({
			tipo: "EMPATE",
			recebidos: [
				{ id: b, valor: 35 },
				{ id: c, valor: 34 },
				{ id: d, valor: 34 },
			],
		});
	});
});

describe("VEN-06 anular a rodada", () => {
	it("rodada real sem vencedor válido: cada um recebe de volta o ante e as apostas", () => {
		const estado = ateRodadaReal(
			agindo(partidaDe(3), 50, "SAIR", 100, "COBRIR"),
		);
		const { a, b, c } = assentos(estado);

		const depois = aceito(estado, anular);

		// Todos voltam a 500 e pagam o ante da rodada 2.
		expect([a, b, c].map((id) => saldoDe(depois, id))).toEqual([490, 490, 490]);
		expect(mesaDe(depois).ultimaRodada).toEqual({
			numero: 1,
			tipo: "ANULADA",
			recebidos: [
				{ id: a, valor: 110 },
				{ id: b, valor: 10 },
				{ id: c, valor: 110 },
			],
			seguros: [],
			bonus: [],
			eliminados: [],
			compras: [],
		});
		expect(ordemDe(depois)).toEqual([b, c, a]);
	});

	it("só o líder anula, e só na rodada real", () => {
		expect(mandar(partidaDe(2), anular)).toEqual({
			ok: false,
			erro: "FORA_DA_FASE",
		});
		expect(
			mandar(ateRodadaReal(partidaDe(2)), { ...anular, idJogador: "j2" }),
		).toEqual({ ok: false, erro: "SO_O_LIDER" });
	});
});

describe("APO-09 vitória automática", () => {
	it("todos saem menos um: ele leva o pote e não há rodada real", () => {
		const estado = agindo(partidaDe(3), "SAIR", 40);
		const { b, c } = assentos(estado);

		const depois = agindo(estado, "SAIR");

		expect(depois.fase).toBe("APOSTAS");
		expect(rodadaDe(depois).numero).toBe(2);
		expect(mesaDe(depois).ultimaRodada).toEqual({
			numero: 1,
			tipo: "VITORIA_AUTOMATICA",
			recebidos: [{ id: b, valor: 70 }],
			seguros: [],
			bonus: [],
			eliminados: [],
			compras: [],
		});
		expect(saldoDe(depois, b)).toBe(500 - 50 + 70 - 10);
		expect(saldoDe(depois, c)).toBe(500 - 10 - 10);
	});
});

describe("ORD-02 a ordem avança no sentido horário", () => {
	it("a cada fim de rodada, o segundo passa a ser o primeiro", () => {
		const primeira = partidaDe(3);
		const { a, b, c } = assentos(primeira);

		const segunda = vencendo(ateRodadaReal(primeira), a);
		const terceira = vencendo(ateRodadaReal(segunda), a);

		expect(ordemDe(segunda)).toEqual([b, c, a]);
		expect(rodadaDe(segunda).vez).toBe(b);
		expect(ordemDe(terceira)).toEqual([c, a, b]);
		// Os lugares da mesa continuam os do sorteio (ORD-01).
		expect(mesaDe(terceira).lugares.map(({ id }) => id)).toEqual([a, b, c]);
	});
});

describe("ORD-04 os eliminados saem da ordem", () => {
	it("se quem abriu a rodada é eliminado, a próxima começa no seguinte, sem pular ninguém", () => {
		const estado = ateRodadaReal(rodadaCom(10, 500, 500, 500));
		const { a, b, c, d } = assentos(estado);

		const depois = vencendo(estado, c);

		expect(eliminados(depois)).toEqual([a]);
		expect(ordemDe(depois)).toEqual([b, c, d]);
	});

	it("se o seguinte é eliminado, a próxima começa em quem vem depois dele", () => {
		const estado = ateRodadaReal(rodadaCom(500, 10, 500, 500));
		const { a, c, d } = assentos(estado);

		expect(ordemDe(vencendo(estado, a))).toEqual([c, d, a]);
	});
});

describe("ELI-01 eliminação por saldo abaixo do mínimo", () => {
	it("jogador sem saldo para o mínimo é eliminado na liquidação, e o que sobra fica com ele", () => {
		const estado = ateRodadaReal(rodadaCom(500, 19, 500));
		const { a, b } = assentos(estado);

		const depois = vencendo(estado, a);

		expect(mesaDe(depois).ultimaRodada?.eliminados).toEqual([b]);
		expect(eliminados(depois)).toEqual([b]);
		expect(saldoDe(depois, b)).toBe(9);
		expect(rodadaDe(depois).participantes).toHaveLength(2);
	});

	it("quem fica com exatamente o mínimo continua e paga o ante", () => {
		const estado = ateRodadaReal(rodadaCom(500, 20, 500));
		const { a, b } = assentos(estado);

		const depois = vencendo(estado, a);

		expect(eliminados(depois)).toEqual([]);
		expect(saldoDe(depois, b)).toBe(0);
	});

	it("partida que nunca termina: quem só sai paga o ante a cada rodada, até acabar", () => {
		// 50 por jogador: com o ante de 10, quem só sai paga 5 rodadas.
		let estado = rodadaCom(50, 50);
		const { a: desiste, b } = assentos(estado);
		for (let i = 0; i < 20 && estado.fase === "APOSTAS"; i++) {
			estado = agindo(estado, rodadaDe(estado).vez === b ? "PASSAR" : "SAIR");
		}

		expect(estado.fase).toBe("FIM");
		expect(mesaDe(estado)).toMatchObject({
			vencedores: [b],
			ultimaRodada: { numero: 5, tipo: "VITORIA_AUTOMATICA" },
		});
		expect(saldoDe(estado, desiste)).toBe(0);
	});

	it("quando sobra um só, ele vence a partida", () => {
		const estado = ateRodadaReal(rodadaCom(15, 500));
		const { a, b } = assentos(estado);

		const depois = vencendo(estado, b);

		expect(depois.fase).toBe("FIM");
		expect(mesaDe(depois)).toMatchObject({ rodada: null, vencedores: [b] });
		expect(eliminados(depois)).toEqual([a]);
		// No FIM não há ante: todo o dinheiro está nos saldos.
		expect(saldoDe(depois, b)).toBe(510);
		expect(saldoDe(depois, a)).toBe(5);
	});
});

describe("ELI-02 a eliminação só é verificada na liquidação", () => {
	it("quem aposta tudo continua na rodada com saldo 0 e, se vence, na partida", () => {
		const apostando = agindo(rodadaCom(100, 500), "MAXIMO");
		const { a } = assentos(apostando);
		expect(saldoDe(apostando, a)).toBe(0);
		expect(eliminados(apostando)).toEqual([]);

		const depois = vencendo(ateRodadaReal(agindo(apostando, "COBRIR")), a);

		expect(eliminados(depois)).toEqual([]);
		expect(saldoDe(depois, a)).toBe(190);
	});
});

describe("APR-13 ordem fixa da liquidação, passos 2, 4 e 5", () => {
	it("paga o pote antes de eliminar, e só depois avança a ordem", () => {
		const estado = ateRodadaReal(rodadaCom(10, 15, 500));
		const { a, b, c } = assentos(estado);

		// Os dois estão abaixo do mínimo; o pote salva o vencedor.
		const depois = vencendo(estado, a);

		expect(eliminados(depois)).toEqual([b]);
		expect(ordemDe(depois)).toEqual([c, a]);
	});
});

describe("ELI-05 e LID-01 depois de eliminado", () => {
	/** Uma rodada em que j1 e mais um acabam eliminados, com 4 na mesa. */
	function comEliminado(id: string) {
		const inicio = partidaDe(4);
		const saldos = ordemDe(inicio).map((quem) => (quem === id ? 10 : 500));
		const outro = ordemDe(inicio).find((quem) => quem !== id) ?? "";
		return vencendo(ateRodadaReal(rodadaCom(...saldos)), outro);
	}

	it("ELI-05: o eliminado vira espectador, vê a mesa e não tem comandos", () => {
		const estado = comEliminado("j2");
		const visao = visaoDoJogador(estado, "j2");

		expect(visao.eu).toBe("j2");
		expect(visao.mesa?.lugares.find(({ id }) => id === "j2")).toEqual({
			id: "j2",
			saldo: 0,
			aposta: 0,
			situacao: "ELIMINADO",
		});
		expect(ordemDe(estado)).not.toContain("j2");
		expect(acoesDeAposta(visao)).toBeNull();
		for (const tipo of ["PASSAR", "SAIR", "MAXIMO"] as const) {
			expect(mandar(estado, { tipo, idJogador: "j2" }).ok).toBe(false);
		}
		expect(mandar(estado, { ...iniciar, idJogador: "j2" }).ok).toBe(false);
	});

	it("LID-01: líder eliminado continua líder, com os controles, sem apostar", () => {
		const estado = comEliminado("j1");
		expect(estado.idLider).toBe("j1");
		expect(mandar(estado, { tipo: "PASSAR", idJogador: "j1" }).ok).toBe(false);

		const real = ateRodadaReal(estado);
		const { a } = assentos(real);

		expect(mandar(real, declarar("j1"))).toEqual({
			ok: false,
			erro: "VENCEDOR_INVALIDO",
		});
		expect(rodadaDe(vencendo(real, a)).numero).toBe(3);
	});
});

describe("ELI-08 ninguém sobra", () => {
	/** Sem compras (E-28), só um estado montado à mão chega aqui. */
	function semPote(...saldos: number[]): Estado {
		const estado = ateRodadaReal(rodadaCom(...saldos.map((s) => s + 10)));
		const rodada = rodadaDe(estado);
		return {
			...estado,
			mesa: {
				...mesaDe(estado),
				rodada: {
					...rodada,
					participantes: rodada.participantes.map((p) => ({ ...p, ante: 0 })),
				},
			},
		};
	}

	it("todos ficam abaixo do mínimo na mesma liquidação: vence o maior saldo", () => {
		const estado = semPote(3, 7, 5);
		const { a, b, c } = assentos(estado);

		const depois = aceito(estado, anular);

		expect(depois.fase).toBe("FIM");
		expect(mesaDe(depois).vencedores).toEqual([b]);
		expect(eliminados(depois).sort()).toEqual([a, c].sort());
	});

	it("o empate divide a vitória da partida", () => {
		const estado = semPote(7, 3, 7);
		const { a, b, c } = assentos(estado);

		const depois = aceito(estado, anular);

		expect(mesaDe(depois).vencedores).toEqual([a, c]);
		expect(eliminados(depois)).toEqual([b]);
	});

	it("quem já tinha sido eliminado não vence, mesmo com mais saldo", () => {
		const { vencedores } = fecharRodada(
			{
				lugares: [
					{ id: "a", saldo: 9, eliminado: true },
					{ id: "b", saldo: 4, eliminado: false },
					{ id: "c", saldo: 2, eliminado: false },
				],
				ordem: ["b", "c"],
				valorMinimo: 10,
			},
			{ recebidos: [], seguros: [], bonus: [] },
		);

		expect(vencedores).toEqual(["b"]);
	});
});

describe("SALA-14 nova partida na mesma sala", () => {
	const fim = () => {
		const estado = ateRodadaReal(rodadaCom(15, 500));
		return vencendo(estado, assentos(estado).b);
	};

	it("o grupo quer jogar de novo: volta ao lobby com os jogadores, o líder e a configuração", () => {
		const acabou = fim();

		const lobby = aceito(acabou, nova);

		expect(lobby).toMatchObject({
			fase: "LOBBY",
			mesa: null,
			idLider: acabou.idLider,
			jogadores: acabou.jogadores,
			configuracao: acabou.configuracao,
			partida: 1,
		});
	});

	it("novos jogadores entram, a configuração pode mudar e todos voltam ao saldo inicial", () => {
		let estado = aceito(fim(), nova);
		estado = aceito(estado, {
			tipo: "ENTRAR",
			idJogador: "j3",
			apelido: "Zé",
		});
		estado = aceito(estado, {
			tipo: "CONFIGURAR_SALA",
			idJogador: "j1",
			configuracao: { ...configuracao, saldoInicial: 300 },
		});
		estado = aceito(estado, { tipo: "COMECAR_JOGO", idJogador: "j1" });

		expect(estado.partida).toBe(2);
		expect(rodadaDe(estado).numero).toBe(1);
		// As duas partidas têm uma rodada 1: a visão diz de qual delas é.
		expect(visaoDoJogador(estado, "j1").mesa).toMatchObject({
			partida: 2,
			rodada: 1,
		});
		expect(mesaDe(estado).ultimaRodada).toBeNull();
		expect(mesaDe(estado).lugares).toHaveLength(3);
		for (const lugar of mesaDe(estado).lugares) {
			expect(lugar).toMatchObject({ saldo: 290, eliminado: false });
		}
	});

	it("só o líder, e só no FIM", () => {
		expect(mandar(fim(), { ...nova, idJogador: "j2" })).toEqual({
			ok: false,
			erro: "SO_O_LIDER",
		});
		expect(mandar(partidaDe(2), nova)).toEqual({
			ok: false,
			erro: "FORA_DA_FASE",
		});
	});
});

describe("ARQ-07 a visão no FIM", () => {
	it("traz os vencedores da partida, o resultado e os saldos, sem rodada", () => {
		const estado = ateRodadaReal(rodadaCom(15, 500));
		const { a, b } = assentos(estado);

		const { fase, mesa } = visaoDoJogador(vencendo(estado, b), "j1");

		expect(fase).toBe("FIM");
		expect(mesa).toEqual({
			partida: 1,
			rodada: 1,
			lugares: [
				{ id: a, saldo: 5, aposta: 0, situacao: "ELIMINADO" },
				{ id: b, saldo: 510, aposta: 0, situacao: "ATIVO" },
			],
			ordem: [],
			pote: 0,
			compras: null,
			minhaCompra: null,
			comprasReveladas: null,
			efeitosACumprir: [],
			aumentoBloqueado: false,
			vez: null,
			prazo: null,
			votacao: null,
			votacaoFeita: false,
			ultimaVotacao: null,
			teto: 0,
			maiorAposta: 0,
			historico: [expect.objectContaining({ numero: 1, tipo: "VITORIA" })],
			ultimaRodada: {
				numero: 1,
				tipo: "VITORIA",
				recebidos: [{ id: b, valor: 20 }],
				seguros: [],
				bonus: [],
				eliminados: [a],
				compras: [],
			},
			vencedores: [b],
			removidos: [],
		});
	});
});

describe("CONF-03 pré-visualização da liquidação", () => {
	it("dá o que cada um recebe, o saldo depois e quem sai da partida", () => {
		const estado = ateRodadaReal(rodadaCom(500, 15, 300));
		const { a, b, c } = assentos(estado);
		const visao = visaoDoJogador(estado, lider);

		// Depois do comando, a rodada 2 já cobrou o ante de quem continua.
		expect(previaDeclararVencedores(visao, [a])).toEqual([
			{ id: a, recebe: 30, saldo: 510, eliminado: false, vence: false },
			{ id: b, recebe: 0, saldo: 5, eliminado: true, vence: false },
			{ id: c, recebe: 0, saldo: 280, eliminado: false, vence: false },
		]);
		expect(previaAnularRodada(visao)).toEqual([
			{ id: a, recebe: 10, saldo: 490, eliminado: false, vence: false },
			{ id: b, recebe: 10, saldo: 5, eliminado: false, vence: false },
			{ id: c, recebe: 10, saldo: 290, eliminado: false, vence: false },
		]);
	});

	it("ELI-01 e ELI-08: diz quem vence a partida, se ela acaba", () => {
		const vencem = (saldos: ReturnType<typeof previaAnularRodada>) =>
			saldos.filter(({ vence }) => vence).map(({ id }) => id);

		const dois = ateRodadaReal(rodadaCom(15, 15));
		const { a, b } = assentos(dois);
		const visao = visaoDoJogador(dois, lider);
		expect(vencem(previaDeclararVencedores(visao, [a]))).toEqual([a]);
		expect(vencem(previaAnularRodada(visao))).toEqual([]);

		// As apostas voltam, mas ninguém fica com o mínimo: a vitória se divide.
		const { mesa } = visao;
		const semSaldo = {
			...visao,
			configuracao: { ...visao.configuracao, valorMinimo: 100 },
			mesa: mesa && {
				...mesa,
				lugares: mesa.lugares.map((lugar) => ({ ...lugar, saldo: -20 })),
			},
		};
		expect(vencem(previaAnularRodada(semSaldo)).toSorted()).toEqual(
			[a, b].toSorted(),
		);
	});

	it("sair com mais gente na rodada não muda o saldo", () => {
		const estado = partidaDe(3);
		const visao = visaoDoJogador(estado, rodadaDe(estado).vez ?? "");

		expect(acoesDeAposta(visao)?.sair).toMatchObject({
			saldo: 490,
			vencedor: null,
			eliminado: false,
		});
	});

	it("a saída que deixa um só já mostra o saldo de depois da liquidação", () => {
		const estado = agindo(rodadaCom(500, 500, 15), "SAIR");
		const { b, c } = assentos(estado);

		const daVez = (atual: Estado) =>
			acoesDeAposta(visaoDoJogador(atual, rodadaDe(atual).vez ?? ""))?.sair;

		expect(daVez(estado)).toMatchObject({
			saldo: 480,
			vencedor: c,
			eliminado: false,
		});
		// Depois de b passar, a vez é de c, que ficaria abaixo do mínimo.
		expect(daVez(agindo(estado, "PASSAR"))).toMatchObject({
			saldo: 5,
			vencedor: b,
			eliminado: true,
		});
	});

	it("sem vencedores marcados ou sem mesa, não há prévia", () => {
		const estado = ateRodadaReal(partidaDe(2));

		expect(previaDeclararVencedores(visaoDoJogador(estado, lider), [])).toEqual(
			[],
		);
		const semMesa = visaoDoJogador(estado, "visitante");
		expect(previaDeclararVencedores(semMesa, ["j1"])).toEqual([]);
		expect(previaAnularRodada(semMesa)).toEqual([]);
	});
});
