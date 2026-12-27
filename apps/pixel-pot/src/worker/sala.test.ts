import {
	evictDurableObject,
	runDurableObjectAlarm,
	runInDurableObject,
} from "cloudflare:test";
import { exports } from "cloudflare:workers";
import {
	aplicar,
	CODIGO_FECHAMENTO,
	CONFIGURACAO_PADRAO,
	CORES_FICHA,
	type Comando,
	type ComandoCliente,
	type Estado,
	estadoInicial,
	type MensagemServidor,
	PING,
	PONG,
	proximoPrazo,
	VERSAO_ESQUEMA,
	VERSAO_PROTOCOLO,
	VISITANTES_DEMAIS,
} from "@pixel-pot/engine";
import { getServerByName } from "partyserver";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Limpeza } from "./persistencia.ts";
import { MAXIMO_VISITANTES, type Sala } from "./sala.ts";

const BASE = "http://localhost";

async function criarSala(): Promise<string> {
	const resposta = await exports.default.fetch(
		new Request(`${BASE}/api/salas`, { method: "POST" }),
	);
	expect(resposta.status).toBe(201);
	const { idSala } = await resposta.json<{ idSala: string }>();
	return idSala;
}

function stubDa(idSala: string): Promise<DurableObjectStub<Sala>> {
	return getServerByName(exports.Sala, idSala);
}

/** Um cliente de WebSocket que guarda as mensagens numa fila. */
class Cliente {
	readonly #fila: MensagemServidor[] = [];
	readonly #esperando: ((mensagem: MensagemServidor) => void)[] = [];
	readonly fechamento: Promise<number>;

	constructor(readonly socket: WebSocket) {
		socket.addEventListener("message", (evento) => {
			if (evento.data === PONG) {
				return;
			}
			const mensagem = JSON.parse(evento.data as string) as MensagemServidor;
			const resolver = this.#esperando.shift();
			if (resolver) {
				resolver(mensagem);
			} else {
				this.#fila.push(mensagem);
			}
		});
		this.fechamento = new Promise((resolver) => {
			socket.addEventListener("close", (evento) => resolver(evento.code));
		});
	}

	/** A próxima mensagem do servidor (falha o teste depois de 2 s). */
	proxima(): Promise<MensagemServidor> {
		const pronta = this.#fila.shift();
		if (pronta) {
			return Promise.resolve(pronta);
		}
		return new Promise((resolver, rejeitar) => {
			const limite = setTimeout(
				() => rejeitar(new Error("nenhuma mensagem do servidor")),
				2_000,
			);
			this.#esperando.push((mensagem) => {
				clearTimeout(limite);
				resolver(mensagem);
			});
		});
	}

	enviar(mensagem: unknown): void {
		this.socket.send(
			typeof mensagem === "string" ? mensagem : JSON.stringify(mensagem),
		);
	}

	/** Envia um comando e devolve o idComando usado. */
	comando(
		versao: number,
		comando: ComandoCliente,
		idComando: string = crypto.randomUUID(),
	): string {
		this.enviar({ tipo: "COMANDO", idComando, versao, comando });
		return idComando;
	}
}

/** Conecta como o cliente faz, com a versão do protocolo na URL (ARQ-10). */
async function conectar(
	idSala: string,
	consulta = `?v=${VERSAO_PROTOCOLO}`,
): Promise<Cliente> {
	const resposta = await exports.default.fetch(
		new Request(`${BASE}/parties/sala/${idSala}${consulta}`, {
			headers: { Upgrade: "websocket" },
		}),
	);
	const socket = resposta.webSocket;
	if (!socket) {
		throw new Error(`sem WebSocket: ${resposta.status}`);
	}
	socket.accept();
	return new Cliente(socket);
}

async function visaoDe(cliente: Cliente) {
	const mensagem = await cliente.proxima();
	if (mensagem.tipo !== "VISAO") {
		throw new Error(`esperava a visão, veio ${JSON.stringify(mensagem)}`);
	}
	return mensagem.visao;
}

/** O token da sessão que o servidor manda a quem ganhou um assento. */
async function sessaoDe(cliente: Cliente): Promise<string> {
	const mensagem = await cliente.proxima();
	if (mensagem.tipo !== "SESSAO") {
		throw new Error(`esperava a sessão, veio ${JSON.stringify(mensagem)}`);
	}
	return mensagem.token;
}

const NADA_GRAVADO = { tabelas: [], nome: undefined };

/** As tabelas e o nome que o partyserver grava, num Durable Object. */
function gravadoEm(idSala: string) {
	// Um stub sem o setName do partyserver, para não gravar o nome aqui.
	const stub = exports.Sala.get(exports.Sala.idFromName(idSala));
	return runInDurableObject(stub, async (_sala: Sala, estado) => ({
		tabelas: estado.storage.sql
			.exec(
				"SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_%' ESCAPE '\\' AND name NOT LIKE 'sqlite%'",
			)
			.toArray(),
		nome: await estado.storage.get("__ps_name"),
	}));
}

function contar(stub: DurableObjectStub<Sala>, tabela: string) {
	return runInDurableObject(
		stub,
		(_sala: Sala, estado) =>
			estado.storage.sql
				.exec<{ n: number }>(`SELECT count(*) AS n FROM ${tabela}`)
				.one().n,
	);
}

describe("SALA-12 criar a sala", () => {
	it("POST /api/salas cria a sala com o estado inicial", async () => {
		const idSala = await criarSala();
		const stub = await stubDa(idSala);

		const estado = await runInDurableObject(stub, (sala: Sala) =>
			sala.persistencia.lerEstado(),
		);

		expect(estado).toEqual(estadoInicial(idSala));
	});

	it("o ID da sala é longo e aleatório", async () => {
		const ids = await Promise.all([criarSala(), criarSala(), criarSala()]);

		expect(new Set(ids).size).toBe(3);
		for (const id of ids) {
			expect(id).toMatch(/^[A-Za-z0-9_-]{22}$/);
		}
	});
});

describe("ARQ-01 cano genérico", () => {
	it("ao conectar, recebe a visão do lobby sem assento", async () => {
		const cliente = await conectar(await criarSala());

		const visao = await visaoDe(cliente);

		expect(visao.eu).toBeNull();
		expect(visao.jogadores).toEqual([]);
	});

	it("aplica o comando e manda a cada conexão a visão dela", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		const ana = await conectar(idSala);
		await visaoDe(enzo);
		await visaoDe(ana);

		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		const deEnzo = await visaoDe(enzo);
		const deAna = await visaoDe(ana);

		expect(deEnzo.eu).not.toBeNull();
		expect(deEnzo.idLider).toBe(deEnzo.eu);
		expect(deAna.eu).toBeNull();
		expect(deAna.jogadores).toEqual([
			{
				id: deEnzo.eu,
				apelido: "Enzo",
				cor: expect.toBeOneOf([...CORES_FICHA]),
				conectado: true,
			},
		]);
	});

	it("o erro de um comando recusado vai só para quem o enviou", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		const ana = await conectar(idSala);
		await visaoDe(enzo);
		await visaoDe(ana);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);
		await visaoDe(ana);

		const idComando = ana.comando(1, { tipo: "ENTRAR", apelido: "enzo" });
		ana.comando(1, { tipo: "ENTRAR", apelido: "Ana" });

		expect(await ana.proxima()).toEqual({
			tipo: "ERRO",
			idComando,
			erro: "APELIDO_EM_USO",
		});
		// A próxima mensagem de Enzo já é a visão do segundo ENTRAR de Ana.
		expect((await visaoDe(enzo)).jogadores).toHaveLength(2);
	});

	it("uma mensagem fora do protocolo é recusada", async () => {
		const cliente = await conectar(await criarSala());
		await visaoDe(cliente);

		cliente.enviar("isto não é JSON");
		cliente.enviar({ tipo: "COMANDO", comando: { tipo: "ENTRAR" } });

		const esperado = {
			tipo: "ERRO",
			idComando: null,
			erro: "MENSAGEM_INVALIDA",
		};
		expect(await cliente.proxima()).toEqual(esperado);
		expect(await cliente.proxima()).toEqual(esperado);
	});
});

describe("ARQ-04 e ARQ-11 log de eventos e formato da persistência", () => {
	it("cada comando grava o estado e o evento, com horário, semente e versão", async () => {
		const idSala = await criarSala();
		const cliente = await conectar(idSala);
		await visaoDe(cliente);

		const idComando = cliente.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(cliente);
		await visaoDe(cliente);

		const stub = await stubDa(idSala);
		const evento = await runInDurableObject(stub, (_sala: Sala, estado) =>
			estado.storage.sql
				.exec<Record<string, string | number>>("SELECT * FROM eventos")
				.one(),
		);
		expect(evento).toMatchObject({
			id_comando: idComando,
			partida: 0,
			versao: 1,
		});
		expect(JSON.parse(evento.comando as string)).toMatchObject({
			tipo: "ENTRAR",
			apelido: "Enzo",
			versao: 0,
		});
		expect(typeof evento.agora).toBe("number");
		expect(typeof evento.semente).toBe("number");
	});

	it("estado, eventos e sessoes são gravados na mesma transação", async () => {
		const idSala = await criarSala();
		const stub = await stubDa(idSala);
		const inicial = estadoInicial(idSala);
		const novo: Estado = {
			...inicial,
			versao: 1,
			jogadores: [{ id: "j1", apelido: "Enzo", cor: "azul" }],
		};
		const evento = {
			idComando: "c1",
			comando: {
				tipo: "ENTRAR" as const,
				idJogador: "j1",
				apelido: "Enzo",
				versao: 0,
			},
			agora: 1,
			semente: 1,
			conectados: ["j1"],
			partida: 0,
			versao: 1,
		};

		await runInDurableObject(stub, (sala: Sala) => {
			sala.persistencia.gravar(novo, evento, { token: "t1", idJogador: "j1" });
		});
		expect(await contar(stub, "eventos")).toBe(1);
		expect(await contar(stub, "sessoes")).toBe(1);

		// O mesmo idComando viola a tabela eventos: nada da transação fica.
		const falhou = await runInDurableObject(stub, (sala: Sala) => {
			try {
				sala.persistencia.gravar({ ...inicial, versao: 2 }, evento, {
					token: "t2",
					idJogador: "j2",
				});
				return false;
			} catch {
				return true;
			}
		});

		expect(falhou).toBe(true);
		expect(await contar(stub, "sessoes")).toBe(1);
		expect(
			await runInDurableObject(stub, (sala: Sala) =>
				sala.persistencia.lerEstado(),
			),
		).toEqual(novo);
	});

	it("o estado é relido do SQLite depois de recriar a instância", async () => {
		const idSala = await criarSala();
		const cliente = await conectar(idSala);
		await visaoDe(cliente);
		cliente.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(cliente);
		await visaoDe(cliente);

		await evictDurableObject(await stubDa(idSala), { webSockets: "close" });
		const outro = await conectar(idSala);

		const visao = await visaoDe(outro);
		expect(visao.versao).toBe(1);
		expect(visao.jogadores.map((j) => j.apelido)).toEqual(["Enzo"]);
	});
});

