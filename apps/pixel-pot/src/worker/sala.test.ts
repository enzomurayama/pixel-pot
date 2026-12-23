import { evictDurableObject, runInDurableObject } from "cloudflare:test";
import { exports } from "cloudflare:workers";
import {
	estadoInicial,
	type MensagemServidor,
	VERSAO_ESQUEMA,
} from "@pixel-pot/engine";
import { getServerByName } from "partyserver";
import { describe, expect, it } from "vitest";
import type { Sala } from "./sala.ts";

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
	fechado = false;

	constructor(readonly socket: WebSocket) {
		socket.addEventListener("message", (evento) => {
			const mensagem = JSON.parse(evento.data as string) as MensagemServidor;
			const resolver = this.#esperando.shift();
			if (resolver) {
				resolver(mensagem);
			} else {
				this.#fila.push(mensagem);
			}
		});
		socket.addEventListener("close", () => {
			this.fechado = true;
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
		comando: { tipo: "ENTRAR" | "TROCAR_APELIDO"; apelido: string },
		idComando: string = crypto.randomUUID(),
	): string {
		this.enviar({ tipo: "COMANDO", idComando, versao, comando });
		return idComando;
	}
}

async function conectar(idSala: string): Promise<Cliente> {
	const resposta = await exports.default.fetch(
		new Request(`${BASE}/parties/sala/${idSala}`, {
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
		const deEnzo = await visaoDe(enzo);
		const deAna = await visaoDe(ana);

		expect(deEnzo.eu).not.toBeNull();
		expect(deEnzo.idLider).toBe(deEnzo.eu);
		expect(deAna.eu).toBeNull();
		expect(deAna.jogadores).toEqual([{ id: deEnzo.eu, apelido: "Enzo" }]);
	});

	it("o erro de um comando recusado vai só para quem o enviou", async () => {
		const idSala = await criarSala();
		const enzo = await conectar(idSala);
		const ana = await conectar(idSala);
		await visaoDe(enzo);
		await visaoDe(ana);
		enzo.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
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
		const novo = { ...inicial, versao: 1 };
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
		await visaoDe(cliente);

		await evictDurableObject(await stubDa(idSala), { webSockets: "close" });
		const outro = await conectar(idSala);

		const visao = await visaoDe(outro);
		expect(visao.versao).toBe(1);
		expect(visao.jogadores.map((j) => j.apelido)).toEqual(["Enzo"]);
	});
});

describe("CONF-04 comando repetido", () => {
	it("um idComando repetido é descartado", async () => {
		const idSala = await criarSala();
		const cliente = await conectar(idSala);
		await visaoDe(cliente);

		const idComando = cliente.comando(0, { tipo: "ENTRAR", apelido: "Enzo" });
		await visaoDe(cliente);
		cliente.comando(0, { tipo: "ENTRAR", apelido: "Enzo" }, idComando);
		cliente.comando(1, { tipo: "TROCAR_APELIDO", apelido: "Zé" });

		// Sem ERRO para o repetido: a próxima mensagem já é a do comando seguinte.
		const visao = await visaoDe(cliente);
		expect(visao.versao).toBe(2);
		expect(await contar(await stubDa(idSala), "eventos")).toBe(2);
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
	});

	it("o link antigo não recria a sala nem deixa nada gravado", async () => {
		const idSala = "BBBBBBBBBBBBBBBBBBBBBB";
		const cliente = await conectar(idSala);
		await cliente.proxima();

		// Um stub sem o setName do partyserver, para não gravar o nome aqui.
		const stub = exports.Sala.get(exports.Sala.idFromName(idSala));
		const gravado = await runInDurableObject(
			stub,
			async (sala: Sala, estado) => ({
				estado: sala.persistencia.lerEstado(),
				tabelas: estado.storage.sql
					.exec(
						"SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_%' ESCAPE '\\' AND name NOT LIKE 'sqlite%'",
					)
					.toArray(),
				nome: await estado.storage.get("__ps_name"),
			}),
		);
		expect(gravado).toEqual({ estado: null, tabelas: [], nome: undefined });
	});

	it("um id fora do formato nem chega a uma sala", async () => {
		const resposta = await exports.default.fetch(
			new Request(`${BASE}/parties/sala/sala-velha`, {
				headers: { Upgrade: "websocket" },
			}),
		);

		expect(resposta.status).toBe(404);
	});
});
