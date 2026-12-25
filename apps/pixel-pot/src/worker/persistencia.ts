import type { Comando, Estado } from "@pixel-pot/engine";

/** Um comando aplicado, como fica no log de eventos (ARQ-04). */
export type Evento = {
	idComando: string;
	comando: Comando;
	agora: number;
	semente: number;
	/** Do contexto: sem eles, o log não reproduziria a partida (ARQ-02). */
	conectados: readonly string[];
	/** O número da partida depois do comando; 0 antes da primeira (SALA-14). */
	partida: number;
	versao: number;
};

/** O prazo da limpeza da sala (SALA-13). */
export type Limpeza = {
	horario: number;
	/**
	 * Quando ele foi marcado, havia jogador conectado. Se no horário não há
	 * mais, e nada avisou da saída, não se sabe desde quando a sala está vazia.
	 */
	comJogador: boolean;
};

/** Onde fica a limpeza, fora das três tabelas. */
const CHAVE_LIMPEZA = "limpeza";

/** Um token de sessão (SALA-08): token → id do jogador. */
export type Sessao = { token: string; idJogador: string };

/**
 * De onde veio cada linha de `sessoes`: o token de quem ganhou o assento por
 * um comando, o de quem o recebeu por um link, ou o código do link, que só
 * vale para ser trocado por um token (SALA-09).
 */
type TipoDeSessao = "ENTRADA" | "LINK" | "CODIGO";

/**
 * As três tabelas do SQLite da sala (ARQ-11). O estado inteiro fica numa
 * linha só, regravada a cada comando; o log só recebe inserções; o token
 * nunca vai para o log, nem o código de uso único da SALA-09, que fica junto
 * dele em `sessoes`. As tabelas só nascem em `criar`: um link para uma
 * sala que não existe não deixa nada gravado.
 */
export class Persistencia {
	readonly #storage: DurableObjectStorage;

	constructor(storage: DurableObjectStorage) {
		this.#storage = storage;
	}

