import {
	aplicar,
	type Comando,
	type Estado,
	esquemaEstado,
	esquemaMensagemCliente,
	estadoInicial,
	type MensagemServidor,
	visaoDoJogador,
} from "@pixel-pot/engine";
import { type Connection, Server, type WSMessage } from "partyserver";
import { Persistencia } from "./persistencia.ts";

/** O state da conexão guarda só o id do jogador (ARQ-09). */
type EstadoConexao = { idJogador: string };
type Conexao = Connection<EstadoConexao>;

type Carga =
	| { tipo: "ok"; estado: Estado }
	| { tipo: "indisponivel"; motivo: "SALA_EXPIRADA" | "SALA_INEXISTENTE" };

/**
 * Uma sala (ARQ-03): um adaptador fino sobre o engine (ARQ-06). O servidor
 * não conhece nenhum comando: valida a mensagem, aplica, grava e manda a cada
 * conexão a visão inteira dela (ARQ-01, ARQ-07).
 */
export class Sala extends Server {
	static override options = { hibernate: true };

	readonly persistencia: Persistencia;

	constructor(ctx: DurableObjectState, env: Cloudflare.Env) {
		super(ctx, env);
		this.persistencia = new Persistencia(ctx.storage);
	}

	/** Chamado pelo Worker no POST /api/salas. */
	criar(): void {
		this.persistencia.criar(estadoInicial(this.name));
	}

	override async onConnect(conexao: Conexao): Promise<void> {
		const carga = await this.#carregar();
		if (carga.tipo === "indisponivel") {
			this.#recusar(conexao, carga.motivo);
			return;
		}
		this.#enviar(conexao, {
			tipo: "VISAO",
			visao: visaoDoJogador(carga.estado, idJogadorDe(conexao)),
		});
	}

	override async onMessage(
		conexao: Conexao,
		mensagem: WSMessage,
	): Promise<void> {
		const carga = await this.#carregar();
		if (carga.tipo === "indisponivel") {
			for (const outra of this.getConnections<EstadoConexao>()) {
				this.#recusar(outra, carga.motivo);
			}
			return;
		}
		const lida = esquemaMensagemCliente.safeParse(lerJson(mensagem));
		if (!lida.success) {
			this.#enviar(conexao, {
				tipo: "ERRO",
				idComando: null,
				erro: "MENSAGEM_INVALIDA",
			});
			return;
		}
		const { idComando, versao, comando: pedido } = lida.data;
		// CONF-04: um comando repetido (toque duplo, reenvio) é ignorado.
		if (this.persistencia.comandoJaAplicado(idComando)) {
			return;
		}
		const comando: Comando = {
			...pedido,
			idJogador: idJogadorDe(conexao),
			versao,
		};
		const agora = Date.now();
		const semente = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
		const resultado = aplicar(carga.estado, comando, {
			agora,
			conectados: this.#conectados(),
			semente,
		});
		if (!resultado.ok) {
			this.#enviar(conexao, { tipo: "ERRO", idComando, erro: resultado.erro });
			return;
		}
		this.persistencia.gravar(resultado.estado, {
			idComando,
			comando,
			agora,
			semente,
			versao: resultado.estado.versao,
		});
		for (const outra of this.getConnections<EstadoConexao>()) {
			this.#enviar(outra, {
				tipo: "VISAO",
				visao: visaoDoJogador(resultado.estado, idJogadorDe(outra)),
			});
		}
	}

	/** Lê o estado do SQLite e o valida (ARQ-12); um estado inválido expira. */
	async #carregar(): Promise<Carga> {
		const bruto = this.persistencia.lerEstado();
		if (bruto === null) {
			// O partyserver grava o nome da sala em todo acesso; apagar evita que
			// um link para uma sala que não existe deixe lixo para sempre.
			await this.persistencia.descartar();
			return { tipo: "indisponivel", motivo: "SALA_INEXISTENTE" };
		}
		const lido = esquemaEstado.safeParse(bruto);
		if (!lido.success) {
			await this.persistencia.descartar();
			return { tipo: "indisponivel", motivo: "SALA_EXPIRADA" };
		}
		return { tipo: "ok", estado: lido.data };
	}

	/** Os jogadores com conexão aberta, até a presença por ping (E-26). */
	#conectados(): string[] {
		return Array.from(this.getConnections<EstadoConexao>(), idJogadorDe);
	}

	#recusar(
		conexao: Conexao,
		motivo: "SALA_EXPIRADA" | "SALA_INEXISTENTE",
	): void {
		this.#enviar(conexao, { tipo: "SALA_INDISPONIVEL", motivo });
		conexao.close(1000, motivo);
	}

	#enviar(conexao: Conexao, mensagem: MensagemServidor): void {
		conexao.send(JSON.stringify(mensagem));
	}
}

/**
 * O id de jogador da conexão. Até a sessão (E-10), cada conexão nova ganha um
 * id próprio, e o ENTRAR senta este id.
 */
function idJogadorDe(conexao: Conexao): string {
	if (conexao.state === null) {
		conexao.setState({ idJogador: crypto.randomUUID() });
	}
	return (conexao.state as EstadoConexao).idJogador;
}

function lerJson(mensagem: WSMessage): unknown {
	if (typeof mensagem !== "string") {
		return null;
	}
	try {
		return JSON.parse(mensagem);
	} catch {
		return null;
	}
}
