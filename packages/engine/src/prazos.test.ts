import { describe, expect, it } from "vitest";
import { aplicar } from "./aplicar.ts";
import type { Contexto } from "./comandos.ts";
import type { Estado } from "./estado.ts";
import { proximoPrazo } from "./prazos.ts";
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
	todosConectados,
	vencendo,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const esgotado = { tipo: "TEMPO_ESGOTADO" } as const;

/** O contexto de um comando que chega neste horário. */
const noHorario = (estado: Estado, agora: number): Contexto => ({
	...todosConectados(estado),
	agora,
});

describe("INA-01 tempo do turno nas apostas", () => {
	it("o turno começa com o tempo de turno da sala, também em cada rodada nova", () => {
		const sala = salaDe(2, { tempoTurno: 15 });
		const partida = aceito(
			sala,
			{ tipo: "COMECAR_JOGO", idJogador: "j1" },
			noHorario(sala, 5_000),
		);
		expect(rodadaDe(partida).prazo).toBe(20_000);

		const proxima = aceito(
			partida,
			{ tipo: "SAIR", idJogador: rodadaDe(partida).vez ?? "" },
			noHorario(partida, 9_000),
		);
		expect(rodadaDe(proxima)).toMatchObject({ numero: 2, prazo: 24_000 });
	});

	it("cada ação dá um prazo novo a quem recebe a vez", () => {
		const estado = partidaDe(3);
		const { vez } = rodadaDe(estado);

		const depois = aceito(
			estado,
			{ tipo: "PASSAR", idJogador: vez ?? "" },
			noHorario(estado, 31_000),
		);

		expect(rodadaDe(depois).prazo).toBe(91_000);
	});

	it("jogador não age na vez: ao esgotar, sai da rodada e a vez passa, com prazo novo", () => {
		const estado = partidaDe(3);
		const [a, b] = ordemDe(estado);

		const depois = aceito(estado, esgotado, noHorario(estado, 61_000));

		expect(rodadaDe(depois).participantes[0]).toMatchObject({
			id: a,
			saiu: true,
			ante: 10,
		});
		expect(rodadaDe(depois)).toMatchObject({ vez: b, prazo: 121_000 });
	});

	it("se só resta um ativo, ele vence na hora (APO-09)", () => {
		const estado = partidaDe(2);
		const [, b] = ordemDe(estado);

		const depois = aceito(estado, esgotado, noHorario(estado, 61_000));

		expect(mesaDe(depois).ultimaRodada).toMatchObject({
			tipo: "VITORIA_AUTOMATICA",
			recebidos: [{ id: b, valor: 20 }],
		});
		expect(rodadaDe(depois)).toMatchObject({ numero: 2, prazo: 121_000 });
	});

	it("uma ação a partir do prazo é recusada, mesmo sem o alarme ter disparado", () => {
		const estado = partidaDe(3);
		const { vez } = rodadaDe(estado);

		for (const tipo of ["PASSAR", "MAXIMO", "SAIR"] as const) {
			const acao = { tipo, idJogador: vez ?? "" };
			expect(mandar(estado, acao, noHorario(estado, 60_999)).ok).toBe(true);
			expect(mandar(estado, acao, noHorario(estado, 61_000))).toEqual({
				ok: false,
				erro: "PRAZO_ESGOTADO",
			});
		}
	});

	it("o TEMPO_ESGOTADO só vale a partir do prazo, e só nas apostas", () => {
		const estado = partidaDe(2);
		const fechada = agindo(estado, "PASSAR", "PASSAR");

		expect(mandar(estado, esgotado, noHorario(estado, 60_999))).toEqual({
			ok: false,
			erro: "PRAZO_ABERTO",
		});
		expect(mandar(fechada, esgotado, noHorario(estado, 999_999))).toEqual({
			ok: false,
			erro: "FORA_DA_FASE",
		});
	});
});

describe("INA-03 o tempo acaba com um modal aberto", () => {
	it("vale a saída: o comando feito sobre o estado de antes é recusado (CONF-04)", () => {
		const estado = partidaDe(3);
		const { vez } = rodadaDe(estado);
		const confirmado = {
			tipo: "PASSAR",
			idJogador: vez ?? "",
			versao: estado.versao,
		} as const;

		const depois = aceito(estado, esgotado, noHorario(estado, 61_000));

		expect(aplicar(depois, confirmado, noHorario(depois, 61_001))).toEqual({
			ok: false,
			erro: "VERSAO_ANTIGA",
		});
	});
});

describe("ARQ-08 o próximo prazo do estado", () => {
	it("é o do turno nas apostas, e não há prazo fora delas", () => {
		const apostas = partidaDe(2);
		const real = ateRodadaReal(apostas);

		expect(proximoPrazo(salaDe(2))).toBeNull();
		expect(proximoPrazo(apostas)).toBe(61_000);
		expect(proximoPrazo(agindo(apostas, "PASSAR", "PASSAR"))).toBeNull();
		expect(proximoPrazo(real)).toBeNull();
		expect(proximoPrazo(vencendo(real, "j1"))).toBe(61_000);
	});

	it("a visão traz o prazo do turno, para o contador da tela", () => {
		expect(visaoDoJogador(partidaDe(2), "j1").mesa?.prazo).toBe(61_000);
	});
});