	#criarTabelas(): void {
		const sql = this.#storage.sql;
		sql.exec(
			"CREATE TABLE IF NOT EXISTS estado (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL)",
		);
		sql.exec(
			"CREATE TABLE IF NOT EXISTS eventos (seq INTEGER PRIMARY KEY AUTOINCREMENT, id_comando TEXT NOT NULL UNIQUE, comando TEXT NOT NULL, agora INTEGER NOT NULL, semente INTEGER NOT NULL, conectados TEXT NOT NULL, partida INTEGER NOT NULL, versao INTEGER NOT NULL)",
		);
		sql.exec(
			"CREATE TABLE IF NOT EXISTS sessoes (token TEXT PRIMARY KEY, id_jogador TEXT NOT NULL, tipo TEXT NOT NULL)",
		);
	}

	/** O estado gravado, ainda sem validar, ou null se a sala não existe. */
	lerEstado(): unknown {
		const existe =
			this.#storage.sql
				.exec(
					"SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'estado'",
				)
				.toArray().length > 0;
		if (!existe) {
			return null;
		}
		const linha = this.#storage.sql
			.exec<{ json: string }>("SELECT json FROM estado WHERE id = 1")
			.toArray()[0];
		return linha === undefined ? null : JSON.parse(linha.json);
	}

	/** Grava o estado de uma sala nova; falha se a sala já existe. */
	criar(estado: Estado): void {
		this.#criarTabelas();
		this.#storage.sql.exec(
			"INSERT INTO estado (id, json) VALUES (1, ?)",
			JSON.stringify(estado),
		);
	}

	/** O jogador do token da sessão (SALA-08), ou null se o token não existe. */
	jogadorDaSessao(token: string): string | null {
		const linha = this.#storage.sql
			.exec<{ id_jogador: string }>(
				"SELECT id_jogador FROM sessoes WHERE token = ? AND tipo <> 'CODIGO'",
				token,
			)
			.toArray()[0];
		return linha?.id_jogador ?? null;
	}

	/**
	 * O token que o jogador recebeu ao entrar, ou null se ele não tem sessão ou
	 * se o assento já passou a outro aparelho por um link (SALA-09).
	 */
	tokenDaEntrada(idJogador: string): string | null {
		const linha = this.#storage.sql
			.exec<{ token: string }>(
				"SELECT token FROM sessoes WHERE id_jogador = ? AND tipo = 'ENTRADA'",
				idJogador,
			)
			.toArray()[0];
		return linha?.token ?? null;
	}

	/** SALA-09: um código novo para o assento anula o anterior. */
	guardarCodigo(codigo: string, idJogador: string): void {
		this.#storage.transactionSync(() => {
			this.#storage.sql.exec(
				"DELETE FROM sessoes WHERE id_jogador = ? AND tipo = 'CODIGO'",
				idJogador,
			);
			this.#guardarSessao({ token: codigo, idJogador }, "CODIGO");
		});
	}

	/**
	 * SALA-09: troca o código por uma sessão nova. O código e o token antigo do
	 * assento deixam de valer. Devolve o jogador, ou null se o código não vale.
	 */
	usarCodigo(codigo: string, token: string): string | null {
		return this.#storage.transactionSync(() => {
			const sql = this.#storage.sql;
			const idJogador = sql
				.exec<{ id_jogador: string }>(
					"SELECT id_jogador FROM sessoes WHERE token = ? AND tipo = 'CODIGO'",
					codigo,
				)
				.toArray()[0]?.id_jogador;
			if (idJogador === undefined) {
				return null;
			}
			sql.exec("DELETE FROM sessoes WHERE id_jogador = ?", idJogador);
			this.#guardarSessao({ token, idJogador }, "LINK");
			return idJogador;
		});
	}

	#guardarSessao({ token, idJogador }: Sessao, tipo: TipoDeSessao): void {
		this.#storage.sql.exec(
			"INSERT INTO sessoes (token, id_jogador, tipo) VALUES (?, ?, ?)",
			token,
			idJogador,
			tipo,
		);
	}

	/** CONF-04: o comando já aplicado com este idComando, ou null. */
	comandoAplicado(idComando: string): Comando | null {
		const linha = this.#storage.sql
			.exec<{ comando: string }>(
				"SELECT comando FROM eventos WHERE id_comando = ?",
				idComando,
			)
			.toArray()[0];
		return linha === undefined ? null : JSON.parse(linha.comando);
	}

	/**
	 * Grava o estado, o evento e a sessão, se houver, numa só transação. As
	 * sessões de quem perdeu o assento (INA-04) saem junto.
	 */
	gravar(estado: Estado, evento: Evento, sessao?: Sessao): void {
		this.#storage.transactionSync(() => {
			const sql = this.#storage.sql;
			this.gravarEstado(estado);
			sql.exec(
				"INSERT INTO eventos (id_comando, comando, agora, semente, conectados, partida, versao) VALUES (?, ?, ?, ?, ?, ?, ?)",
				evento.idComando,
				JSON.stringify(evento.comando),
				evento.agora,
				evento.semente,
				JSON.stringify(evento.conectados),
				evento.partida,
				evento.versao,
			);
			if (sessao !== undefined) {
				this.#guardarSessao(sessao, "ENTRADA");
			}
			sql.exec(
				"DELETE FROM sessoes WHERE id_jogador NOT IN (SELECT value FROM json_each(?))",
				JSON.stringify(estado.jogadores.map(({ id }) => id)),
			);
		});
	}

	/**
	 * Regrava só o estado: uma verificação que não encontrou nada de novo não
	 * vai para o log, mas marca a próxima (ARQ-09).
	 */
	gravarEstado(estado: Estado): void {
		this.#storage.sql.exec(
			"INSERT OR REPLACE INTO estado (id, json) VALUES (1, ?)",
			JSON.stringify(estado),
		);
	}

	/**
	 * SALA-13: quando a sala é apagada, se ninguém agir nem estiver conectado.
	 * É um prazo só do servidor, fora do estado do engine; null numa sala que
	 * ainda não o tem.
	 */
	lerLimpeza(): Limpeza | null {
		return this.#storage.kv.get<Limpeza>(CHAVE_LIMPEZA) ?? null;
	}

	marcarLimpeza(limpeza: Limpeza): void {
		this.#storage.kv.put(CHAVE_LIMPEZA, limpeza);
	}

	/**
	 * Apaga tudo o que o Durable Object guardou, tabelas e alarme incluídos
	 * (ARQ-12, SALA-13).
	 */
	async descartar(): Promise<void> {
		await this.#storage.deleteAll();
	}
}