/** Dois jogadores sentados, com o líder primeiro, e o jogo começado. */
async function partidaComDois(
	idSala: string,
	/**
	 * Os ligados na sala: nenhum, a não ser que o teste trate de compras. Com
	 * algum, a rodada começa por elas.
	 */
	aprimoramentos: string[] = [],
) {
	const enzo = await conectar(idSala);
	await visaoDe(enzo);
	enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
	const deEnzo = await sessaoDe(enzo);
	await visaoDe(enzo);
	const ana = await conectar(idSala);
	await visaoDe(ana);
	ana.comando(1, { tipo: "ENTRAR", apelido: "Ana" });
	const deAna = await sessaoDe(ana);
	await visaoDe(ana);
	await visaoDe(enzo);
	const configuracao = { ...CONFIGURACAO_PADRAO, aprimoramentos };
	enzo.comando(2, { tipo: "CONFIGURAR_SALA", configuracao });
	await visaoDe(enzo);
	const { versao } = await visaoDe(ana);
	enzo.comando(versao, { tipo: "COMECAR_JOGO" });
	return { enzo, ana, tokens: { enzo: deEnzo, ana: deAna } };
}

describe("ARQ-04 a partida no log de eventos", () => {
	it("o log separa o lobby (0) da primeira partida (1)", async () => {
		const idSala = await criarSala();
		const { enzo } = await partidaComDois(idSala);
		await visaoDe(enzo);

		const eventos = await runInDurableObject(
			await stubDa(idSala),
			(_sala: Sala, estado) =>
				estado.storage.sql
					.exec<{ partida: number; comando: string }>(
						"SELECT partida, comando FROM eventos ORDER BY seq",
					)
					.toArray(),
		);

		expect(
			eventos.map(({ partida, comando }) => [
				partida,
				JSON.parse(comando).tipo,
			]),
		).toEqual([
			[0, "ENTRAR"],
			[0, "ENTRAR"],
			[0, "CONFIGURAR_SALA"],
			[1, "COMECAR_JOGO"],
		]);
	});

	it("SALA-14: a nova partida na mesma sala é a segunda no log", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await partidaComDois(idSala);
		const { eu, mesa, versao } = await visaoDe(enzo);
		// Quem tem a vez aposta tudo, o outro cobre, e Enzo, o líder, leva tudo.
		const clientes = mesa?.vez === eu ? [enzo, ana] : [ana, enzo];
		clientes[0]?.comando(versao, { tipo: "MAXIMO" });
		await visaoDe(enzo);
		clientes[1]?.comando(versao + 1, { tipo: "COBRIR" });
		await visaoDe(enzo);
		enzo.comando(versao + 2, { tipo: "INICIAR_RODADA_REAL" });
		await visaoDe(enzo);
		enzo.comando(versao + 3, {
			tipo: "DECLARAR_VENCEDORES",
			vencedores: [eu ?? ""],
		});

		const fim = await visaoDe(enzo);
		expect(fim).toMatchObject({ fase: "FIM", mesa: { vencedores: [eu] } });

		enzo.comando(versao + 4, { tipo: "NOVA_PARTIDA" });
		expect(await visaoDe(enzo)).toMatchObject({ fase: "LOBBY", mesa: null });
		enzo.comando(versao + 5, { tipo: "COMECAR_JOGO" });
		expect(await visaoDe(enzo)).toMatchObject({
			fase: "APOSTAS",
			mesa: { rodada: 1, pote: 20, ultimaRodada: null },
		});

		const comecos = await runInDurableObject(
			await stubDa(idSala),
			(_sala: Sala, estado) =>
				estado.storage.sql
					.exec<{ partida: number }>(
						"SELECT partida FROM eventos WHERE comando LIKE '%COMECAR_JOGO%' ORDER BY seq",
					)
					.toArray(),
		);
		expect(comecos.map(({ partida }) => partida)).toEqual([1, 2]);
	});
});

describe("ORD-01 e APO-11 a mesma partida para todos", () => {
	it("todos os sentados veem a mesma ordem, os saldos e o pote com o ante", async () => {
		const { enzo, ana } = await partidaComDois(await criarSala());

		const deEnzo = await visaoDe(enzo);
		const deAna = await visaoDe(ana);

		expect(deEnzo.mesa).toMatchObject({ rodada: 1, pote: 20 });
		expect(deEnzo.mesa?.lugares.map(({ saldo }) => saldo)).toEqual([490, 490]);
		expect(deAna.mesa).toEqual(deEnzo.mesa);
	});
});

describe("INA-04 e LID-03 controles do líder", () => {
	it("o removido vira visitante, e o token dele não vale mais", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);
		const ana = await conectar(idSala);
		await visaoDe(ana);
		ana.comando(1, { tipo: "ENTRAR", apelido: "Ana" });
		const token = await sessaoDe(ana);
		const { eu } = await visaoDe(ana);
		await visaoDe(enzo);

		enzo.comando(2, { tipo: "REMOVER_JOGADOR", jogador: eu ?? "" });

		expect(await visaoDe(ana)).toMatchObject({
			eu: null,
			jogadores: [{ apelido: "Enzo" }],
		});
		ana.enviar({ tipo: "RECONECTAR", token });
		expect(await ana.proxima()).toMatchObject({
			tipo: "ERRO",
			erro: "SESSAO_INVALIDA",
		});

		// Pela mesma conexão, ele pode entrar de novo, com um token novo.
		ana.comando(3, { tipo: "ENTRAR", apelido: "Ana" });
		expect(await sessaoDe(ana)).not.toBe(token);
		await visaoDe(ana);
		expect(await contar(await stubDa(idSala), "sessoes")).toBe(2);
	});

	it("SALA-16: quem sai vira visitante, sem token, e a liderança passa a quem está conectado", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await partidaComDois(idSala);
		const { jogadores, eu, versao } = await visaoDe(enzo);
		const outro = jogadores.find(({ id }) => id !== eu)?.id ?? "";
		await visaoDe(ana);

		enzo.comando(versao, { tipo: "SAIR_DA_SALA" });

		expect(await visaoDe(enzo)).toMatchObject({
			fase: "FIM",
			eu: null,
			mesa: null,
		});
		expect(await visaoDe(ana)).toMatchObject({
			fase: "FIM",
			idLider: outro,
			jogadores: [{ id: outro }],
			mesa: { vencedores: [outro] },
		});
	});

	it("a liderança não passa a quem fechou a conexão", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await partidaComDois(idSala);
		const { jogadores, eu, versao } = await visaoDe(enzo);
		const outro = jogadores.find(({ id }) => id !== eu)?.id ?? "";

		enzo.comando(versao, { tipo: "PASSAR_LIDERANCA", jogador: outro });
		expect((await visaoDe(enzo)).idLider).toBe(outro);
		await visaoDe(ana);
		expect((await visaoDe(ana)).idLider).toBe(outro);

		enzo.socket.close();
		// O fechamento chega ao servidor depois; o comando, só então.
		const stub = await stubDa(idSala);
		await expect
			.poll(() =>
				runInDurableObject(
					stub,
					(_sala: Sala, estado) => estado.getWebSockets().length,
				),
			)
			.toBe(1);
		// ARQ-09: o servidor nota a queda na hora, sem subir a versao.
		const { jogadores: depois } = await visaoDe(ana);
		expect(depois.find(({ id }) => id === eu)?.conectado).toBe(false);
		ana.comando(versao + 1, { tipo: "PASSAR_LIDERANCA", jogador: eu ?? "" });

		expect(await ana.proxima()).toMatchObject({
			tipo: "ERRO",
			erro: "NOVO_LIDER_DESCONECTADO",
		});
	});
});

