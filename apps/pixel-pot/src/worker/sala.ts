import {
	aplicar,
	CODIGO_FECHAMENTO,
	type Comando,
	type Estado,
	esquemaEstado,
	esquemaMensagemCliente,
	estadoInicial,
	type IdJogador,
	type MensagemCliente,
	type MensagemServidor,
	PARAMETRO_VERSAO,
	VERSAO_PROTOCOLO,
	visaoDoJogador,
} from "@pixel-pot/engine";
import {
	type Connection,
	type ConnectionContext,
	Server,
	type WSMessage,
} from "partyserver";
import { base64urlAleatorio } from "./aleatorio.ts";
import { Persistencia, type Sessao } from "./persistencia.ts";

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

	override async onConnect(
		conexao: Conexao,
		{ request }: ConnectionContext,
	): Promise<void> {
		// ARQ-10: uma aba ou um service worker antigo recarrega a página.
		const versao = new URL(request.url).searchParams.get(PARAMETRO_VERSAO);
		if (versao !== String(VERSAO_PROTOCOLO)) {
			this.#enviar(conexao, {
				tipo: "VERSAO_INCOMPATIVEL",
				versaoServidor: VERSAO_PROTOCOLO,
			});
			conexao.close(
				CODIGO_FECHAMENTO.VERSAO_INCOMPATIVEL,
				"VERSAO_INCOMPATIVEL",
			);
			// A sala não é carregada, mas um link para uma sala que não existe
			// também não pode deixar nada gravado.
			if (this.persistencia.lerEstado() === null) {
				await this.persistencia.descartar();
			}
			return;
		}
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
		if (lida.data.tipo === "RECONECTAR") {
			this.#reconectar(conexao, carga.estado, lida.data.token);
			return;
		}
		this.#aplicar(conexao, carga.estado, lida.data);
	}

	/** SALA-08: o token da sessão liga a conexão de volta ao assento. */
	#reconectar(conexao: Conexao, estado: Estado, token: string): void {
		const idJogador = this.persistencia.jogadorDaSessao(token);
		if (idJogador === null || !sentado(estado, idJogador)) {
			this.#enviar(conexao, {
				tipo: "ERRO",
				idComando: null,
				erro: "SESSAO_INVALIDA",
			});
			return;
		}
		conexao.setState({ idJogador });
		this.#enviar(conexao, {
			tipo: "VISAO",
			visao: visaoDoJogador(estado, idJogador),
		});
	}

	/**
	 * Um comando já aplicado chega de novo. De quem já tem assento, é um toque
	 * duplo e é ignorado. De uma conexão ainda visitante, é o reenvio de quem
	 * caiu antes de receber o token do comando que o sentou: ela volta ao
	 * assento e recebe o token de novo (SALA-08). O idComando só é conhecido
	 * de quem o gerou.
	 */
	#repetido(conexao: Conexao, estado: Estado, comando: Comando): void {
		// Os comandos do servidor, como o TEMPO_ESGOTADO, não têm jogador.
		if (!("idJogador" in comando)) {
			return;
		}
		const { idJogador: autor } = comando;
		if (sentado(estado, idJogadorDe(conexao)) || !sentado(estado, autor)) {
			return;
		}
		const token = this.persistencia.tokenDoJogador(autor);
		if (token === null) {
			return;
		}
		conexao.setState({ idJogador: autor });
		this.#enviar(conexao, { tipo: "SESSAO", token });
		this.#enviar(conexao, {
			tipo: "VISAO",
			visao: visaoDoJogador(estado, autor),
		});
	}

	/** O cano genérico: valida, aplica, grava e manda a visão a cada um. */
	#aplicar(
		conexao: Conexao,
		estado: Estado,
		mensagem: Extract<MensagemCliente, { tipo: "COMANDO" }>,
	): void {
		const { idComando, versao, comando: pedido } = mensagem;
		// CONF-04: um comando repetido (toque duplo, reenvio) não é aplicado.
		const aplicado = this.persistencia.comandoAplicado(idComando);
		if (aplicado !== null) {
			this.#repetido(conexao, estado, aplicado);
			return;
		}
		const idJogador = idJogadorDe(conexao);
		const comando: Comando = { ...pedido, idJogador, versao };
		const agora = Date.now();
		const semente = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
		const resultado = aplicar(estado, comando, {
			agora,
			conectados: this.#conectados(),
			semente,
		});
		if (!resultado.ok) {
			this.#enviar(conexao, { tipo: "ERRO", idComando, erro: resultado.erro });
			return;
		}
		// Quem acabou de ganhar um assento recebe o token da sessão (SALA-08).
		const sessao: Sessao | undefined =
			!sentado(estado, idJogador) && sentado(resultado.estado, idJogador)
				? { token: base64urlAleatorio(32), idJogador }
				: undefined;
		this.persistencia.gravar(
			resultado.estado,
			{
				idComando,
				comando,
				agora,
				semente,
				partida: resultado.estado.partida,
				versao: resultado.estado.versao,
			},
			sessao,
		);
		if (sessao !== undefined) {
			this.#enviar(conexao, { tipo: "SESSAO", token: sessao.token });
		}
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

	/**
	 * Os jogadores com WebSocket aberto (o partyserver lê `getWebSockets`),
	 * até a presença por ping (E-26).
	 */
	#conectados(): IdJogador[] {
		const ids = new Set(
			Array.from(this.getConnections<EstadoConexao>(), idJogadorDe),
		);
		return [...ids];
	}

	#recusar(
		conexao: Conexao,
		motivo: "SALA_EXPIRADA" | "SALA_INEXISTENTE",
	): void {
		this.#enviar(conexao, { tipo: "SALA_INDISPONIVEL", motivo });
		conexao.close(CODIGO_FECHAMENTO.SALA_INDISPONIVEL, motivo);
	}

	#enviar(conexao: Conexao, mensagem: MensagemServidor): void {
		conexao.send(JSON.stringify(mensagem));
	}
}

function sentado(estado: Estado, idJogador: IdJogador): boolean {
	return estado.jogadores.some((jogador) => jogador.id === idJogador);
}

/**
 * O id de jogador da conexão. Uma conexão nova é visitante, com um id próprio
 * ainda sem assento: o ENTRAR senta este id, e o RECONECTAR o troca pelo do
 * token.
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
