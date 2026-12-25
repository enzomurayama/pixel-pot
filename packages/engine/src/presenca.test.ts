import { describe, expect, it } from "vitest";
import { proximoPrazo } from "./alarme.ts";
import { aplicar } from "./aplicar.ts";
import type { Estado, IdJogador } from "./estado.ts";
import {
	aceito,
	agindo,
	ateRodadaReal,
	mandar,
	ordemDe,
	partidaDe,
	rodadaCom,
	rodadaDe,
	type SemVersao,
	salaCom,
	salaDe,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const verificar = { tipo: "VERIFICAR_PRESENCA" } as const;
const esgotado = { tipo: "TEMPO_ESGOTADO" } as const;
const liderOffline = { tipo: "LIDER_OFFLINE" } as const;

/** Todos conectados neste horário, menos estes. */
const sem = (estado: Estado, agora: number, ...fora: IdJogador[]) => ({
	agora,
	conectados: estado.jogadores
		.map(({ id }) => id)
		.filter((id) => !fora.includes(id)),
	semente: 1,
});

/** O comando aceito com todos conectados, menos estes. */
const com = (
	estado: Estado,
	comando: SemVersao,
	agora: number,
	...fora: IdJogador[]
) => aceito(estado, comando, sem(estado, agora, ...fora));

describe("INA-05 o turno de quem está desconectado", () => {
	it("quem já está desconectado quando a vez chega tem 10 s", () => {
		const estado = partidaDe(3);
		const [a = "", b = ""] = ordemDe(estado);

		const depois = com(estado, { tipo: "PASSAR", idJogador: a }, 5_000, b);

		expect(rodadaDe(depois)).toMatchObject({ vez: b, prazo: 15_000 });
	});

	it("também na primeira vez da partida e na de uma rodada nova", () => {
		const sala = salaDe(2);
		const comecar = { tipo: "COMECAR_JOGO", idJogador: "j1" } as const;
		const [a = ""] = ordemDe(aceito(sala, comecar));
		// SALA-11: para começar, bastam dois conectados.
		const tres = salaDe(3);
		const [primeiro = ""] = ordemDe(aceito(tres, comecar));
		expect(rodadaDe(com(tres, comecar, 1_000, primeiro)).prazo).toBe(11_000);

		const partida = aceito(sala, comecar);
		const proximo = ordemDe(partida)[1] ?? "";
		const rodada2 = com(
			partida,
			{ tipo: "SAIR", idJogador: a },
			2_000,
			proximo,
		);
		expect(rodadaDe(rodada2)).toMatchObject({
			numero: 2,
			vez: proximo,
			prazo: 12_000,
		});
	});

	it("quem cai durante o turno fica com o que restava, até o máximo de 10 s", () => {
		const estado = partidaDe(3);
		const [a = ""] = ordemDe(estado);

		expect(rodadaDe(com(estado, verificar, 21_000, a)).prazo).toBe(31_000);
		expect(rodadaDe(com(estado, verificar, 56_000, a)).prazo).toBe(61_000);
	});

	it("outra verificação, ou o comando de outro jogador, não dá mais 10 s", () => {
		const estado = partidaDe(3);
		const [a = "", b = ""] = ordemDe(estado);
		const caiu = com(estado, verificar, 21_000, a);

		expect(rodadaDe(com(caiu, verificar, 25_000, a)).prazo).toBe(31_000);
		const trocou = { tipo: "SAIR_DA_SALA", idJogador: b } as const;
		expect(rodadaDe(com(caiu, trocou, 25_000, a)).prazo).toBe(31_000);
	});

	it("se ele voltar antes de o tempo acabar, recupera o prazo original", () => {
		const estado = partidaDe(3);
		const [a = ""] = ordemDe(estado);
		const caiu = com(estado, verificar, 21_000, a);

		const voltou = com(caiu, verificar, 30_999);

		expect(rodadaDe(voltou).prazo).toBe(61_000);
		expect(mandar(voltou, esgotado, sem(voltou, 31_000))).toEqual({
			ok: false,
			erro: "PRAZO_ABERTO",
		});
	});

	it("os 10 s acabam, e ele sai da rodada", () => {
		const estado = partidaDe(3);
		const [a = "", b = ""] = ordemDe(estado);
		const caiu = com(estado, verificar, 21_000, a);

		const depois = com(caiu, esgotado, 31_000, a);

		expect(rodadaDe(depois).participantes[0]).toMatchObject({ saiu: true });
		expect(rodadaDe(depois)).toMatchObject({ vez: b, prazo: 91_000 });
	});

	it("se ele já voltou e o servidor só nota quando os 10 s acabam, o turno continua", () => {
		const estado = partidaDe(3);
		const [a = ""] = ordemDe(estado);
		const caiu = com(estado, verificar, 21_000, a);

		const resultado = mandar(caiu, esgotado, sem(caiu, 31_000));

		expect(resultado).toMatchObject({ ok: true, mudou: true });
		const depois = com(caiu, esgotado, 31_000);
		expect(rodadaDe(depois)).toMatchObject({ vez: a, prazo: 61_000 });
		expect(depois.versao).toBe(caiu.versao);
	});

	it("voltar depois dos 10 s não recupera o turno, mesmo com o alarme atrasado", () => {
		const estado = partidaDe(3);
		const [a = "", b = ""] = ordemDe(estado);
		const caiu = com(estado, verificar, 21_000, a);

		const tarde = com(caiu, verificar, 31_000);
		expect(rodadaDe(tarde).prazo).toBe(31_000);

		expect(rodadaDe(com(tarde, esgotado, 31_005)).vez).toBe(b);
	});

	it("quem volta depois do prazo original sai da rodada", () => {
		const estado = partidaDe(3);
		const [a = "", b = ""] = ordemDe(estado);
		const caiu = com(estado, verificar, 56_000, a);

		expect(rodadaDe(com(caiu, esgotado, 61_000)).vez).toBe(b);
	});
});

describe("INA-05 o turno curto e a votação (INA-02)", () => {
	/** Uma votação contra a, aberta por b aos 21 s, com c e d como eleitores. */
	const votacaoContra = (estado: Estado, ...fora: IdJogador[]) => {
		const [, b = ""] = ordemDe(estado);
		return com(
			estado,
			{ tipo: "ABRIR_VOTACAO", idJogador: b },
			21_000,
			...fora,
		);
	};
	const quatro = () => rodadaCom(100, 900, 900, 900);

	it("se ela falha com o alvo desconectado, ele tem no máximo 10 s", () => {
		const estado = quatro();
		const [a = ""] = ordemDe(estado);
		const aberta = votacaoContra(estado);

		const falhou = com(aberta, esgotado, 41_000, a);

		expect(rodadaDe(falhou)).toMatchObject({ vez: a, prazo: 51_000 });
	});

	it("o que restava dos 10 s fica guardado", () => {
		const estado = quatro();
		const [a = ""] = ordemDe(estado);
		// Caiu aos 15 s: tem até os 25 s, e a votação abre aos 21 s.
		const aberta = votacaoContra(com(estado, verificar, 15_000, a), a);

		const falhou = com(aberta, esgotado, 41_000, a);

		expect(rodadaDe(falhou).prazo).toBe(45_000);
	});

	it("se ele volta, recupera o tempo inteiro, sem o da votação", () => {
		const estado = quatro();
		const [a = ""] = ordemDe(estado);
		const aberta = votacaoContra(com(estado, verificar, 15_000, a), a);

		// De 1 s a 61 s, com 20 s de votação.
		expect(rodadaDe(com(aberta, esgotado, 41_000)).prazo).toBe(81_000);
		const falhou = com(aberta, esgotado, 41_000, a);
		expect(rodadaDe(com(falhou, verificar, 44_000)).prazo).toBe(81_000);
	});

	it("com ela aberta, cair não muda o prazo dela nem dá um ao turno", () => {
		const estado = quatro();
		const [a = ""] = ordemDe(estado);

		const depois = com(votacaoContra(estado), verificar, 25_000, a);

		expect(rodadaDe(depois)).toMatchObject({
			prazo: null,
			votacao: { prazo: 41_000 },
		});
	});
});

describe("LID-02 líder desconectado", () => {
	const assumir = (idJogador: IdJogador) =>
		({ tipo: "ASSUMIR_LIDERANCA", idJogador }) as const;
	/** O líder caiu no segundo 1, e já se passaram 2 min. */
	const semLider = (estado: Estado) =>
		com(com(estado, verificar, 1_000, "j1"), liderOffline, 121_000, "j1");
	const quemPode = (estado: Estado) =>
		[...estado.jogadores.map(({ id }) => id), "visitante"].filter(
			(id) => visaoDoJogador(estado, id).podeAssumirLideranca,
		);

	it.each([
		["no lobby", () => salaDe(3)],
		["nas apostas", () => partidaDe(3, { tempoTurno: 180 })],
		["na rodada real", () => ateRodadaReal(partidaDe(3))],
		[
			"no FIM",
			() =>
				aceito(partidaDe(3), {
					tipo: "DECLARAR_VENCEDOR_PARTIDA",
					idJogador: "j1",
					jogador: "j2",
				}),
		],
	])("%s: depois de 2 min, outro jogador pode assumir", (_fase, montar) => {
		const livre = semLider(montar());
		expect(quemPode(livre)).toEqual(["j2", "j3"]);

		const depois = com(livre, assumir("j3"), 122_000, "j1");

		expect(depois.idLider).toBe("j3");
		expect(depois.versao).toBe(livre.versao + 1);
		expect(quemPode(depois)).toEqual([]);
		// Voltar depois de substituído não devolve a liderança.
		expect(com(depois, verificar, 123_000).idLider).toBe("j3");
	});

	it("o prazo dos 2 min conta de quando o servidor nota a queda", () => {
		const caiu = com(salaDe(2), verificar, 5_000, "j1");
		expect(proximoPrazo(caiu)?.tipo).toBe("VERIFICAR_PRESENCA");
		const quase = com(caiu, verificar, 100_000, "j1");

		expect(quemPode(quase)).toEqual([]);
		expect(proximoPrazo(quase)).toEqual({
			horario: 125_000,
			tipo: "LIDER_OFFLINE",
		});
		expect(
			mandar(quase, liderOffline, sem(quase, 124_999, "j1")),
		).toMatchObject({ erro: "PRAZO_ABERTO" });
	});

	it("depois de liberada, o LIDER_OFFLINE não se repete", () => {
		const livre = semLider(salaDe(2));

		expect(proximoPrazo(livre)).toEqual({
			horario: 151_000,
			tipo: "VERIFICAR_PRESENCA",
		});
	});

	it("se o líder volta antes dos 2 min, a contagem recomeça na próxima queda", () => {
		const caiu = com(salaDe(2), verificar, 1_000, "j1");
		const voltou = com(caiu, verificar, 60_000);
		expect(mandar(voltou, liderOffline, sem(voltou, 121_000))).toMatchObject({
			erro: "PRAZO_ABERTO",
		});

		const denovo = com(voltou, verificar, 90_000, "j1");

		expect(denovo.ausenciaDoLider).toEqual({ desde: 90_000, liberada: false });
	});

	it("se o líder volta depois dos 2 min, sem ninguém assumir, o botão some", () => {
		expect(quemPode(com(semLider(salaDe(2)), verificar, 130_000))).toEqual([]);
	});

	it("se ele já voltou quando os 2 min acabam, ninguém pode assumir", () => {
		const caiu = com(salaDe(2), verificar, 1_000, "j1");

		expect(quemPode(com(caiu, liderOffline, 121_000))).toEqual([]);
	});

	it("o ASSUMIR_LIDERANCA é recusado se o líder já voltou, ou antes dos 2 min", () => {
		const livre = semLider(salaDe(3));
		const caiu = com(salaDe(3), verificar, 1_000, "j1");
		const recusado = { ok: false, erro: "LIDER_PRESENTE" };

		expect(mandar(livre, assumir("j2"), sem(livre, 122_000))).toEqual(recusado);
		expect(mandar(caiu, assumir("j2"), sem(caiu, 90_000, "j1"))).toEqual(
			recusado,
		);
		expect(mandar(livre, assumir("j1"), sem(livre, 122_000, "j1"))).toEqual(
			recusado,
		);
	});

	it("um eliminado também pode assumir; quem não está na sala, não", () => {
		const eliminado = aceito(partidaDe(3, { tempoTurno: 180 }), {
			tipo: "ELIMINAR_JOGADOR",
			idJogador: "j1",
			jogador: "j2",
		});
		const livre = semLider(eliminado);

		expect(quemPode(livre)).toEqual(["j2", "j3"]);
		expect(com(livre, assumir("j2"), 122_000, "j1").idLider).toBe("j2");
		expect(
			mandar(livre, assumir("visitante"), sem(livre, 122_000, "j1")),
		).toEqual({ ok: false, erro: "JOGADOR_FORA_DA_SALA" });
	});

	it("o segundo a confirmar é recusado (CONF-04)", () => {
		const livre = semLider(salaDe(3));
		const segundo = { ...assumir("j3"), versao: livre.versao };
		const depois = com(livre, assumir("j2"), 122_000, "j1");

		expect(aplicar(depois, segundo, sem(depois, 122_001, "j1"))).toEqual({
			ok: false,
			erro: "VERSAO_ANTIGA",
		});
	});

	it("quem herda a liderança desconectado (SALA-16) tem os seus próprios 2 min", () => {
		const sala = salaDe(3);
		const caiu = com(sala, verificar, 1_000, "j2");

		const depois = aceito(
			caiu,
			{ tipo: "SAIR_DA_SALA", idJogador: "j1" },
			{ agora: 50_000, conectados: [] },
		);

		expect(depois).toMatchObject({
			idLider: "j2",
			ausenciaDoLider: { desde: 50_000, liberada: false },
		});
	});
});

describe("ARQ-09 a verificação de presença", () => {
	it("é a cada 30 s, em qualquer fase, enquanto houver jogador conectado", () => {
		const sala = salaDe(2);
		expect(sala.verificacao).toBe(31_000);
		expect(com(sala, verificar, 31_000, "j2").verificacao).toBe(61_000);

		const vazia = com(sala, verificar, 31_000, "j1", "j2");
		expect(vazia).toMatchObject({ verificacao: null, conectados: [] });
		// Quem volta a retoma.
		expect(com(vazia, verificar, 99_000, "j2").verificacao).toBe(129_000);
	});

	it("um visitante conectado não conta", () => {
		const sala = salaCom("Enzo");

		const depois = aceito(sala, verificar, {
			agora: 31_000,
			conectados: ["visitante"],
		});

		expect(depois).toMatchObject({ verificacao: null, conectados: [] });
	});

	it("diz se mudou alguma coisa, para o log e as visões", () => {
		const sala = salaDe(2);
		const mudou = (estado: Estado, agora: number, ...fora: IdJogador[]) =>
			mandar(estado, verificar, sem(estado, agora, ...fora));

		expect(mudou(sala, 31_000)).toMatchObject({ ok: true, mudou: false });
		expect(mudou(sala, 31_000, "j2")).toMatchObject({ mudou: true });
		const caiu = com(sala, verificar, 31_000, "j2");
		expect(mudou(caiu, 61_000, "j2")).toMatchObject({ mudou: false });
		expect(mudou(caiu, 61_000)).toMatchObject({ mudou: true });
	});

	it("a visão diz quem está conectado, também a cada comando", () => {
		const partida = partidaDe(3);
		const [a = "", b = "", c = ""] = ordemDe(partida);

		const depois = com(partida, { tipo: "PASSAR", idJogador: a }, 2_000, c);

		const { jogadores } = visaoDoJogador(depois, a);
		expect(
			Object.fromEntries(jogadores.map((j) => [j.id, j.conectado])),
		).toEqual({ [a]: true, [b]: true, [c]: false });
	});
});

describe("CONF-04 a presença não sobe a versao", () => {
	it("um comando feito com a versao de antes de uma mudança de presença é aceito", () => {
		const comeco = partidaDe(3, { tempoTurno: 180 });
		const [a = "", b = ""] = ordemDe(comeco);
		// O líder cai, e não é ele quem tem a vez.
		const partida: Estado = { ...comeco, idLider: b };
		const passar = {
			tipo: "PASSAR",
			idJogador: a,
			versao: partida.versao,
		} as const;

		const semLider = com(partida, verificar, 5_000, b);
		const livre = com(semLider, liderOffline, 125_000, b);

		expect(visaoDoJogador(livre, a).podeAssumirLideranca).toBe(true);
		expect(livre.versao).toBe(partida.versao);
		expect(aplicar(livre, passar, sem(livre, 126_000, b)).ok).toBe(true);
	});

	it("depois das apostas, sem a vez de ninguém, só muda quem está conectado", () => {
		const fechada = agindo(partidaDe(2), "PASSAR", "PASSAR");

		const depois = com(fechada, verificar, 5_000, "j2");

		expect(rodadaDe(depois)).toEqual(rodadaDe(fechada));
		expect(depois.conectados).toEqual(["j1"]);
	});
});