describe("CONF-04 comando repetido", () => {
	it("um idComando repetido é descartado", async () => {
		const idSala = await criarSala();
		const cliente = await conectar(idSala);
		await visaoDe(cliente);

		const idComando = cliente.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(cliente);
		await visaoDe(cliente);
		cliente.comando(0, { tipo: "ENTRAR", apelido: "Enzo" }, idComando);
		cliente.comando(1, { tipo: "TROCAR_APELIDO", apelido: "Zé" });

		// Sem ERRO para o repetido: a próxima mensagem já é a do comando seguinte.
		const visao = await visaoDe(cliente);
		expect(visao.versao).toBe(2);
		expect(await contar(await stubDa(idSala), "eventos")).toBe(2);
	});

	it("um comando do sistema fica no log sem jogador, e o seu idComando não senta ninguém", async () => {
		const idSala = await criarSala();
		await partidaComDois(idSala);
		const idComando = crypto.randomUUID();
		await runInDurableObject(await stubDa(idSala), (sala: Sala) => {
			const estado = sala.persistencia.lerEstado() as Estado;
			const agora = estado.mesa?.rodada?.prazo ?? 0;
			const comando = {
				tipo: "TEMPO_ESGOTADO",
				versao: estado.versao,
			} as const;
			const resultado = aplicar(estado, comando, { agora, conectados: [] });
			if (!resultado.ok) {
				throw new Error(resultado.erro);
			}
			const { partida, versao } = resultado.estado;
			sala.persistencia.gravar(resultado.estado, {
				idComando,
				comando,
				agora,
				semente: 0,
				conectados: [],
				partida,
				versao,
			});
		});

		const visitante = await conectar(idSala);
		await visaoDe(visitante);
		visitante.comando(4, { tipo: "SAIR" }, idComando);
		visitante.comando(3, { tipo: "SAIR" });

		// O repetido é ignorado: a primeira resposta já é a do comando seguinte.
		expect(await visitante.proxima()).toMatchObject({
			tipo: "ERRO",
			erro: "VERSAO_ANTIGA",
		});
	});
});

describe("CONF-04 e SALA-02 entrar ao mesmo tempo", () => {
	it("quatro pessoas que tocam em Entrar juntas entram todas", async () => {
		const idSala = await criarSala();
		const clientes = await Promise.all(
			["Enzo", "Ana", "Bia", "Zé"].map(async (apelido) => {
				const cliente = await conectar(idSala);
				await visaoDe(cliente);
				return { cliente, apelido };
			}),
		);

		// Todas viram a sala vazia: os quatro comandos levam a versao 0.
		for (const { cliente, apelido } of clientes) {
			cliente.comando(0, { tipo: "ENTRAR", apelido });
		}

		for (const { cliente, apelido } of clientes) {
			let mensagem = await cliente.proxima();
			while (
				mensagem.tipo === "SESSAO" ||
				(mensagem.tipo === "VISAO" && mensagem.visao.jogadores.length < 4)
			) {
				mensagem = await cliente.proxima();
			}
			if (mensagem.tipo !== "VISAO") {
				throw new Error(`recusou ${apelido}: ${JSON.stringify(mensagem)}`);
			}
			const { visao } = mensagem;
			const eu = visao.jogadores.find(({ id }) => id === visao.eu);
			expect(eu?.apelido).toBe(apelido);
		}
	});
});

describe("CONF-04 e SALA-08 reenvio do ENTRAR depois de uma queda", () => {
	it("quem reenvia o ENTRAR depois de ser removido fica sabendo que não tem mais o assento", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);
		const ana = await conectar(idSala);
		await visaoDe(ana);
		const idComando = ana.comando(1, { tipo: "ENTRAR", apelido: "Ana" });
		await sessaoDe(ana);
		const { eu } = await visaoDe(ana);
		await visaoDe(enzo);
		enzo.comando(2, { tipo: "REMOVER_JOGADOR", jogador: eu ?? "" });
		await visaoDe(enzo);

		const depois = await conectar(idSala);
		await visaoDe(depois);
		depois.comando(1, { tipo: "ENTRAR", apelido: "Ana" }, idComando);

		// Sem a resposta, o botão de entrar ficaria travado à espera dela.
		expect(await depois.proxima()).toEqual({
			tipo: "ERRO",
			idComando,
			erro: "SESSAO_INVALIDA",
		});
	});

	it("quem caiu antes do token e reenvia o ENTRAR volta ao assento com o token", async () => {
		const idSala = await criarSala();
		const antes = await conectar(idSala);
		await visaoDe(antes);
		const idComando = antes.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		const token = await sessaoDe(antes);
		const { eu } = await visaoDe(antes);
		antes.socket.close();

		// O token se perdeu na queda: a conexão nova reenvia o mesmo comando.
		const depois = await conectar(idSala);
		await visaoDe(depois);
		depois.comando(0, { tipo: "ENTRAR", apelido: "Enzo" }, idComando);

		expect(await sessaoDe(depois)).toBe(token);
		expect((await visaoDe(depois)).eu).toBe(eu);
		// O ENTRAR não foi aplicado de novo: o resto do log é a queda e a volta.
		const tipos = await runInDurableObject(
			await stubDa(idSala),
			(_sala: Sala, estado) =>
				estado.storage.sql
					.exec<{ comando: string }>("SELECT comando FROM eventos")
					.toArray()
					.map(({ comando }) => (JSON.parse(comando) as Comando).tipo),
		);
		expect(tipos.filter((tipo) => tipo !== "VERIFICAR_PRESENCA")).toEqual([
			"ENTRAR",
		]);
	});
});

describe("ARQ-12 versão do esquema ao carregar", () => {
	it("uma versaoEsquema desconhecida leva a 'sala expirou' e descarta a sala", async () => {
		const idSala = await criarSala();
		const stub = await stubDa(idSala);
		await runInDurableObject(stub, (_sala: Sala, estado) => {
			const antigo = {
				...estadoInicial(idSala),
				versaoEsquema: VERSAO_ESQUEMA + 1,
			};
			estado.storage.sql.exec(
				"UPDATE estado SET json = ? WHERE id = 1",
				JSON.stringify(antigo),
			);
		});

		const cliente = await conectar(idSala);

		expect(await cliente.proxima()).toEqual({
			tipo: "SALA_INDISPONIVEL",
			motivo: "SALA_EXPIRADA",
		});
		const depois = await conectar(idSala);
		expect(await depois.proxima()).toEqual({
			tipo: "SALA_INDISPONIVEL",
			motivo: "SALA_INEXISTENTE",
		});
	});

	it("uma sala que expira durante a conversa avisa todas as conexões", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		const ana = await conectar(idSala);
		await visaoDe(enzo);
		await visaoDe(ana);
		await runInDurableObject(await stubDa(idSala), (_sala: Sala, estado) => {
			estado.storage.sql.exec("UPDATE estado SET json = '{}' WHERE id = 1");
		});

		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });

		const expirou = { tipo: "SALA_INDISPONIVEL", motivo: "SALA_EXPIRADA" };
		expect(await enzo.proxima()).toEqual(expirou);
		expect(await ana.proxima()).toEqual(expirou);
	});
});

describe("SALA_INEXISTENTE", () => {
	/** Um id no formato certo, mas de uma sala que nunca foi criada. */
	const ID_SEM_SALA = "AAAAAAAAAAAAAAAAAAAAAA";

	it("conectar a uma sala que não existe é recusado", async () => {
		const cliente = await conectar(ID_SEM_SALA);

		expect(await cliente.proxima()).toEqual({
			tipo: "SALA_INDISPONIVEL",
			motivo: "SALA_INEXISTENTE",
		});
		expect(await cliente.fechamento).toBe(CODIGO_FECHAMENTO.SALA_INDISPONIVEL);
	});

	it("o link antigo não recria a sala nem deixa nada gravado", async () => {
		const idSala = "BBBBBBBBBBBBBBBBBBBBBB";
		const cliente = await conectar(idSala);
		await cliente.proxima();

		expect(await gravadoEm(idSala)).toEqual(NADA_GRAVADO);
	});

	it("um id fora do formato nem chega a uma sala", async () => {
		const resposta = await exports.default.fetch(
			new Request(`${BASE}/parties/sala/sala-velha`, {
				headers: { Upgrade: "websocket" },
			}),
		);

		expect(resposta.status).toBe(404);
	});

	it("um pedido sem WebSocket não chega à sala nem deixa nada gravado", async () => {
		const idSala = "DDDDDDDDDDDDDDDDDDDDDD";
		for (const method of ["GET", "POST"]) {
			const resposta = await exports.default.fetch(
				new Request(`${BASE}/parties/sala/${idSala}`, { method }),
			);
			expect(resposta.status).toBe(404);
		}
		expect(await gravadoEm(idSala)).toEqual(NADA_GRAVADO);
	});
});

describe("ARQ-10 versão do protocolo no handshake", () => {
	it.each([
		["sem a versão", ""],
		["com uma versão antiga", `?v=${VERSAO_PROTOCOLO - 1}`],
		["com uma versão que o servidor não conhece", `?v=${VERSAO_PROTOCOLO + 1}`],
	])("recusa a conexão %s, com o código próprio", async (_caso, consulta) => {
		const cliente = await conectar(await criarSala(), consulta);

		expect(await cliente.proxima()).toEqual({
			tipo: "VERSAO_INCOMPATIVEL",
			versaoServidor: VERSAO_PROTOCOLO,
		});
		expect(await cliente.fechamento).toBe(
			CODIGO_FECHAMENTO.VERSAO_INCOMPATIVEL,
		);
	});

	it("a versão é conferida antes da sala, sem deixar nada gravado", async () => {
		const idSala = "CCCCCCCCCCCCCCCCCCCCCC";
		const cliente = await conectar(idSala, "?v=0");

		expect((await cliente.proxima()).tipo).toBe("VERSAO_INCOMPATIVEL");
		await cliente.fechamento;
		expect(await gravadoEm(idSala)).toEqual(NADA_GRAVADO);
	});
});

