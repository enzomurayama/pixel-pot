import {
	CODIGO_FECHAMENTO,
	CONFIGURACAO_PADRAO,
	type MensagemServidor,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import {
	abriu,
	type EstadoSala,
	estadoInicialSala,
	fechou,
	montarComando,
	podeEnviar,
	receber as receberDoServidor,
	telaDaSala,
} from "./estado.ts";

const ID_SALA = "AAAAAAAAAAAAAAAAAAAAAA";

function visao(campos: Partial<VisaoJogador> = {}): VisaoJogador {
	return {
		idSala: ID_SALA,
		versao: 0,
		fase: "LOBBY",
		eu: null,
		idLider: null,
		podeAssumirLideranca: false,
		jogadores: [],
		configuracao: CONFIGURACAO_PADRAO,
		mesa: null,
		...campos,
	};
}

/** Recebe uma mensagem com o relógio do aparelho igual ao do servidor. */
function receber(estado: EstadoSala, mensagem: MensagemServidor): EstadoSala {
	return receberDoServidor(estado, mensagem, 0);
}

function comVisao(campos: Partial<VisaoJogador> = {}): EstadoSala {
	return receber(abriu(estadoInicialSala(ID_SALA), false), {
		tipo: "VISAO",
		agora: 0,
		visao: visao(campos),
	});
}

const enzo = {
	id: "j1",
	apelido: "Enzo",
	cor: "azul",
	conectado: true,
} as const;

const entrar = { tipo: "ENTRAR", apelido: "Enzo" } as const;

const mesaVazia: VisaoMesa = {
	partida: 1,
	rodada: 1,
	lugares: [],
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
	ultimaRodada: null,
	historico: [],
	vencedores: [],
	removidos: [],
};

describe("estado da sala no cliente", () => {
	it("começa conectando, sem visão", () => {
		const estado = estadoInicialSala(ID_SALA);

		expect(telaDaSala(estado)).toBe("conectando");
		expect(podeEnviar(estado)).toBe(false);
	});

	it("um id fora do formato já começa como sala inexistente", () => {
		expect(estadoInicialSala("link-quebrado").indisponivel).toBe(
			"SALA_INEXISTENTE",
		);
	});

	it("guarda a visão que chega do servidor e mostra o lobby", () => {
		const estado = comVisao({ versao: 3 });

		expect(estado.visao?.versao).toBe(3);
		expect(telaDaSala(estado)).toBe("lobby");
	});

	it("CONF-04: o comando leva a versão da visão e fica pendente até a resposta", () => {
		const estado = comVisao({ versao: 2 });

		const comando = montarComando(estado, entrar, "c1");

		expect(comando).toEqual({
			tipo: "COMANDO",
			idComando: "c1",
			versao: 2,
			comando: entrar,
		});
		const pendente = { ...estado, pendente: comando };
		expect(podeEnviar(pendente)).toBe(false);
		expect(montarComando(pendente, entrar, "c2")).toBeNull();
	});

	it("CONF-04: um modal manda a versão de quando abriu, não a atual", () => {
		const comando = montarComando(comVisao({ versao: 5 }), entrar, "c1", 3);

		expect(comando?.versao).toBe(3);
	});

	it("CONF-04: o voto dos outros não resolve o meu, que ainda está a caminho", () => {
		const votando = (versao: number, id: number | null, votou = false) =>
			visao({
				versao,
				fase: "APOSTAS",
				eu: "j1",
				mesa: {
					...mesaVazia,
					votacao:
						id === null
							? null
							: { id, alvo: "j2", prazo: 9, eleitor: true, votou },
				},
			});
		const estado = comVisao(votando(5, 4));
		const voto = { tipo: "VOTAR", votacao: 4, sim: true } as const;
		const meu = { ...estado, pendente: montarComando(estado, voto, "c1") };
		const chega = (nova: VisaoJogador) =>
			receber(meu, { tipo: "VISAO", agora: 0, visao: nova }).pendente;

		expect(chega(votando(6, 4))?.idComando).toBe("c1");
		expect(chega(votando(7, 4, true))).toBeNull();
		expect(chega(votando(7, null))).toBeNull();
		expect(chega(votando(8, 7))).toBeNull();
	});

	it("CONF-04: a entrada dos outros não resolve a minha, que ainda está a caminho", () => {
		const estado = comVisao({ versao: 1 });
		const meu = { ...estado, pendente: montarComando(estado, entrar, "c1") };
		const chega = (mensagem: MensagemServidor) =>
			receber(meu, mensagem).pendente;
		const comOutro = visao({ versao: 2, jogadores: [{ ...enzo, id: "j2" }] });
		const comigo = visao({ versao: 3, eu: "j1", jogadores: [enzo] });

		expect(chega({ tipo: "VISAO", agora: 0, visao: comOutro })?.idComando).toBe(
			"c1",
		);
		expect(chega({ tipo: "VISAO", agora: 0, visao: comigo })).toBeNull();
		expect(
			chega({ tipo: "ERRO", idComando: "c1", erro: "APELIDO_EM_USO" }),
		).toBeNull();
	});

	it("CONF-04: a escolha dos outros não resolve a minha compra, que ainda está a caminho", () => {
		const comprando = (versao: number, id: number | null, quem: string[]) =>
			visao({
				versao,
				fase: id === null ? "APOSTAS" : "COMPRAS",
				eu: "j1",
				mesa: {
					...mesaVazia,
					compras: id === null ? null : { id, prazo: 9, escolheram: quem },
				},
			});
		const estado = comVisao(comprando(5, 4, []));
		for (const comando of [
			{ tipo: "NAO_COMPRAR", compras: 4 },
			{ tipo: "COMPRAR", compras: 4, aprimoramento: "seguro", alvo: null },
		] as const) {
			const meu = { ...estado, pendente: montarComando(estado, comando, "c1") };
			const chega = (nova: VisaoJogador) =>
				receber(meu, { tipo: "VISAO", agora: 0, visao: nova }).pendente;

			expect(chega(comprando(6, 4, ["j2"]))?.idComando).toBe("c1");
			expect(chega(comprando(7, 4, ["j2", "j1"]))).toBeNull();
			expect(chega(comprando(7, null, []))).toBeNull();
			expect(chega(comprando(8, 7, []))).toBeNull();
		}
	});

	it("uma visão mais nova resolve o pendente; a mesma versão não", () => {
		const estado = comVisao({ versao: 2 });
		const pendente = {
			...estado,
			pendente: montarComando(estado, { tipo: "COMECAR_JOGO" }, "c1"),
		};

		const mesma = receber(pendente, {
			tipo: "VISAO",
			agora: 0,
			visao: visao({ versao: 2 }),
		});
		const nova = receber(pendente, {
			tipo: "VISAO",
			agora: 0,
			visao: visao({ versao: 3 }),
		});

		expect(mesma.pendente?.idComando).toBe("c1");
		expect(nova.pendente).toBeNull();
	});

	it("o erro do comando pendente o resolve; um erro sem idComando não", () => {
		const estado = comVisao();
		const pendente = {
			...estado,
			pendente: montarComando(estado, entrar, "c1"),
		};

		expect(
			receber(pendente, {
				tipo: "ERRO",
				idComando: "c1",
				erro: "APELIDO_EM_USO",
			}).pendente,
		).toBeNull();
		expect(
			receber(pendente, {
				tipo: "ERRO",
				idComando: null,
				erro: "SESSAO_INVALIDA",
			}).pendente?.idComando,
		).toBe("c1");
	});

	it("a sessão não muda o estado: o token fica no aparelho", () => {
		const estado = comVisao();

		expect(receber(estado, { tipo: "SESSAO", token: "t" })).toBe(estado);
	});

	it("INA-01: guarda quanto o relógio do servidor está à frente do aparelho", () => {
		const estado = abriu(estadoInicialSala(ID_SALA), false);

		const depois = receberDoServidor(
			estado,
			{ tipo: "VISAO", agora: 90_000, visao: visao() },
			60_000,
		);

		expect(depois.desvio).toBe(30_000);
	});

	it("INA-01: uma visão que demorou a ser lida não atrasa o contador", () => {
		const chegou = (estado: EstadoSala, servidor: number, aparelho: number) =>
			receberDoServidor(
				estado,
				{ tipo: "VISAO", agora: servidor, visao: visao() },
				aparelho,
			);
		const aberta = chegou(
			abriu(estadoInicialSala(ID_SALA), false),
			90_000,
			60_000,
		);

		// A página ficou 40 s parada no fundo antes de ler esta.
		const atrasada = chegou(aberta, 100_000, 110_000);
		expect(atrasada.desvio).toBe(30_000);

		// Uma conexão nova mede de novo: o relógio do aparelho pode ter mudado.
		const reaberta = abriu(fechou(atrasada, 1006), false);
		expect(chegou(reaberta, 200_000, 200_000).desvio).toBe(0);
	});

	it("ARQ-10: a versão incompatível leva à tela de recarga", () => {
		const estado = receber(comVisao(), {
			tipo: "VERSAO_INCOMPATIVEL",
			versaoServidor: 2,
		});

		expect(telaDaSala(estado)).toBe("versao-incompativel");
		expect(podeEnviar(estado)).toBe(false);
	});

	it.each(["SALA_EXPIRADA", "SALA_INEXISTENTE"] as const)(
		"ARQ-12: %s leva à tela de sala indisponível",
		(motivo) => {
			const estado = receber(comVisao(), { tipo: "SALA_INDISPONIVEL", motivo });

			expect(telaDaSala(estado)).toBe("indisponivel");
			expect(estado.indisponivel).toBe(motivo);
		},
	);

	it("o visitante durante a partida vê só 'partida em andamento'", () => {
		expect(telaDaSala(comVisao({ fase: "APOSTAS" }))).toBe(
			"partida-em-andamento",
		);
	});

	it("quem está sentado vê a partida, também quando a conexão cai", () => {
		const estado = comVisao({ fase: "APOSTAS", eu: "j1", mesa: mesaVazia });

		expect(telaDaSala(estado)).toBe("partida");
		expect(telaDaSala(fechou(estado, 1006))).toBe("partida");
	});

	it("um id com escape cortado começa como sala inexistente", () => {
		expect(estadoInicialSala("%E0").indisponivel).toBe("SALA_INEXISTENTE");
	});

	it("não envia com a conexão caída: o comando sairia antes do RECONECTAR", () => {
		const estado = fechou(comVisao(), 1006);

		expect(estado.conexao).toBe("reconectando");
		expect(telaDaSala(estado)).toBe("lobby");
		expect(podeEnviar(estado)).toBe(false);
		expect(podeEnviar(abriu(estado, false))).toBe(true);
	});

	it("SALA-08: com token, a visão de visitante da conexão nova fica guardada até a resposta do RECONECTAR", () => {
		const sentado = comVisao({
			eu: "j1",
			jogadores: [enzo],
		});
		const reaberto = abriu(fechou(sentado, 1006), true);

		const comVisitante = receber(reaberto, {
			tipo: "VISAO",
			agora: 0,
			visao: visao({ jogadores: [enzo] }),
		});
		expect(comVisitante.visao?.eu).toBe("j1");
		expect(podeEnviar(comVisitante)).toBe(false);

		const devolvido = receber(comVisitante, {
			tipo: "VISAO",
			agora: 0,
			visao: visao({ eu: "j1", jogadores: [enzo] }),
		});
		expect(devolvido.visao?.eu).toBe("j1");
		expect(devolvido.aguardandoAssento).toBe(false);
		expect(podeEnviar(devolvido)).toBe(true);
	});

	it("SALA-08: um token recusado mostra a visão de visitante guardada", () => {
		const reaberto = abriu(estadoInicialSala(ID_SALA), true);
		const comVisitante = receber(reaberto, {
			tipo: "VISAO",
			agora: 0,
			visao: visao({ versao: 4 }),
		});
		expect(telaDaSala(comVisitante)).toBe("conectando");

		const recusado = receber(comVisitante, {
			tipo: "ERRO",
			idComando: null,
			erro: "SESSAO_INVALIDA",
		});

		expect(recusado.visao?.versao).toBe(4);
		expect(recusado.visao?.eu).toBeNull();
		expect(podeEnviar(recusado)).toBe(true);
	});

	it("INA-04: quem foi removido com um comando pendente volta a poder entrar", () => {
		// O comando foi aplicado, mas a conexão caiu antes da resposta.
		const sentado = comVisao({ versao: 2, eu: "j1" });
		const enviado = {
			...sentado,
			pendente: montarComando(sentado, { tipo: "COBRIR" }, "c1"),
		};
		const reaberto = abriu(fechou(enviado, 1006), true);
		const comVisitante = receber(reaberto, {
			tipo: "VISAO",
			agora: 0,
			visao: visao({ versao: 4 }),
		});

		const recusado = receber(comVisitante, {
			tipo: "ERRO",
			idComando: null,
			erro: "SESSAO_INVALIDA",
		});

		expect(recusado.pendente).toBeNull();
		expect(podeEnviar(recusado)).toBe(true);
	});

	it("ARQ-10 e ARQ-12: os códigos de fechamento próprios encerram a sala mesmo sem a mensagem", () => {
		expect(
			telaDaSala(fechou(comVisao(), CODIGO_FECHAMENTO.VERSAO_INCOMPATIVEL)),
		).toBe("versao-incompativel");
		expect(
			telaDaSala(fechou(comVisao(), CODIGO_FECHAMENTO.SALA_INDISPONIVEL)),
		).toBe("indisponivel");
		const inexistente = receber(comVisao(), {
			tipo: "SALA_INDISPONIVEL",
			motivo: "SALA_INEXISTENTE",
		});
		expect(
			fechou(inexistente, CODIGO_FECHAMENTO.SALA_INDISPONIVEL).indisponivel,
		).toBe("SALA_INEXISTENTE");
	});
});

describe("SALA-09 reatribuir um assento", () => {
	const com = (estado: EstadoSala, mensagem: MensagemServidor) =>
		receber(estado, mensagem);
	const vista = (mudancas: Partial<VisaoJogador>): MensagemServidor => ({
		tipo: "VISAO",
		agora: 0,
		visao: visao(mudancas),
	});

	it("um código que não vale deixa quem abriu o link como visitante", () => {
		const aberta = abriu(estadoInicialSala(ID_SALA), true);
		const guardada = com(aberta, vista({ jogadores: [enzo] }));
		expect(guardada.visao).toBeNull();

		const depois = com(guardada, {
			tipo: "ERRO",
			idComando: null,
			erro: "CODIGO_INVALIDO",
		});

		expect(depois.aguardandoAssento).toBe(false);
		expect(depois.visao?.jogadores).toEqual([enzo]);
	});

	it("um link que espera as apostas deixa quem o abriu como visitante, até ele ganhar o assento", () => {
		const guardada = com(
			abriu(estadoInicialSala(ID_SALA), true),
			vista({ fase: "APOSTAS" }),
		);

		const espera = com(guardada, {
			tipo: "ERRO",
			idComando: null,
			erro: "LINK_BLOQUEADO",
		});

		expect(espera).toMatchObject({
			aguardandoAssento: false,
			linkBloqueado: true,
		});
		expect(telaDaSala(espera)).toBe("partida-em-andamento");
		// Uma visão ainda de visitante não acaba com a espera.
		expect(com(espera, vista({ fase: "APOSTAS" })).linkBloqueado).toBe(true);
		expect(com(espera, vista({ eu: "j1" })).linkBloqueado).toBe(false);
		// O líder gerou outro link, e este não abre mais.
		const trocado = com(espera, {
			tipo: "ERRO",
			idComando: null,
			erro: "CODIGO_INVALIDO",
		});
		expect(trocado.linkBloqueado).toBe(false);
		expect(abriu(espera, true).linkBloqueado).toBe(false);
	});

	it("o código que o líder pediu fica à vista até ele deixar a liderança", () => {
		const lider = com(
			abriu(estadoInicialSala(ID_SALA), false),
			vista({ eu: "j1", idLider: "j1" }),
		);
		const codigoDoAssento = { jogador: "j2", codigo: "abc" };
		const pedido = com(lider, { tipo: "CODIGO_ASSENTO", ...codigoDoAssento });
		expect(pedido.codigoDoAssento).toEqual(codigoDoAssento);

		expect(
			com(pedido, vista({ eu: "j1", idLider: "j1" })).codigoDoAssento,
		).toEqual(codigoDoAssento);
		expect(
			com(pedido, vista({ eu: "j1", idLider: "j2" })).codigoDoAssento,
		).toBeNull();
	});
});
