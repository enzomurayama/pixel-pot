import { describe, expect, it } from "vitest";
import type { Estado, IdJogador } from "./estado.ts";
import {
	acoesDeAposta,
	previaDeclararVencedorDaPartida,
	previaEliminar,
	previaRemover,
} from "./previas.ts";
import {
	aceito,
	agindo,
	ateRodadaReal,
	mandar,
	mesaDe,
	ordemDe,
	partidaDe,
	rodadaDe,
	salaDe,
	saldoDe,
	todosConectados,
	vencendo,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const eliminar = (jogador: IdJogador, idJogador = "j1") =>
	({ tipo: "ELIMINAR_JOGADOR", idJogador, jogador }) as const;
const remover = (jogador: IdJogador, idJogador = "j1") =>
	({ tipo: "REMOVER_JOGADOR", idJogador, jogador }) as const;
const vencer = (jogador: IdJogador, idJogador = "j1") =>
	({ tipo: "DECLARAR_VENCEDOR_PARTIDA", idJogador, jogador }) as const;
const passarLideranca = (jogador: IdJogador, idJogador = "j1") =>
	({ tipo: "PASSAR_LIDERANCA", idJogador, jogador }) as const;

const sairDaSala = (idJogador: IdJogador) =>
	({ tipo: "SAIR_DA_SALA", idJogador }) as const;

/**
 * Uma partida em que o líder não é nenhum dos três primeiros da ordem de
 * ação, com os nomes curtos deles.
 */
function comLiderNoFim(n: number) {
	for (let semente = 1; ; semente++) {
		const estado = partidaDe(n, {}, semente);
		const [a = "", b = "", c = ""] = ordemDe(estado);
		if (ordemDe(estado).indexOf("j1") === n - 1) {
			return { estado, a, b, c };
		}
	}
}

const lugarDe = (estado: Estado, id: IdJogador) =>
	mesaDe(estado).lugares.find((lugar) => lugar.id === id);

describe("só o líder controla a partida e a sala", () => {
	it.each([
		eliminar("j3", "j2"),
		vencer("j2", "j2"),
		remover("j3", "j2"),
		passarLideranca("j2", "j2"),
	])("$tipo de outro jogador é recusado", (comando) => {
		expect(mandar(partidaDe(3), comando)).toEqual({
			ok: false,
			erro: "SO_O_LIDER",
		});
	});
});

describe("ELI-06 eliminação manual", () => {
	it("o jogo de cartas define um eliminado: ele sai da rodada e vira espectador (ELI-05)", () => {
		const { estado, a, b } = comLiderNoFim(4);
		const apostando = agindo(estado, 40);

		const depois = aceito(apostando, eliminar(a));

		expect(lugarDe(depois, a)).toEqual({ id: a, saldo: 0, eliminado: true });
		// O que ele pôs no pote fica no pote, e a maior aposta continua a dele.
		expect(visaoDoJogador(depois, a).mesa).toMatchObject({
			pote: 40 + 40,
			maiorAposta: 40,
			vez: b,
		});
		expect(acoesDeAposta(visaoDoJogador(depois, a))).toBeNull();
		expect(mandar(depois, { tipo: "SAIR", idJogador: a })).toEqual({
			ok: false,
			erro: "NAO_E_SUA_VEZ",
		});
	});

	it("se for a vez dele, ela passa adiante, com prazo novo", () => {
		const { estado, a, b } = comLiderNoFim(4);

		const depois = aceito(estado, eliminar(a), {
			...todosConectados(estado),
			agora: 30_000,
		});

		expect(rodadaDe(depois)).toMatchObject({ vez: b, prazo: 90_000 });
	});

	it("fora da vez, a vez e o prazo não mudam", () => {
		const { estado, a, b } = comLiderNoFim(4);

		const depois = aceito(estado, eliminar(b), {
			...todosConectados(estado),
			agora: 30_000,
		});

		expect(rodadaDe(depois)).toMatchObject({ vez: a, prazo: 61_000 });
	});

	it("quem já saiu da rodada também pode ser eliminado", () => {
		const { estado, a, b } = comLiderNoFim(4);

		const depois = aceito(agindo(estado, "SAIR"), eliminar(a));

		expect(lugarDe(depois, a)).toMatchObject({ saldo: 0, eliminado: true });
		expect(rodadaDe(depois).vez).toBe(b);
	});

	it("na rodada seguinte, ele sai da ordem, e ninguém perde a vez de abrir (ORD-04)", () => {
		const { estado, a, b, c } = comLiderNoFim(4);

		const depois = vencendo(ateRodadaReal(aceito(estado, eliminar(a))), "j1");

		expect(ordemDe(depois)).toEqual([b, c, "j1"]);
	});

	it("APO-09: se sobra um só ativo, ele vence a rodada na hora, em qualquer fase", () => {
		const { estado, a, b } = comLiderNoFim(3);
		const nasApostas = agindo(estado, "SAIR");
		const aguardando = agindo(nasApostas, "PASSAR", "PASSAR");
		const real = ateRodadaReal(aguardando);

		for (const antes of [nasApostas, aguardando, real]) {
			const depois = aceito(antes, eliminar(b));

			expect(mesaDe(depois).ultimaRodada).toMatchObject({
				tipo: "VITORIA_AUTOMATICA",
				recebidos: [{ id: "j1", valor: 30 }],
			});
			expect(depois.fase).toBe("APOSTAS");
			expect(ordemDe(depois)).toEqual(["j1", a]);
		}
	});

	it("ELI-01: se sobra um só jogador na partida, ele a vence", () => {
		const estado = partidaDe(2);

		const depois = aceito(estado, eliminar("j2"));

		expect(depois.fase).toBe("FIM");
		expect(mesaDe(depois).vencedores).toEqual(["j1"]);
		expect(saldoDe(depois, "j1")).toBe(510);
	});

	it("recusa quem já foi eliminado, quem não está na sala, e fora da partida", () => {
		const estado = aceito(partidaDe(3), eliminar("j2"));

		for (const jogador of ["j2", "ninguém"]) {
			expect(mandar(estado, eliminar(jogador))).toEqual({
				ok: false,
				erro: "JOGADOR_FORA_DA_PARTIDA",
			});
		}
		for (const fora of [salaDe(3), aceito(estado, vencer("j1"))]) {
			expect(mandar(fora, eliminar("j3"))).toEqual({
				ok: false,
				erro: "FORA_DA_FASE",
			});
		}
	});
});

describe("LID-01 líder eliminado", () => {
	it("o líder pode se eliminar, e continua com todos os controles, sem apostar", () => {
		const estado = aceito(partidaDe(4), eliminar("j1"));

		expect(estado.idLider).toBe("j1");
		expect(rodadaDe(estado).vez).not.toBe("j1");
		const real = ateRodadaReal(estado);
		expect(mandar(real, { tipo: "ANULAR_RODADA", idJogador: "j1" }).ok).toBe(
			true,
		);
		expect(mandar(real, eliminar("j2")).ok).toBe(true);
		expect(mandar(real, remover("j2")).ok).toBe(true);
		expect(mandar(real, vencer("j2")).ok).toBe(true);
		expect(mandar(real, passarLideranca("j2")).ok).toBe(true);
	});
});

describe("ELI-07 vencedor manual", () => {
	it("o jogo de cartas define um vencedor: a rodada é anulada, e a partida acaba", () => {
		const { estado, a, b, c } = comLiderNoFim(3 + 1);
		const apostando = agindo(estado, 100, "COBRIR", "SAIR");

		const depois = aceito(apostando, vencer(c));

		expect(depois.fase).toBe("FIM");
		expect(mesaDe(depois)).toMatchObject({
			rodada: null,
			vencedores: [c],
			ultimaRodada: { numero: 1, tipo: "ANULADA", eliminados: [] },
		});
		// VEN-06: as apostas voltam, e não há próximo ante.
		expect([a, b, c, "j1"].map((id) => saldoDe(depois, id))).toEqual([
			500, 500, 500, 500,
		]);
	});

	it("partida que nunca termina: o líder pode declarar o vencedor em qualquer fase, até a si mesmo", () => {
		const apostas = partidaDe(2);
		const aguardando = agindo(apostas, "PASSAR", "PASSAR");

		for (const estado of [apostas, aguardando, ateRodadaReal(aguardando)]) {
			expect(mesaDe(aceito(estado, vencer("j1"))).vencedores).toEqual(["j1"]);
		}
	});

	it("o vencedor precisa estar na partida, e ela, em andamento", () => {
		const estado = aceito(partidaDe(3), eliminar("j2"));

		expect(mandar(estado, vencer("j2"))).toEqual({
			ok: false,
			erro: "JOGADOR_FORA_DA_PARTIDA",
		});
		expect(mandar(salaDe(2), vencer("j1"))).toEqual({
			ok: false,
			erro: "FORA_DA_FASE",
		});
	});
});

describe("INA-04 remover jogador", () => {
	it("no lobby, ele perde o assento, e a cor e o apelido ficam livres", () => {
		const sala = salaDe(3);

		const depois = aceito(sala, remover("j2"));

		expect(depois.jogadores.map(({ id }) => id)).toEqual(["j1", "j3"]);
		expect(
			mandar(depois, { tipo: "ENTRAR", idJogador: "j9", apelido: "P2" }).ok,
		).toBe(true);
	});

	it("jogador foi embora da mesa: o que pôs no pote fica, o saldo sai do jogo e ele sai da ordem", () => {
		const { estado, a, b, c } = comLiderNoFim(4);

		const depois = aceito(agindo(estado, 40), remover(a));

		expect(depois.jogadores.some(({ id }) => id === a)).toBe(false);
		expect(lugarDe(depois, a)).toBeUndefined();
		const { mesa } = visaoDoJogador(depois, "j1");
		expect(mesa).toMatchObject({ pote: 80, vez: b, ordem: [b, c, "j1"] });
		expect(mesa?.lugares).toHaveLength(3);
		// Ele deixa de ver a mesa: a sala está travada (SALA-07).
		expect(visaoDoJogador(depois, a)).toMatchObject({ eu: null, mesa: null });

		const proxima = vencendo(
			ateRodadaReal(agindo(depois, "COBRIR", "COBRIR", "COBRIR")),
			b,
		);
		expect(ordemDe(proxima)).toEqual([b, c, "j1"]);
	});

	it("se for a vez dele, conta como sair", () => {
		const { estado, a, b } = comLiderNoFim(4);

		expect(rodadaDe(aceito(estado, remover(a))).vez).toBe(b);
	});

	it("APO-09: se sobra um só ativo, ele leva o pote", () => {
		const depois = aceito(partidaDe(2), remover("j2"));

		expect(depois.fase).toBe("FIM");
		expect(mesaDe(depois)).toMatchObject({
			vencedores: ["j1"],
			lugares: [{ id: "j1", saldo: 510 }],
		});
	});

	it("numa rodada anulada, o que o removido pôs no pote sai do jogo com ele", () => {
		const { estado, a, b, c } = comLiderNoFim(4);
		const real = ateRodadaReal(aceito(estado, remover(a)));

		const depois = aceito(real, { tipo: "ANULAR_RODADA", idJogador: "j1" });

		expect(mesaDe(depois).ultimaRodada?.recebidos.map(({ id }) => id)).toEqual([
			b,
			c,
			"j1",
		]);
		expect([b, c, "j1"].map((id) => saldoDe(depois, id))).toEqual([
			490, 490, 490,
		]);
	});

	it("remove também um eliminado e, depois do FIM, quem não vai jogar de novo", () => {
		const eliminado = aceito(partidaDe(3), eliminar("j2"));
		expect(aceito(eliminado, remover("j2")).jogadores).toHaveLength(2);

		const fim = aceito(eliminado, vencer("j1"));
		const lobby = aceito(aceito(fim, remover("j3")), {
			tipo: "NOVA_PARTIDA",
			idJogador: "j1",
		});
		expect(lobby.jogadores.map(({ id }) => id)).toEqual(["j1", "j2"]);
	});

	it("os resultados ainda dizem o nome de quem foi removido", () => {
		const { estado, a } = comLiderNoFim(3);
		const real = ateRodadaReal(estado);
		const jogador = estado.jogadores.find(({ id }) => id === a);

		const rodada2 = aceito(vencendo(real, a), remover(a));
		const fim = aceito(aceito(real, vencer(a)), remover(a));

		for (const depois of [rodada2, fim]) {
			expect(visaoDoJogador(depois, "j1").mesa?.removidos).toEqual([jogador]);
		}
		expect(mesaDe(rodada2).ultimaRodada?.recebidos[0]?.id).toBe(a);
		expect(mesaDe(fim).vencedores).toEqual([a]);
	});

	it("o líder não remove a si mesmo, nem quem não está na sala", () => {
		expect(mandar(salaDe(2), remover("j1"))).toEqual({
			ok: false,
			erro: "LIDER_NAO_SE_REMOVE",
		});
		expect(mandar(salaDe(2), remover("j7"))).toEqual({
			ok: false,
			erro: "JOGADOR_FORA_DA_SALA",
		});
	});
});

describe("LID-03 passar a liderança", () => {
	it("para um jogador conectado, no lobby, na partida e a um eliminado", () => {
		const partida = aceito(partidaDe(3), eliminar("j2"));

		for (const estado of [salaDe(2), partida]) {
			const depois = aceito(estado, passarLideranca("j2"));

			expect(depois.idLider).toBe("j2");
			// O antigo líder perde os controles, e o novo os ganha.
			expect(mandar(depois, remover("j2")).ok).toBe(false);
			expect(mandar(depois, remover("j1", "j2")).ok).toBe(true);
		}
	});

	it("recusa quem está desconectado ou não tem assento", () => {
		const sala = salaDe(3);
		const contexto = {
			...todosConectados(sala),
			conectados: ["j1", "j2", "visitante"],
		};

		for (const jogador of ["j3", "visitante"]) {
			expect(mandar(sala, passarLideranca(jogador), contexto)).toEqual({
				ok: false,
				erro: "NOVO_LIDER_DESCONECTADO",
			});
		}
	});
});

describe("CONF-03 pré-visualização dos controles", () => {
	it("eliminar: o saldo dele vai a 0, e os outros não mudam", () => {
		const { estado, a, b } = comLiderNoFim(3);
		const visao = visaoDoJogador(estado, "j1");

		expect(previaEliminar(visao, a)).toEqual({
			vencedor: null,
			saldos: [
				{ id: a, saldo: 0, recebe: 0, eliminado: false, vence: false },
				{ id: b, saldo: 490, recebe: 0, eliminado: false, vence: false },
				{ id: "j1", saldo: 490, recebe: 0, eliminado: false, vence: false },
			],
		});
		expect(previaRemover(visao, a).saldos.map(({ id }) => id)).toEqual([
			b,
			"j1",
		]);
	});

	it("se a rodada acaba, dá quem vence e os saldos de depois da liquidação", () => {
		const { estado, a, b } = comLiderNoFim(3);
		const visao = visaoDoJogador(agindo(estado, "SAIR"), "j1");

		expect(previaRemover(visao, b)).toEqual({
			vencedor: "j1",
			saldos: [
				{ id: a, saldo: 480, recebe: 0, eliminado: false, vence: false },
				{ id: "j1", saldo: 510, recebe: 30, eliminado: false, vence: false },
			],
		});
	});

	it("declarar o vencedor da partida: as apostas voltam, sem próximo ante", () => {
		const { estado, a, b } = comLiderNoFim(3);
		const visao = visaoDoJogador(agindo(estado, 40), "j1");

		expect(previaDeclararVencedorDaPartida(visao, b)).toEqual([
			{ id: a, saldo: 500, recebe: 50, eliminado: false, vence: false },
			{ id: b, saldo: 500, recebe: 10, eliminado: false, vence: true },
			{ id: "j1", saldo: 500, recebe: 10, eliminado: false, vence: false },
		]);
	});

	it("fora da partida, não há saldo a mostrar", () => {
		const visao = visaoDoJogador(salaDe(2), "j1");

		expect(previaRemover(visao, "j2")).toEqual({ saldos: [], vencedor: null });
	});
});

describe("SALA-16 sair da sala", () => {
	it("no lobby, ele perde o assento e pode entrar de novo pelo link", () => {
		const depois = aceito(salaDe(3), sairDaSala("j2"));

		expect(depois.jogadores.map(({ id }) => id)).toEqual(["j1", "j3"]);
		expect(depois.idLider).toBe("j1");
		expect(
			mandar(depois, { tipo: "ENTRAR", idJogador: "j9", apelido: "P2" }).ok,
		).toBe(true);
	});

	it("na partida, vale como a remoção: o pote fica, o saldo sai do jogo e a vez passa", () => {
		const { estado, a, b } = comLiderNoFim(4);

		const depois = aceito(estado, sairDaSala(a));

		expect(depois).toEqual(aceito(estado, remover(a)));
		expect(rodadaDe(depois).vez).toBe(b);
		expect(visaoDoJogador(depois, "j1").mesa?.pote).toBe(40);
		expect(visaoDoJogador(depois, a)).toMatchObject({ eu: null, mesa: null });
		// SALA-07: só volta quando a sala estiver no lobby.
		expect(
			mandar(depois, { tipo: "ENTRAR", idJogador: "j9", apelido: "P9" }),
		).toEqual({ ok: false, erro: "SALA_TRAVADA" });
	});

	it("APO-09: se sobra um só ativo, ele leva o pote e vence a partida", () => {
		const depois = aceito(partidaDe(2), sairDaSala("j1"));

		expect(depois).toMatchObject({ fase: "FIM", idLider: "j2" });
		expect(mesaDe(depois)).toMatchObject({
			vencedores: ["j2"],
			lugares: [{ id: "j2", saldo: 510 }],
		});
	});

	it("o eliminado e quem já saiu da rodada também saem da sala", () => {
		const eliminado = aceito(partidaDe(4), eliminar("j2"));
		expect(aceito(eliminado, sairDaSala("j2")).jogadores).toHaveLength(3);

		const { estado, a } = comLiderNoFim(4);
		const saiu = agindo(estado, "SAIR");
		const depois = aceito(saiu, sairDaSala(a));
		expect(rodadaDe(depois).vez).toBe(rodadaDe(saiu).vez);
		expect(lugarDe(depois, a)).toBeUndefined();
	});

	it("se o líder sai, a liderança passa ao conectado há mais tempo na sala", () => {
		const sala = partidaDe(4);

		expect(
			aceito(sala, sairDaSala("j1"), {
				agora: 1_000,
				conectados: ["j1", "j4", "j3"],
			}).idLider,
		).toBe("j3");
		// Sem mais ninguém conectado, ao mais antigo: a sala nunca fica sem líder.
		expect(
			aceito(sala, sairDaSala("j1"), { agora: 1_000, conectados: ["j1"] })
				.idLider,
		).toBe("j2");
	});

	it("quando o último sai, a sala volta ao lobby, e quem entrar vira o líder", () => {
		const fim = aceito(partidaDe(2), sairDaSala("j1"));

		const vazia = aceito(fim, sairDaSala("j2"));

		expect(vazia).toMatchObject({
			fase: "LOBBY",
			jogadores: [],
			idLider: null,
			mesa: null,
		});
		expect(
			aceito(vazia, { tipo: "ENTRAR", idJogador: "j9", apelido: "P9" }).idLider,
		).toBe("j9");
	});

	it("quem não tem assento não tem de onde sair", () => {
		expect(mandar(salaDe(2), sairDaSala("visitante"))).toEqual({
			ok: false,
			erro: "JOGADOR_INEXISTENTE",
		});
	});
});