describe("SALA-08 token da sessão", () => {
	it("o ENTRAR traz o token só para quem entrou, antes da visão", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		const ana = await conectar(idSala);
		await visaoDe(enzo);
		await visaoDe(ana);

		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });

		expect(await sessaoDe(enzo)).toMatch(/^[A-Za-z0-9_-]{43}$/);
		await visaoDe(enzo);
		// Ana recebe só a visão nova, sem token.
		expect((await visaoDe(ana)).jogadores).toHaveLength(1);
	});

	it("o token sai só quando a conexão ganha o assento, não a cada comando", async () => {
		const cliente = await conectar(await criarSala());
		await visaoDe(cliente);
		cliente.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(cliente);
		await visaoDe(cliente);

		cliente.comando(1, { tipo: "TROCAR_APELIDO", apelido: "Zé" });

		expect((await cliente.proxima()).tipo).toBe("VISAO");
	});

	it("o RECONECTAR com o token volta ao mesmo assento", async () => {
		const idSala = await criarSala();
		const antes = await conectar(idSala);
		await visaoDe(antes);
		antes.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		const token = await sessaoDe(antes);
		const { eu, jogadores } = await visaoDe(antes);
		antes.socket.close();

		const depois = await conectar(idSala);
		expect((await visaoDe(depois)).eu).toBeNull();
		depois.enviar({ tipo: "RECONECTAR", token });

		const visao = await visaoDe(depois);
		expect(visao.eu).toBe(eu);
		expect(visao.idLider).toBe(eu);
		// O assento é o mesmo: o comando seguinte vale para Enzo.
		depois.comando(1, { tipo: "TROCAR_APELIDO", apelido: "Zé" });
		expect((await visaoDe(depois)).jogadores).toEqual([
			{ ...jogadores[0], id: eu, apelido: "Zé" },
		]);
	});

	it("o RECONECTAR volta ao assento depois de recriar a instância", async () => {
		const idSala = await criarSala();
		const antes = await conectar(idSala);
		await visaoDe(antes);
		antes.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		const token = await sessaoDe(antes);
		const { eu } = await visaoDe(antes);

		await evictDurableObject(await stubDa(idSala), { webSockets: "close" });
		const depois = await conectar(idSala);
		await visaoDe(depois);
		depois.enviar({ tipo: "RECONECTAR", token });

		expect((await visaoDe(depois)).eu).toBe(eu);
	});

	it("um token desconhecido é recusado, e a conexão segue visitante", async () => {
		const idSala = await criarSala();
		const cliente = await conectar(idSala);
		await visaoDe(cliente);

		cliente.enviar({ tipo: "RECONECTAR", token: "token-que-nao-existe" });

		expect(await cliente.proxima()).toEqual({
			tipo: "ERRO",
			idComando: null,
			erro: "SESSAO_INVALIDA",
		});
		cliente.comando(0, { tipo: "TROCAR_APELIDO", apelido: "Zé" });
		expect((await cliente.proxima()).tipo).toBe("ERRO");
	});

	it("o token de outra sala não vale nesta", async () => {
		const outra = await conectar(await criarSala());
		await visaoDe(outra);
		outra.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		const token = await sessaoDe(outra);

		const cliente = await conectar(await criarSala());
		await visaoDe(cliente);
		cliente.enviar({ tipo: "RECONECTAR", token });

		expect((await cliente.proxima()).tipo).toBe("ERRO");
	});

	it("o token fica em sessoes e nunca em eventos", async () => {
		const idSala = await criarSala();
		const cliente = await conectar(idSala);
		await visaoDe(cliente);
		cliente.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		const token = await sessaoDe(cliente);
		const { eu } = await visaoDe(cliente);
		cliente.comando(1, { tipo: "TROCAR_APELIDO", apelido: "Zé" });
		await visaoDe(cliente);

		const tabelas = await runInDurableObject(
			await stubDa(idSala),
			(_sala: Sala, estado) => ({
				sessoes: estado.storage.sql.exec("SELECT * FROM sessoes").toArray(),
				eventos: estado.storage.sql.exec("SELECT * FROM eventos").toArray(),
				estado: estado.storage.sql.exec("SELECT * FROM estado").toArray(),
			}),
		);
		expect(tabelas.sessoes).toEqual([
			{ token, id_jogador: eu, tipo: "ENTRADA" },
		]);
		expect(tabelas.eventos).toHaveLength(2);
		expect(JSON.stringify(tabelas.eventos)).not.toContain(token);
		expect(JSON.stringify(tabelas.estado)).not.toContain(token);
	});
});

