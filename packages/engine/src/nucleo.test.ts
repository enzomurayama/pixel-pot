import { describe, expect, it, vi } from "vitest";
import { proximoPrazo } from "./alarme.ts";
import { aplicar } from "./aplicar.ts";
import type { Comando } from "./comandos.ts";
import { CONFIGURACAO_PADRAO } from "./configuracao.ts";
import { esquemaEstado, estadoInicial, VERSAO_ESQUEMA } from "./estado.ts";
import { contexto, salaCom } from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

describe("CONF-04 versão do estado", () => {
	it("cada comando aceito sobe a versão em 1", () => {
		expect(estadoInicial("sala-1").versao).toBe(0);
		expect(salaCom("Enzo", "Ana").versao).toBe(2);
	});

	it("dois comandos ao mesmo tempo: o feito sobre o estado antigo é recusado", () => {
		const estado = salaCom("Enzo", "Ana");
		const trocar = (idJogador: string, apelido: string): Comando => ({
			tipo: "TROCAR_APELIDO",
			idJogador,
			apelido,
			versao: estado.versao,
		});

		const primeiro = aplicar(estado, trocar("j1", "Zé"), contexto);
		if (!primeiro.ok) throw new Error(primeiro.erro);
		const segundo = aplicar(primeiro.estado, trocar("j2", "Bia"), contexto);

		expect(segundo).toEqual({ ok: false, erro: "VERSAO_ANTIGA" });
	});

	it("o ENTRAR vale mesmo que outros tenham entrado antes, e as regras do lobby continuam valendo", () => {
		const estado = salaCom("Enzo");
		const entrar = (idJogador: string, apelido: string): Comando => ({
			tipo: "ENTRAR",
			idJogador,
			apelido,
			versao: estado.versao,
		});

		const primeiro = aplicar(estado, entrar("j2", "Ana"), contexto);
		if (!primeiro.ok) throw new Error(primeiro.erro);
		const segundo = aplicar(primeiro.estado, entrar("j3", "Bia"), contexto);
		const repetido = aplicar(primeiro.estado, entrar("j3", "ana"), contexto);

		if (!segundo.ok) throw new Error(segundo.erro);
		expect(segundo.estado.jogadores.map(({ apelido }) => apelido)).toEqual([
			"Enzo",
			"Ana",
			"Bia",
		]);
		expect(segundo.estado.versao).toBe(estado.versao + 2);
		expect(repetido).toEqual({ ok: false, erro: "APELIDO_EM_USO" });
	});

	it("recusa um comando com versão à frente do estado", () => {
		const estado = salaCom("Enzo");
		const comando: Comando = {
			tipo: "TROCAR_APELIDO",
			idJogador: "j1",
			apelido: "Zé",
			versao: estado.versao + 1,
		};

		expect(aplicar(estado, comando, contexto)).toEqual({
			ok: false,
			erro: "VERSAO_ANTIGA",
		});
	});

	it("um comando recusado não muda a versão", () => {
		const estado = salaCom("Enzo");
		const comando: Comando = {
			tipo: "ENTRAR",
			idJogador: "j2",
			apelido: "enzo",
			versao: estado.versao,
		};

		expect(aplicar(estado, comando, contexto).ok).toBe(false);
		expect(estado.versao).toBe(1);
	});
});

describe("ARQ-02 regras como função pura", () => {
	const comando: Comando = {
		tipo: "ENTRAR",
		idJogador: "j2",
		apelido: "Ana",
		versao: 1,
	};

	it("não muda o estado recebido", () => {
		const estado = salaCom("Enzo");
		const copia = JSON.parse(JSON.stringify(estado));

		aplicar(estado, comando, contexto);

		expect(estado).toEqual(copia);
	});

	it("o mesmo estado, comando e contexto dão o mesmo resultado", () => {
		const estado = salaCom("Enzo");

		expect(aplicar(estado, comando, contexto)).toEqual(
			aplicar(JSON.parse(JSON.stringify(estado)), comando, contexto),
		);
	});

	it("não consulta o relógio nem o sorteio do sistema", () => {
		const relogio = vi.spyOn(Date, "now");
		const sorteio = vi.spyOn(Math, "random");

		aplicar(salaCom("Enzo"), comando, contexto);
		visaoDoJogador(salaCom("Enzo"), "j1");
		proximoPrazo(salaCom("Enzo"));

		expect(relogio).not.toHaveBeenCalled();
		expect(sorteio).not.toHaveBeenCalled();
		vi.restoreAllMocks();
	});
});

describe("ARQ-07 visão por jogador", () => {
	it("a visão do lobby mostra os apelidos, as cores e o líder e marca quem recebe", () => {
		const estado = salaCom("Enzo", "Ana");
		const visao = visaoDoJogador(estado, "j2");

		expect(visao).toEqual({
			idSala: "sala-1",
			versao: 2,
			fase: "LOBBY",
			eu: "j2",
			idLider: "j1",
			jogadores: [
				{
					id: "j1",
					apelido: "Enzo",
					cor: estado.jogadores[0]?.cor,
					conectado: true,
				},
				{
					id: "j2",
					apelido: "Ana",
					cor: estado.jogadores[1]?.cor,
					conectado: true,
				},
			],
			podeAssumirLideranca: false,
			configuracao: CONFIGURACAO_PADRAO,
			mesa: null,
		});
	});

	it("quem não tem assento vê o lobby sem um lugar próprio", () => {
		const estado = salaCom("Enzo");

		expect(visaoDoJogador(estado, null).eu).toBeNull();
		expect(visaoDoJogador(estado, "j9").eu).toBeNull();
		expect(visaoDoJogador(estado, "j9").jogadores).toHaveLength(1);
	});
});

describe("ARQ-12 esquema do estado", () => {
	it("o estado inicial e o estado depois dos comandos passam no esquema", () => {
		expect(esquemaEstado.parse(estadoInicial("sala-1"))).toEqual(
			estadoInicial("sala-1"),
		);
		expect(esquemaEstado.safeParse(salaCom("Enzo", "Ana")).success).toBe(true);
	});

	it("o estado guarda a versão do esquema atual", () => {
		expect(estadoInicial("sala-1").versaoEsquema).toBe(VERSAO_ESQUEMA);
	});

	it("recusa um estado com outra versão do esquema", () => {
		const antigo = { ...estadoInicial("sala-1"), versaoEsquema: 0 };

		expect(esquemaEstado.safeParse(antigo).success).toBe(false);
	});

	it("recusa um estado com formato diferente", () => {
		const { jogadores: _, ...semJogadores } = estadoInicial("sala-1");

		expect(esquemaEstado.safeParse(semJogadores).success).toBe(false);
	});
});

describe("próximo prazo", () => {
	it("uma sala vazia não tem prazo", () => {
		expect(proximoPrazo(estadoInicial("sala-1"))).toBeNull();
	});
});