describe("SALA-09 reatribuir um assento", () => {
	/** Uma partida de dois nas apostas, com quem lidera, o outro e o id dele. */
	async function nasApostas() {
		const idSala = await criarSala();
		const { enzo, ana, tokens } = await partidaComDois(idSala);
		const { jogadores, eu, mesa } = await visaoDe(enzo);
		await visaoDe(ana);
		const deAna = jogadores.find(({ id }) => id !== eu)?.id ?? "";
		const vez = mesa?.vez;
		return { idSala, enzo, ana, tokens, deEnzo: eu ?? "", deAna, vez };
	}

	/** Os dois passam, e o link volta a abrir. */
	async function fecharApostas({
		enzo,
		ana,
		deEnzo,
		vez,
	}: Awaited<ReturnType<typeof nasApostas>>) {
		const ordem = vez === deEnzo ? [enzo, ana] : [ana, enzo];
		for (const [i, cliente] of ordem.entries()) {
			cliente.comando(4 + i, { tipo: "PASSAR" });
			await visaoDe(enzo);
			await visaoDe(ana);
		}
	}

	/** O mesmo, com as apostas já fechadas: o link abre. */
	async function preparar() {
		const partida = await nasApostas();
		await fecharApostas(partida);
		return partida;
	}

	async function pedirCodigo(lider: Cliente, jogador: string) {
		lider.enviar({ tipo: "REATRIBUIR_ASSENTO", jogador });
		const mensagem = await lider.proxima();
		if (mensagem.tipo !== "CODIGO_ASSENTO") {
			throw new Error(`esperava o código, veio ${JSON.stringify(mensagem)}`);
		}
		expect(mensagem.jogador).toBe(jogador);
		return mensagem.codigo;
	}

	/** Uma conexão nova que abre o link, já depois da visão de visitante. */
	async function abrirLink(
		idSala: string,
		codigo: string,
		/** O token do aparelho, se ele já tem um assento. */
		token?: string,
		/** O que o aparelho cria para o assento do link. */
		criado: string = crypto.randomUUID(),
	) {
		const cliente = await conectar(idSala);
		await visaoDe(cliente);
		const link = { codigo, token: criado };
		cliente.enviar({ tipo: "RECONECTAR", token, link });
		return cliente;
	}

	const erro = (codigo: string) => ({
		tipo: "ERRO",
		idComando: null,
		erro: codigo,
	});

	it("o link liga outro aparelho ao assento, e o antigo o perde na hora", async () => {
		const { idSala, enzo, ana, tokens, deAna } = await preparar();
		const codigo = await pedirCodigo(enzo, deAna);

		// Gerar o link não tira ninguém: o token antigo ainda vale.
		const ainda = await conectar(idSala);
		await visaoDe(ainda);
		ainda.enviar({ tipo: "RECONECTAR", token: tokens.ana });
		expect((await visaoDe(ainda)).eu).toBe(deAna);

		const novo = await abrirLink(idSala, codigo);

		const token = await sessaoDe(novo);
		const visao = await visaoDe(novo);
		expect(visao.eu).toBe(deAna);
		expect(visao.mesa?.lugares).toHaveLength(2);
		for (const antigo of [ana, ainda]) {
			expect(await visaoDe(antigo)).toMatchObject({ eu: null, mesa: null });
		}
		// O token antigo não vale mais, e o novo, sim.
		ana.enviar({ tipo: "RECONECTAR", token: tokens.ana });
		expect(await ana.proxima()).toEqual(erro("SESSAO_INVALIDA"));
		const devolta = await conectar(idSala);
		await visaoDe(devolta);
		devolta.enviar({ tipo: "RECONECTAR", token });
		expect((await visaoDe(devolta)).eu).toBe(deAna);
	});

	it("APR-09: nas apostas o link não abre, e continua valendo para depois", async () => {
		const partida = await nasApostas();
		const { idSala, enzo, ana, tokens, deAna } = partida;
		const codigo = await pedirCodigo(enzo, deAna);

		const curioso = await abrirLink(idSala, codigo);

		expect(await curioso.proxima()).toEqual(erro("LINK_BLOQUEADO"));
		curioso.socket.close();
		// Quem tem o assento não perde nada, nem o token.
		ana.enviar({ tipo: "RECONECTAR", token: tokens.ana });
		expect((await visaoDe(ana)).eu).toBe(deAna);

		await fecharApostas(partida);
		const novo = await abrirLink(idSala, codigo);
		await sessaoDe(novo);
		expect((await visaoDe(novo)).eu).toBe(deAna);
	});

	it("APR-09: nas compras o link não abre, nem para o assento do líder", async () => {
		const idSala = await criarSala();
		const { enzo } = await partidaComDois(idSala, ["carta-aberta"]);
		const { fase, jogadores } = await visaoDe(enzo);
		expect(fase).toBe("COMPRAS");
		expect(jogadores).toHaveLength(2);

		for (const { id } of jogadores) {
			const codigo = await pedirCodigo(enzo, id);
			const curioso = await abrirLink(idSala, codigo);
			expect(await curioso.proxima()).toEqual(erro("LINK_BLOQUEADO"));
		}
	});

	it("quem espera com o link entra na virada, mesmo se a rodada acaba sem rodada real", async () => {
		const partida = await nasApostas();
		const { idSala, enzo, ana, deEnzo, deAna, vez } = partida;
		const codigo = await pedirCodigo(enzo, deAna);
		const criado = crypto.randomUUID();
		const novo = await abrirLink(idSala, codigo, undefined, criado);
		expect(await novo.proxima()).toEqual(erro("LINK_BLOQUEADO"));

		// Com um só na rodada, ele vence na hora, e a seguinte já começa (APO-09).
		(vez === deEnzo ? enzo : ana).comando(4, { tipo: "SAIR" });

		expect(await visaoDe(novo)).toMatchObject({ eu: null, fase: "APOSTAS" });
		expect(await sessaoDe(novo)).toBe(criado);
		const visao = await visaoDe(novo);
		expect(visao).toMatchObject({ eu: deAna, fase: "APOSTAS" });
		expect(visao.mesa?.rodada).toBe(2);
		expect((await visaoDe(ana)).eu).toBe(deAna);
		expect((await visaoDe(ana)).eu).toBeNull();
	});

	it("dos aparelhos que esperam com o mesmo link, entra o que o abriu primeiro, com todas as conexões dele", async () => {
		const partida = await nasApostas();
		const { idSala, enzo, deAna } = partida;
		const codigo = await pedirCodigo(enzo, deAna);
		const criado = crypto.randomUUID();
		const esperar = async (token?: string) => {
			const cliente = await abrirLink(idSala, codigo, undefined, token);
			expect(await cliente.proxima()).toEqual(erro("LINK_BLOQUEADO"));
			await scheduler.wait(5);
			return cliente;
		};
		const primeiro = await esperar(criado);
		const outro = await esperar();
		const repetida = await esperar(criado);

		await fecharApostas(partida);

		/** O que chega depois das visões de visitante. */
		const resposta = async (cliente: Cliente) => {
			let mensagem = await cliente.proxima();
			while (mensagem.tipo === "VISAO") {
				mensagem = await cliente.proxima();
			}
			return mensagem;
		};
		for (const cliente of [primeiro, repetida]) {
			expect(await resposta(cliente)).toEqual({
				tipo: "SESSAO",
				token: criado,
			});
			expect((await visaoDe(cliente)).eu).toBe(deAna);
		}
		expect(await resposta(outro)).toEqual(erro("CODIGO_INVALIDO"));
	});

	it("uma conexão que já não dá sinal não gasta o link de quem ainda espera", async () => {
		const partida = await nasApostas();
		const { idSala, enzo, deAna } = partida;
		const codigo = await pedirCodigo(enzo, deAna);
		const morta = await abrirLink(idSala, codigo);
		expect(await morta.proxima()).toEqual(erro("LINK_BLOQUEADO"));
		await runInDurableObject(await stubDa(idSala), (sala: Sala) => {
			const [antiga] = Array.from(sala.getConnections()).filter(
				(conexao) => "espera" in (conexao.state ?? {}),
			);
			const original = sala.ultimoSinal.bind(sala);
			vi.spyOn(sala, "ultimoSinal").mockImplementation((conexao) =>
				conexao === antiga ? 0 : original(conexao),
			);
		});
		const criado = crypto.randomUUID();
		const viva = await abrirLink(idSala, codigo, undefined, criado);
		expect(await viva.proxima()).toEqual(erro("LINK_BLOQUEADO"));

		await fecharApostas(partida);

		await visaoDe(viva);
		await visaoDe(viva);
		expect(await sessaoDe(viva)).toBe(criado);
		expect((await visaoDe(viva)).eu).toBe(deAna);
	});

	it("quem espera com um link que foi trocado por outro não entra", async () => {
		const partida = await nasApostas();
		const { idSala, enzo, deAna } = partida;
		const novo = await abrirLink(idSala, await pedirCodigo(enzo, deAna));
		expect(await novo.proxima()).toEqual(erro("LINK_BLOQUEADO"));
		await pedirCodigo(enzo, deAna);

		await fecharApostas(partida);

		await visaoDe(novo);
		await visaoDe(novo);
		expect(await novo.proxima()).toEqual(erro("CODIGO_INVALIDO"));
	});

	it("num aparelho com um token que já não vale, a única resposta é que o link espera", async () => {
		const { idSala, enzo, deAna } = await nasApostas();
		const codigo = await pedirCodigo(enzo, deAna);

		const novo = await abrirLink(idSala, codigo, "token-antigo");

		expect(await novo.proxima()).toEqual(erro("LINK_BLOQUEADO"));
	});

	it("se a resposta se perde e a rodada seguinte começa, o aparelho que já usou o link fica com o assento", async () => {
		const { idSala, enzo, ana, deEnzo, deAna } = await preparar();
		const codigo = await pedirCodigo(enzo, deAna);
		const criado = crypto.randomUUID();
		const caiu = await abrirLink(idSala, codigo, undefined, criado);
		await sessaoDe(caiu);
		await visaoDe(caiu);
		await visaoDe(ana);
		enzo.comando(6, { tipo: "INICIAR_RODADA_REAL" });
		expect((await visaoDe(enzo)).fase).toBe("RODADA_REAL");
		enzo.comando(7, { tipo: "DECLARAR_VENCEDORES", vencedores: [deEnzo] });
		expect((await visaoDe(enzo)).fase).toBe("APOSTAS");

		const devolta = await abrirLink(idSala, codigo, undefined, criado);

		expect(await sessaoDe(devolta)).toBe(criado);
		expect((await visaoDe(devolta)).eu).toBe(deAna);
	});

	it("o código vale uma vez só", async () => {
		const { idSala, enzo, deAna } = await preparar();
		const codigo = await pedirCodigo(enzo, deAna);
		await sessaoDe(await abrirLink(idSala, codigo));

		const segundo = await abrirLink(idSala, codigo);

		expect(await segundo.proxima()).toEqual(erro("CODIGO_INVALIDO"));
	});

	it("quem reabre um link já usado no aparelho que tem o assento continua nele", async () => {
		const { idSala, enzo, deAna } = await preparar();
		const codigo = await pedirCodigo(enzo, deAna);
		const token = await sessaoDe(await abrirLink(idSala, codigo));

		const denovo = await abrirLink(idSala, codigo, token);

		expect((await visaoDe(denovo)).eu).toBe(deAna);
		expect(await denovo.proxima()).toEqual(erro("CODIGO_INVALIDO"));
	});

	it("o aparelho antigo que reenvia um comando depois de uma queda não volta ao assento", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);
		const ana = await conectar(idSala);
		await visaoDe(ana);
		const pedido = { tipo: "ENTRAR", apelido: "Ana" } as const;
		const idComando = ana.comando(1, pedido);
		await sessaoDe(ana);
		const deAna = (await visaoDe(ana)).eu ?? "";
		await visaoDe(enzo);
		ana.socket.close();
		// A visão com a queda dela.
		await visaoDe(enzo);
		const codigo = await pedirCodigo(enzo, deAna);
		await sessaoDe(await abrirLink(idSala, codigo));

		const antigo = await conectar(idSala);
		await visaoDe(antigo);
		antigo.comando(1, pedido, idComando);

		// Só o aviso, sem o token; e o aparelho continua como visitante.
		expect(await antigo.proxima()).toEqual({
			tipo: "ERRO",
			idComando,
			erro: "SESSAO_INVALIDA",
		});
		antigo.enviar({ tipo: "REATRIBUIR_ASSENTO", jogador: deAna });
		expect(await antigo.proxima()).toEqual(erro("SO_O_LIDER"));
	});

	it("se a resposta se perde numa queda, o mesmo aparelho repete o pedido e fica com o assento", async () => {
		const { idSala, enzo, tokens, deAna } = await preparar();
		const codigo = await pedirCodigo(enzo, deAna);
		const criado = crypto.randomUUID();
		const caiu = await abrirLink(idSala, codigo, undefined, criado);
		caiu.socket.close();

		const devolta = await abrirLink(idSala, codigo, undefined, criado);

		expect(await sessaoDe(devolta)).toBe(criado);
		expect((await visaoDe(devolta)).eu).toBe(deAna);
		// Outro aparelho não repete o pedido: o código já foi usado.
		const antigo = await abrirLink(idSala, codigo, tokens.ana);
		expect(await antigo.proxima()).toEqual(erro("SESSAO_INVALIDA"));
		expect(await antigo.proxima()).toEqual(erro("CODIGO_INVALIDO"));
	});

	it("num aparelho que já tem outro assento, o link é recusado e continua valendo", async () => {
		const { idSala, enzo, tokens, deEnzo, deAna } = await preparar();
		const codigo = await pedirCodigo(enzo, deAna);

		const doLider = await abrirLink(idSala, codigo, tokens.enzo);

		expect((await visaoDe(doLider)).eu).toBe(deEnzo);
		expect(await doLider.proxima()).toEqual(erro("APARELHO_COM_ASSENTO"));
		const novo = await abrirLink(idSala, codigo);
		await sessaoDe(novo);
		expect((await visaoDe(novo)).eu).toBe(deAna);
	});

	it("um código novo anula o anterior, só do mesmo assento", async () => {
		const { idSala, enzo, deEnzo, deAna } = await preparar();
		const doLider = await pedirCodigo(enzo, deEnzo);
		const primeiro = await pedirCodigo(enzo, deAna);
		const segundo = await pedirCodigo(enzo, deAna);

		const anulado = await abrirLink(idSala, primeiro);
		expect(await anulado.proxima()).toEqual(erro("CODIGO_INVALIDO"));
		await sessaoDe(await abrirLink(idSala, segundo));

		// O próprio líder troca de aparelho, e continua na liderança.
		const novo = await abrirLink(idSala, doLider);
		await sessaoDe(novo);
		expect(await visaoDe(novo)).toMatchObject({ eu: deEnzo, idLider: deEnzo });
	});

	it("só o líder gera, e só para quem está na sala", async () => {
		const { idSala, enzo, ana, deAna } = await preparar();
		const visitante = await conectar(idSala);
		await visaoDe(visitante);

		for (const outro of [ana, visitante]) {
			outro.enviar({ tipo: "REATRIBUIR_ASSENTO", jogador: deAna });
			expect(await outro.proxima()).toEqual(erro("SO_O_LIDER"));
		}
		enzo.enviar({ tipo: "REATRIBUIR_ASSENTO", jogador: "ninguém" });
		expect(await enzo.proxima()).toEqual(erro("JOGADOR_FORA_DA_SALA"));
	});

	it("o código não vale como token, nem o token como código", async () => {
		const { idSala, enzo, tokens, deAna } = await preparar();
		const codigo = await pedirCodigo(enzo, deAna);
		const cliente = await conectar(idSala);
		await visaoDe(cliente);

		cliente.enviar({ tipo: "RECONECTAR", token: codigo });
		expect(await cliente.proxima()).toEqual(erro("SESSAO_INVALIDA"));
		const link = { codigo: tokens.ana, token: crypto.randomUUID() };
		cliente.enviar({ tipo: "RECONECTAR", link });
		expect(await cliente.proxima()).toEqual(erro("CODIGO_INVALIDO"));
	});

	it("ARQ-11: o código nunca aparece em eventos nem no estado, e sai com o jogador removido", async () => {
		const { idSala, enzo, deAna } = await preparar();
		const primeiro = await pedirCodigo(enzo, deAna);
		await sessaoDe(await abrirLink(idSala, primeiro));
		const segundo = await pedirCodigo(enzo, deAna);

		const stub = await stubDa(idSala);
		const gravado = await runInDurableObject(stub, (_sala: Sala, estado) =>
			JSON.stringify([
				estado.storage.sql.exec("SELECT * FROM eventos").toArray(),
				estado.storage.sql.exec("SELECT * FROM estado").toArray(),
			]),
		);
		expect(gravado).not.toContain(primeiro);
		expect(gravado).not.toContain(segundo);

		enzo.comando(6, { tipo: "REMOVER_JOGADOR", jogador: deAna });
		await visaoDe(enzo);
		const tarde = await abrirLink(idSala, segundo);
		expect(await tarde.proxima()).toEqual(erro("CODIGO_INVALIDO"));
	});
});

describe("Limites contra o abuso de uma sala", () => {
	it("visitantes demais: sai um visitante, nunca quem tem assento nem quem chega", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		const token = await sessaoDe(enzo);
		await visaoDe(enzo);
		const fechados: number[] = [];
		const visitantes: Cliente[] = [];
		for (let i = 0; i < MAXIMO_VISITANTES; i++) {
			const visitante = await conectar(idSala);
			visitante.fechamento.then((codigo) => fechados.push(codigo));
			visitantes.push(visitante);
		}
		expect(fechados).toEqual([]);

		// Com a sala cheia de visitantes, quem tem assento ainda volta a ele.
		const volta = await conectar(idSala);
		await visaoDe(volta);
		await Promise.race(visitantes.map(({ fechamento }) => fechamento));
		volta.enviar({ tipo: "RECONECTAR", token });

		expect((await visaoDe(volta)).eu).not.toBeNull();
		expect(fechados).toEqual([VISITANTES_DEMAIS]);
		enzo.comando(1, { tipo: "TROCAR_APELIDO", apelido: "Zo" });
		expect((await visaoDe(enzo)).jogadores[0]?.apelido).toBe("Zo");
	});

	it("visitantes demais: sai o mais antigo, seja qual for o id que o cliente escolheu", async () => {
		const idSala = await criarSala();
		const fechados: string[] = [];
		const abrir = async (nome: string, id: string) => {
			const cliente = await conectar(
				idSala,
				`?v=${VERSAO_PROTOCOLO}&_pk=${id}`,
			);
			cliente.fechamento.then(() => fechados.push(nome));
			await visaoDe(cliente);
			return cliente;
		};
		// O id imita a etiqueta da abertura, com um horário no futuro.
		const falso = await abrir("falso", "aberta:99999999999999");
		await scheduler.wait(5);
		for (let i = 1; i < MAXIMO_VISITANTES; i++) {
			await abrir("repetido", "x");
		}
		await scheduler.wait(5);

		await abrir("amigo", "y");
		await falso.fechamento;
		await abrir("repetido", "x");
		await vi.waitFor(() => expect(fechados).toHaveLength(2));

		expect(fechados).toEqual(["falso", "repetido"]);
	});

	it("uma mensagem grande demais é recusada", async () => {
		const cliente = await conectar(await criarSala());
		await visaoDe(cliente);

		cliente.comando(0, { tipo: "ENTRAR", apelido: "z".repeat(20_000) });

		expect(await cliente.proxima()).toEqual({
			tipo: "ERRO",
			idComando: null,
			erro: "MENSAGEM_INVALIDA",
		});
	});

	it("PERS-09: cabe a configuração mais longa, com 20 personalizados e os textos no limite", async () => {
		const enzo = await conectar(await criarSala());
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);
		// Uma aspa e um emoji ocupam o dobro na mensagem.
		const personalizados = Array.from({ length: 20 }, (_, i) => ({
			id: `personalizado-${i}`.padEnd(36, "x"),
			nome: `${i}`.padStart(30, '"'),
			descricao: (i % 2 === 0 ? '"' : "👑").repeat(140),
			precoMultiplo: 999.5,
			alvo: "TODOS_OS_OUTROS" as const,
			efeito: { tipo: "FISICO" as const },
			icone: "estrela" as const,
			cor: "vermelho" as const,
		}));
		const configuracao = {
			...CONFIGURACAO_PADRAO,
			aprimoramentos: [
				...CONFIGURACAO_PADRAO.aprimoramentos,
				...personalizados.map(({ id }) => id),
			],
			personalizados,
		};

		enzo.comando(1, { tipo: "CONFIGURAR_SALA", configuracao });

		expect((await visaoDe(enzo)).configuracao).toEqual(configuracao);
	});
});

describe("Visitante", () => {
	it("sem token, recebe só a visão de visitante: os apelidos, sem assento", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		const { eu, jogadores } = await visaoDe(enzo);

		const visitante = await conectar(idSala);

		expect(await visaoDe(visitante)).toEqual({
			idSala,
			versao: 1,
			fase: "LOBBY",
			eu: null,
			idLider: eu,
			jogadores,
			podeAssumirLideranca: false,
			configuracao: CONFIGURACAO_PADRAO,
			mesa: null,
		});
	});

	it("SALA-07 e ARQ-07: durante a partida, o visitante não recebe a mesa", async () => {
		const idSala = await criarSala();
		const { enzo } = await partidaComDois(idSala);
		await visaoDe(enzo);

		const visitante = await conectar(idSala);

		expect(await visaoDe(visitante)).toMatchObject({
			fase: "APOSTAS",
			eu: null,
			mesa: null,
			jogadores: [],
		});
		visitante.comando(4, { tipo: "ENTRAR", apelido: "Zé" });
		expect(await visitante.proxima()).toMatchObject({
			tipo: "ERRO",
			erro: "SALA_TRAVADA",
		});
	});

	it("o visitante não age em nome de ninguém, mas pode entrar", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);
		const visitante = await conectar(idSala);
		await visaoDe(visitante);

		const idComando = visitante.comando(1, {
			tipo: "TROCAR_APELIDO",
			apelido: "Zé",
		});
		expect(await visitante.proxima()).toEqual({
			tipo: "ERRO",
			idComando,
			erro: "JOGADOR_INEXISTENTE",
		});

		visitante.comando(1, { tipo: "ENTRAR", apelido: "Ana" });
		await sessaoDe(visitante);
		expect((await visaoDe(visitante)).eu).not.toBeNull();
	});
});

describe("ARQ-08 o alarme único da sala", () => {
	const HORA = 60 * 60 * 1_000;

	afterEach(() => {
		vi.restoreAllMocks();
	});

	/** O relógio do Worker, que roda no mesmo isolado dos testes. */
	function noHorario(agora: number): void {
		vi.spyOn(Date, "now").mockReturnValue(agora);
	}

	async function alarmeDa(idSala: string): Promise<number | null> {
		return runInDurableObject(await stubDa(idSala), (_sala: Sala, estado) =>
			estado.storage.getAlarm(),
		);
	}

	/** Todos os celulares abertos mandam ping, também com o relógio adiantado. */
	async function comPingEmDia(idSala: string): Promise<void> {
		await runInDurableObject(await stubDa(idSala), (sala: Sala) => {
			vi.spyOn(sala, "ultimoSinal").mockImplementation(() => Date.now());
		});
	}

	/** O que o alarme marcado vai fazer: o comando do prazo, ou a limpeza. */
	async function tipoDoAlarme(idSala: string) {
		return runInDurableObject(await stubDa(idSala), async (sala: Sala, ctx) => {
			const prazo = proximoPrazo(sala.persistencia.lerEstado() as Estado);
			const limpeza = sala.persistencia.lerLimpeza()?.horario;
			return prazo === null || (await ctx.storage.getAlarm()) === limpeza
				? "LIMPEZA"
				: prazo.tipo;
		});
	}

	/** Dispara os alarmes, um a um, até o primeiro deste tipo. */
	async function dispararAte(
		idSala: string,
		tipo: Awaited<ReturnType<typeof tipoDoAlarme>>,
	): Promise<number> {
		// Uma hora de verificações, de 30 em 30 s, com folga.
		for (let i = 0; i < 200; i++) {
			const este = await tipoDoAlarme(idSala);
			const agora = await dispararAlarme(idSala);
			if (este === tipo) {
				return agora;
			}
		}
		throw new Error(`nenhum alarme de ${tipo}`);
	}

	async function limpezaDa(idSala: string): Promise<number | undefined> {
		return runInDurableObject(
			await stubDa(idSala),
			(sala: Sala) => sala.persistencia.lerLimpeza()?.horario,
		);
	}

	/** Os comandos do log, em ordem. */
	async function logDa(idSala: string): Promise<string[]> {
		return runInDurableObject(await stubDa(idSala), (_sala: Sala, estado) =>
			estado.storage.sql
				.exec<{ comando: string }>("SELECT comando FROM eventos ORDER BY seq")
				.toArray()
				.map(({ comando }) => (JSON.parse(comando) as Comando).tipo),
		);
	}

	/** Adianta o relógio até o alarme marcado e o dispara. */
	async function dispararAlarme(idSala: string): Promise<number> {
		const alarme = (await alarmeDa(idSala)) ?? 0;
		noHorario(alarme);
		expect(await runDurableObjectAlarm(await stubDa(idSala))).toBe(true);
		return alarme;
	}

	async function fechar(idSala: string, clientes: Cliente[]): Promise<void> {
		for (const { socket } of clientes) {
			socket.close();
		}
		const stub = await stubDa(idSala);
		await expect
			.poll(() =>
				runInDurableObject(
					stub,
					(_sala: Sala, estado) => estado.getWebSockets().length,
				),
			)
			.toBe(0);
	}

	it("SALA-09: quem perdeu o aparelho e a rodada pelo tempo entra na virada, com o link que já abriu", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await partidaComDois(idSala);
		const { mesa, jogadores } = await visaoDe(enzo);
		await visaoDe(ana);
		const vez = jogadores.find(({ id }) => id === mesa?.vez)?.id ?? "";
		enzo.enviar({ tipo: "REATRIBUIR_ASSENTO", jogador: vez });
		const mensagem = await enzo.proxima();
		const codigo = mensagem.tipo === "CODIGO_ASSENTO" ? mensagem.codigo : "";
		const novo = await conectar(idSala);
		await visaoDe(novo);
		const link = { codigo, token: crypto.randomUUID() };
		novo.enviar({ tipo: "RECONECTAR", link });
		expect(await novo.proxima()).toMatchObject({ erro: "LINK_BLOQUEADO" });
		await comPingEmDia(idSala);

		await dispararAte(idSala, "TEMPO_ESGOTADO");

		while ((await novo.proxima()).tipo !== "SESSAO") {}
		const visao = await visaoDe(novo);
		expect(visao).toMatchObject({ eu: vez, fase: "APOSTAS" });
		expect(visao.mesa?.rodada).toBe(2);
	});

	it("INA-01: o prazo do turno tira o jogador da rodada, e o próximo é marcado", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await partidaComDois(idSala);
		const { mesa } = await visaoDe(enzo);
		await visaoDe(ana);
		await comPingEmDia(idSala);

		const agora = await dispararAte(idSala, "TEMPO_ESGOTADO");
		expect(agora).toBe(mesa?.prazo);

		for (const cliente of [enzo, ana]) {
			// Quem tinha a vez saiu, e o outro, sozinho, venceu a rodada (APO-09).
			expect((await visaoDe(cliente)).mesa).toMatchObject({
				rodada: 2,
				prazo: agora + 60_000,
				ultimaRodada: {
					tipo: "VITORIA_AUTOMATICA",
					recebidos: [{ id: mesa?.ordem[1], valor: 20 }],
				},
			});
		}
		// A verificação de presença vem antes do fim do turno (ARQ-09).
		expect(await alarmeDa(idSala)).toBe(agora + 30_000);
	});

	it("CONF-04: o servidor gera o idComando do comando do sistema", async () => {
		const idSala = await criarSala();
		await partidaComDois(idSala);
		await expect.poll(() => logDa(idSala)).toContain("COMECAR_JOGO");
		await dispararAte(idSala, "TEMPO_ESGOTADO");

		const ultimo = await runInDurableObject(
			await stubDa(idSala),
			(_sala: Sala, estado) =>
				estado.storage.sql
					.exec<{ id_comando: string; comando: string }>(
						"SELECT id_comando, comando FROM eventos ORDER BY seq DESC LIMIT 1",
					)
					.one(),
		);

		expect(JSON.parse(ultimo.comando)).toEqual({
			tipo: "TEMPO_ESGOTADO",
			versao: 4,
		});
		expect(ultimo.id_comando).toMatch(/^[0-9a-f-]{36}$/);
	});

	it("um alarme antes do prazo não muda nada, e o prazo continua marcado", async () => {
		const idSala = await criarSala();
		const { enzo } = await partidaComDois(idSala);
		const { versao } = await visaoDe(enzo);
		const marcado = await alarmeDa(idSala);

		await runDurableObjectAlarm(await stubDa(idSala));

		expect(await alarmeDa(idSala)).toBe(marcado);
		const depois = await conectar(idSala);
		expect((await visaoDe(depois)).versao).toBe(versao);
	});

	it("uma sala sem alarme, parada num turno vencido, volta a andar quando alguém abre", async () => {
		const idSala = await criarSala();
		const { enzo } = await partidaComDois(idSala);
		await visaoDe(enzo);
		const marcado = await alarmeDa(idSala);
		await runInDurableObject(await stubDa(idSala), (_sala: Sala, estado) =>
			estado.storage.deleteAlarm(),
		);

		await visaoDe(await conectar(idSala));

		await expect.poll(() => alarmeDa(idSala)).toBe(marcado);
	});

	it("SALA-13: a sala sem atividade por 1 h é apagada, e quem não tem assento é avisado", async () => {
		const antes = Date.now();
		const idSala = await criarSala();
		const visitante = await conectar(idSala);
		await visaoDe(visitante);
		expect(await alarmeDa(idSala)).toBeGreaterThanOrEqual(antes + HORA);

		await dispararAlarme(idSala);

		expect(await visitante.proxima()).toEqual({
			tipo: "SALA_INDISPONIVEL",
			motivo: "SALA_EXPIRADA",
		});
		expect(await visitante.fechamento).toBe(
			CODIGO_FECHAMENTO.SALA_INDISPONIVEL,
		);
		expect((await gravadoEm(idSala)).tabelas).toEqual([]);
		expect(await alarmeDa(idSala)).toBeNull();
	});

	it("SALA-13: uma sala com jogador conectado não é apagada", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);

		await comPingEmDia(idSala);
		const limpeza = await limpezaDa(idSala);
		const agora = await dispararAte(idSala, "LIMPEZA");

		// As verificações de presença no caminho não a adiaram.
		expect(agora).toBe(limpeza);
		expect(await limpezaDa(idSala)).toBe(agora + HORA);
		enzo.comando(1, { tipo: "TROCAR_APELIDO", apelido: "Zé" });
		expect((await visaoDe(enzo)).jogadores).toMatchObject([{ apelido: "Zé" }]);
	});

	it("SALA-13: a hora conta de quando o último jogador se desconecta", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);

		const saida = Date.now() + HORA / 2;
		noHorario(saida);
		await fechar(idSala, [enzo]);

		await expect.poll(() => limpezaDa(idSala)).toBe(saida + HORA);
		expect(await dispararAte(idSala, "LIMPEZA")).toBe(saida + HORA);
		expect((await gravadoEm(idSala)).tabelas).toEqual([]);
	});

	it("SALA-13: se as conexões somem sem aviso, a sala ainda espera uma hora", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);
		const stub = await stubDa(idSala);
		const comJogador = await runInDurableObject(stub, (sala: Sala) =>
			sala.persistencia.lerLimpeza(),
		);
		await fechar(idSala, [enzo]);
		await expect.poll(() => logDa(idSala)).toContain("VERIFICAR_PRESENCA");
		// Como num deploy: a última notícia ainda é a de um jogador conectado.
		await runInDurableObject(stub, (sala: Sala) => {
			sala.persistencia.marcarLimpeza(comJogador as Limpeza);
		});

		const agora = await dispararAte(idSala, "LIMPEZA");
		expect(await limpezaDa(idSala)).toBe(agora + HORA);
		expect((await gravadoEm(idSala)).tabelas).not.toEqual([]);

		await dispararAte(idSala, "LIMPEZA");
		expect((await gravadoEm(idSala)).tabelas).toEqual([]);
	});

	it("SALA-13: uma partida abandonada é apagada, mesmo com os turnos expirando", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await partidaComDois(idSala);
		await visaoDe(enzo);
		const saida = Date.now();
		noHorario(saida);
		await fechar(idSala, [enzo, ana]);

		let turnos = 0;
		let agora = saida;
		while ((await alarmeDa(idSala)) !== null && turnos < 500) {
			agora = await dispararAlarme(idSala);
			turnos += 1;
		}

		// Sem ninguém conectado, um turno a cada 10 s (INA-05), até a limpeza.
		expect(turnos).toBeGreaterThan(300);
		expect(agora).toBeLessThanOrEqual(saida + HORA);
		expect((await gravadoEm(idSala)).tabelas).toEqual([]);
	});

	it("INA-05: quem cai na vez tem 10 s, e o alarme o tira da rodada", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await partidaComDois(idSala);
		const { eu, mesa, versao } = await visaoDe(enzo);
		await visaoDe(ana);
		const [daVez, outro] = mesa?.vez === eu ? [enzo, ana] : [ana, enzo];
		const agora = Date.now();
		noHorario(agora);
		daVez.socket.close();

		// CONF-04: a queda chega ao outro sem subir a versao.
		const caiu = await visaoDe(outro);
		expect(caiu).toMatchObject({ versao, mesa: { prazo: agora + 10_000 } });
		expect(await tipoDoAlarme(idSala)).toBe("TEMPO_ESGOTADO");

		expect(await dispararAlarme(idSala)).toBe(agora + 10_000);
		expect((await visaoDe(outro)).mesa).toMatchObject({ rodada: 2 });
	});

	it("INA-05 e CONF-04: a verificação do alarme nota a queda de quem faltava escolher e fecha a fase de compras", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await partidaComDois(idSala, ["seguro"]);
		const { mesa, versao } = await visaoDe(enzo);
		const { eu: idAna } = await visaoDe(ana);
		const compras = mesa?.compras?.id ?? -1;
		enzo.comando(versao, { tipo: "NAO_COMPRAR", compras });
		expect((await visaoDe(enzo)).fase).toBe("COMPRAS");
		await visaoDe(ana);

		// O celular de Ana parou de dar sinal, sem fechar a conexão (ARQ-09).
		await runInDurableObject(await stubDa(idSala), (sala: Sala) => {
			vi.spyOn(sala, "ultimoSinal").mockImplementation((conexao) =>
				conexao.state?.idJogador === idAna ? 0 : Date.now(),
			);
		});
		expect(await tipoDoAlarme(idSala)).toBe("VERIFICAR_PRESENCA");
		const agora = await dispararAlarme(idSala);

		for (const cliente of [enzo, ana]) {
			const depois = await visaoDe(cliente);
			expect(depois).toMatchObject({
				fase: "APOSTAS",
				versao: versao + 2,
				mesa: { compras: null },
			});
			expect(depois.mesa?.prazo).toBeGreaterThanOrEqual(agora + 10_000);
		}
		// Ao contrário das outras mudanças de presença, conta como um comando.
		expect((await logDa(idSala)).at(-1)).toBe("VERIFICAR_PRESENCA");
	});

	it("INA-01: o alarme do prazo fecha a fase de compras, e quem não escolheu não compra", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await partidaComDois(idSala, ["seguro"]);
		const { mesa, versao } = await visaoDe(enzo);
		await visaoDe(ana);
		await comPingEmDia(idSala);
		const compras = mesa?.compras?.id ?? -1;
		enzo.comando(versao, {
			tipo: "COMPRAR",
			compras,
			aprimoramento: "seguro",
			alvo: null,
		});
		await visaoDe(enzo);
		await visaoDe(ana);

		const agora = await dispararAte(idSala, "TEMPO_ESGOTADO");

		expect(agora).toBe(mesa?.compras?.prazo);
		const minhaCompra = { aprimoramento: "seguro", alvo: null };
		expect(await visaoDe(enzo)).toMatchObject({
			fase: "APOSTAS",
			mesa: { prazo: agora + 60_000, minhaCompra },
		});
		expect(await visaoDe(ana)).toMatchObject({
			fase: "APOSTAS",
			mesa: { prazo: agora + 60_000, minhaCompra: null },
		});
	});

	it("INA-05 e CONF-04: quem volta a tempo recupera o turno, e a versao de antes da queda ainda vale", async () => {
		const idSala = await criarSala();
		const { enzo, ana, tokens } = await partidaComDois(idSala);
		const { eu, mesa, versao } = await visaoDe(enzo);
		await visaoDe(ana);
		const enzoTemAVez = mesa?.vez === eu;
		const [daVez, outro] = enzoTemAVez ? [enzo, ana] : [ana, enzo];
		daVez.socket.close();
		expect((await visaoDe(outro)).mesa?.prazo).toBeLessThan(mesa?.prazo ?? 0);

		const devolta = await conectar(idSala);
		await visaoDe(devolta);
		devolta.enviar({
			tipo: "RECONECTAR",
			token: enzoTemAVez ? tokens.enzo : tokens.ana,
		});

		for (const cliente of [devolta, outro]) {
			expect(await visaoDe(cliente)).toMatchObject({
				versao,
				mesa: { vez: mesa?.vez, prazo: mesa?.prazo },
			});
		}
		devolta.comando(versao, { tipo: "PASSAR" });
		expect((await visaoDe(devolta)).versao).toBe(versao + 1);
	});

	it("LID-02: depois de 2 min sem o líder, o alarme libera a liderança, também no lobby", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);
		const ana = await conectar(idSala);
		await visaoDe(ana);
		ana.comando(1, { tipo: "ENTRAR", apelido: "Ana" });
		await sessaoDe(ana);
		const { eu } = await visaoDe(ana);
		const queda = Date.now();
		noHorario(queda);
		enzo.socket.close();
		expect((await visaoDe(ana)).podeAssumirLideranca).toBe(false);

		await comPingEmDia(idSala);
		expect(await dispararAte(idSala, "LIDER_OFFLINE")).toBe(queda + 120_000);

		// As verificações no caminho não acharam nada, e não mandaram visão.
		expect(await visaoDe(ana)).toMatchObject({
			versao: 2,
			podeAssumirLideranca: true,
		});
		ana.comando(2, { tipo: "ASSUMIR_LIDERANCA" });
		expect(await visaoDe(ana)).toMatchObject({
			versao: 3,
			idLider: eu,
			podeAssumirLideranca: false,
		});
	});

	/** Manda o ping de verdade, e espera a resposta automática. */
	async function pingar({ socket }: Cliente): Promise<void> {
		const pong = new Promise((resolver) => {
			socket.addEventListener("message", ({ data }) => {
				if (data === PONG) {
					resolver(data);
				}
			});
		});
		socket.send(PING);
		await pong;
	}

	/** Enzo, o líder, e Ana no lobby, com as conexões abertas nesta hora. */
	async function lobbyComDois(idSala: string, abertura = Date.now()) {
		noHorario(abertura);
		const enzo = await conectar(idSala);
		await visaoDe(enzo);
		const ana = await conectar(idSala);
		await visaoDe(ana);
		vi.restoreAllMocks();
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await sessaoDe(enzo);
		await visaoDe(enzo);
		await visaoDe(ana);
		ana.comando(1, { tipo: "ENTRAR", apelido: "Ana" });
		await sessaoDe(ana);
		await visaoDe(ana);
		await visaoDe(enzo);
		return { enzo, ana };
	}

	it("ARQ-09: quem fica mais de 30 s sem ping está offline, mesmo com o WebSocket aberto", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await lobbyComDois(idSala, Date.now() - 31_000);
		// Enzo não mandou nenhum ping, e vale o horário da conexão dele.
		await pingar(ana);

		ana.comando(2, { tipo: "TROCAR_APELIDO", apelido: "Aninha" });

		const conectados = async (cliente: Cliente) =>
			(await visaoDe(cliente)).jogadores.map(({ conectado }) => conectado);
		expect(await conectados(ana)).toEqual([false, true]);
		expect(await conectados(enzo)).toEqual([false, true]);

		// A presença é avaliada também a cada comando.
		await pingar(enzo);
		ana.comando(3, { tipo: "TROCAR_APELIDO", apelido: "Ana" });
		expect(await conectados(ana)).toEqual([true, true]);
	});

	it("ARQ-09 e LID-02: o líder sem ping é substituído, e o ping dele não acorda o servidor", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await lobbyComDois(idSala);
		const inicio = Date.now();
		const eAna = await runInDurableObject(
			await stubDa(idSala),
			(sala: Sala) => {
				const [, segunda] = (sala.persistencia.lerEstado() as Estado).jogadores;
				const original = sala.ultimoSinal.bind(sala);
				// Só Ana manda ping.
				vi.spyOn(sala, "ultimoSinal").mockImplementation((conexao) =>
					conexao.state?.idJogador === segunda?.id
						? Date.now()
						: original(conexao),
				);
				return segunda?.id;
			},
		);

		// A queda leva até 60 s para ser notada, e depois são mais 2 min.
		const liberada = await dispararAte(idSala, "LIDER_OFFLINE");
		expect(liberada).toBeGreaterThanOrEqual(inicio + 149_000);
		expect(liberada).toBeLessThanOrEqual(inicio + 181_000);
		expect((await visaoDe(ana)).podeAssumirLideranca).toBe(false);
		expect((await visaoDe(ana)).podeAssumirLideranca).toBe(true);

		ana.comando(2, { tipo: "ASSUMIR_LIDERANCA" });
		expect((await visaoDe(ana)).idLider).toBe(eAna);
		const log = await logDa(idSala);
		await pingar(enzo);
		expect(await logDa(idSala)).toEqual(log);
	});

	it("ARQ-09: o ping é respondido também depois de o servidor acordar", async () => {
		const idSala = await criarSala();
		const cliente = await conectar(idSala);
		await visaoDe(cliente);

		await evictDurableObject(await stubDa(idSala));

		await pingar(cliente);
	});

	it("ARQ-09: uma verificação que não muda nada marca a próxima, sem evento, visão nem atividade", async () => {
		const idSala = await criarSala();
		const { enzo, ana } = await partidaComDois(idSala);
		await visaoDe(enzo);
		await visaoDe(ana);
		await comPingEmDia(idSala);
		const log = await logDa(idSala);
		const limpeza = await limpezaDa(idSala);

		expect(await tipoDoAlarme(idSala)).toBe("VERIFICAR_PRESENCA");
		const agora = await dispararAlarme(idSala);

		expect(await logDa(idSala)).toEqual(log);
		expect(await limpezaDa(idSala)).toBe(limpeza);
		const verificacao = await runInDurableObject(
			await stubDa(idSala),
			(sala: Sala) => (sala.persistencia.lerEstado() as Estado).verificacao,
		);
		expect(verificacao).toBe(agora + 30_000);
		// A próxima mensagem já é a do comando seguinte.
		enzo.comando(3, { tipo: "TROCAR_APELIDO", apelido: "Zé" });
		expect((await enzo.proxima()).tipo).not.toBe("VISAO");
	});

	it("a visão leva a hora do servidor, para o contador do turno", async () => {
		const idSala = await criarSala();
		noHorario(1_700_000_000_000);

		const mensagem = await (await conectar(idSala)).proxima();

		expect(mensagem).toMatchObject({ tipo: "VISAO", agora: 1_700_000_000_000 });
	});
});
