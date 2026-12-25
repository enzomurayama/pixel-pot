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
	OFFLINE_DEPOIS,
	PARAMETRO_VERSAO,
	PING,
	PONG,
	proximoPrazo,
	type Resultado,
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

/** SALA-13: sem jogador conectado nem comando por este tempo, a sala some. */
const SEM_ATIVIDADE = 60 * 60 * 1_000;

/** A etiqueta da conexão com o horário em que ela abriu (ARQ-09). */
const ETIQUETA_ABERTURA = "aberta:";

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

	/** A cada vez que o Durable Object acorda: a hibernação esquece o par. */
	override onStart(): void {
		this.ctx.setWebSocketAutoResponse(
			new WebSocketRequestResponsePair(PING, PONG),
		);
	}

	/** O horário vai na etiqueta, porque o state guarda só o id do jogador. */
	override getConnectionTags(): string[] {
		return [`${ETIQUETA_ABERTURA}${Date.now()}`];
	}

	/** Chamado pelo Worker no POST /api/salas. */
	async criar(): Promise<void> {
		const estado = estadoInicial(this.name);
		this.persistencia.criar(estado);
		await this.#registrarAtividade(estado);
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
		this.#enviarVisao(conexao, carga.estado);
		// Uma sala sem alarme (de antes dele, ou se ele falhou vezes demais)
		// ficaria parada num turno vencido.
		if ((await this.ctx.storage.getAlarm()) === null) {
			await this.#agendar(carga.estado);
		}
	}

	/** SALA-13: a hora sem atividade conta de quando o jogador se desconecta. */
	override async onClose(conexao: Conexao): Promise<void> {
		const carga = await this.#carregar();
		const idJogador = conexao.state?.idJogador;
		if (
			carga.tipo === "ok" &&
			idJogador !== undefined &&
			sentado(carga.estado, idJogador)
		) {
			const { estado } = await this.#verificar(carga.estado);
			await this.#registrarAtividade(estado);
		}
	}

	/**
	 * O alarme único (ARQ-08), no prazo mais próximo: o da limpeza, só do
	 * servidor, ou o do engine, que vira um comando do sistema.
	 */
	override async onAlarm(): Promise<void> {
		const carga = await this.#carregar();
		if (carga.tipo === "indisponivel") {
			this.#recusarTodas(carga.motivo);
			return;
		}
		const { estado } = carga;
		const agora = Date.now();
		const limpeza = this.persistencia.lerLimpeza();
		if (limpeza !== null && agora >= limpeza.horario) {
			// As conexões podem sumir sem passar pelo onClose, como num deploy. Se
			// a última notícia era de gente na sala, a hora recomeça.
			if (!limpeza.comJogador && !this.#haJogador(estado)) {
				await this.persistencia.descartar();
				this.#recusarTodas("SALA_EXPIRADA");
				return;
			}
			this.#marcarLimpeza(estado);
		}
		const prazo = proximoPrazo(estado);
		if (prazo === null || agora < prazo.horario) {
			await this.#agendar(estado);
			return;
		}
		const resultado = await this.#executar(estado, crypto.randomUUID(), {
			tipo: prazo.tipo,
			versao: estado.versao,
		});
		if (!resultado.ok) {
			// Sem o erro, o alarme ficaria marcado para um prazo que já passou. O
			// Durable Object tenta de novo, cada vez mais devagar.
			throw new Error(`${prazo.tipo}: ${resultado.erro}`);
		}
		if (resultado.mudou) {
			this.#enviarVisaoATodas(resultado.estado);
		}
	}

	/**
	 * ARQ-09: alguém se conectou ou caiu, e não é preciso esperar a verificação
	 * do alarme. Se a presença mudou, manda a visão a todos.
	 */
	async #verificar(estado: Estado): Promise<Extract<Resultado, { ok: true }>> {
		const resultado = await this.#executar(estado, crypto.randomUUID(), {
			tipo: "VERIFICAR_PRESENCA",
			versao: estado.versao,
		});
		if (!resultado.ok) {
			throw new Error(`VERIFICAR_PRESENCA: ${resultado.erro}`);
		}
		if (resultado.mudou) {
			this.#enviarVisaoATodas(resultado.estado);
		}
		return resultado;
	}

	override async onMessage(
		conexao: Conexao,
		mensagem: WSMessage,
	): Promise<void> {
		const carga = await this.#carregar();
		if (carga.tipo === "indisponivel") {
			this.#recusarTodas(carga.motivo);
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
			await this.#reconectar(conexao, carga.estado, lida.data.token);
			return;
		}
		await this.#aplicar(conexao, carga.estado, lida.data);
	}

	/** SALA-08: o token da sessão liga a conexão de volta ao assento. */
	async #reconectar(
		conexao: Conexao,
		estado: Estado,
		token: string,
	): Promise<void> {
		const idJogador = this.persistencia.jogadorDaSessao(token);
		if (idJogador === null || !sentado(estado, idJogador)) {
			this.#enviar(conexao, {
				tipo: "ERRO",
				idComando: null,
				erro: "SESSAO_INVALIDA",
			});
			return;
		}
		await this.#sentar(conexao, estado, idJogador);
	}

	/** A conexão volta ao assento, e o jogador conta como conectado (ARQ-09). */
	async #sentar(
		conexao: Conexao,
		estado: Estado,
		idJogador: IdJogador,
	): Promise<void> {
		conexao.setState({ idJogador });
		const depois = await this.#verificar(estado);
		if (!depois.mudou) {
			this.#enviarVisao(conexao, estado);
		}
		await this.#registrarAtividade(depois.estado);
	}

	/**
	 * Um comando já aplicado chega de novo. De quem já tem assento, é um toque
	 * duplo e é ignorado. De uma conexão ainda visitante, é o reenvio de quem
	 * caiu antes de receber o token do comando que o sentou: ela volta ao
	 * assento e recebe o token de novo (SALA-08). O idComando só é conhecido
	 * de quem o gerou.
	 */
	async #repetido(
		conexao: Conexao,
		estado: Estado,
		comando: Comando,
	): Promise<void> {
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
		this.#enviar(conexao, { tipo: "SESSAO", token });
		await this.#sentar(conexao, estado, autor);
	}

	/** O cano genérico: valida, aplica, grava e manda a visão a cada um. */
	async #aplicar(
		conexao: Conexao,
		estado: Estado,
		mensagem: Extract<MensagemCliente, { tipo: "COMANDO" }>,
	): Promise<void> {
		const { idComando, versao, comando: pedido } = mensagem;
		// CONF-04: um comando repetido (toque duplo, reenvio) não é aplicado.
		const aplicado = this.persistencia.comandoAplicado(idComando);
		if (aplicado !== null) {
			await this.#repetido(conexao, estado, aplicado);
			return;
		}
		const idJogador = idJogadorDe(conexao);
		// Quem acabou de ganhar um assento recebe o token da sessão (SALA-08).
		const sessao = { token: base64urlAleatorio(32), idJogador };
		const resultado = await this.#executar(
			estado,
			idComando,
			{ ...pedido, idJogador, versao },
			sessao,
		);
		if (!resultado.ok) {
			this.#enviar(conexao, { tipo: "ERRO", idComando, erro: resultado.erro });
			return;
		}
		if (ganhouAssento(estado, resultado.estado, idJogador)) {
			this.#enviar(conexao, { tipo: "SESSAO", token: sessao.token });
		}
		this.#enviarVisaoATodas(resultado.estado);
	}

	/**
	 * Aplica um comando, de um jogador ou do sistema, e, se ele valer, grava o
	 * estado e marca o próximo alarme.
	 */
	async #executar(
		estado: Estado,
		idComando: string,
		comando: Comando,
		/** A sessão a gravar, se o comando der um assento a quem o enviou. */
		sessao?: Sessao,
	): Promise<Resultado> {
		const agora = Date.now();
		const semente = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
		const conectados = this.#conectados();
		const resultado = aplicar(estado, comando, { agora, conectados, semente });
		if (!resultado.ok) {
			return resultado;
		}
		const depois = resultado.estado;
		if (!resultado.mudou) {
			this.persistencia.gravarEstado(depois);
			await this.#agendar(depois);
			return resultado;
		}
		this.persistencia.gravar(
			depois,
			{
				idComando,
				comando,
				agora,
				semente,
				conectados,
				partida: depois.partida,
				versao: depois.versao,
			},
			sessao && ganhouAssento(estado, depois, sessao.idJogador)
				? sessao
				: undefined,
		);
		// SALA-13: os comandos do sistema não são atividade, senão uma partida
		// abandonada, com os turnos acabando um depois do outro, não sumiria.
		await ("idJogador" in comando
			? this.#registrarAtividade(depois)
			: this.#agendar(depois));
		return resultado;
	}

	/** Adia a limpeza da sala (SALA-13) e marca o próximo alarme. */
	async #registrarAtividade(estado: Estado): Promise<void> {
		this.#marcarLimpeza(estado);
		await this.#agendar(estado);
	}

	/** Marca a limpeza para daqui a uma hora e devolve o horário. */
	#marcarLimpeza(estado: Estado): number {
		const horario = Date.now() + SEM_ATIVIDADE;
		this.persistencia.marcarLimpeza({
			horario,
			comJogador: this.#haJogador(estado),
		});
		return horario;
	}

	/** ARQ-08: um só alarme, para o prazo mais próximo. */
	async #agendar(estado: Estado): Promise<void> {
		const limpeza =
			this.persistencia.lerLimpeza()?.horario ?? this.#marcarLimpeza(estado);
		await this.ctx.storage.setAlarm(
			Math.min(limpeza, proximoPrazo(estado)?.horario ?? limpeza),
		);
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
	 * Os jogadores com sinal de vida nos últimos 30 s (ARQ-09). Um celular
	 * bloqueado nem sempre fecha o WebSocket.
	 */
	#conectados(): IdJogador[] {
		const agora = Date.now();
		const ids = new Set(
			Array.from(this.getConnections<EstadoConexao>())
				.filter((c) => agora - this.ultimoSinal(c) <= OFFLINE_DEPOIS)
				.map(idJogadorDe),
		);
		return [...ids];
	}

	/** O horário do último ping ou, antes do primeiro, o da conexão. */
	ultimoSinal(conexao: Conexao): number {
		const ping = this.ctx.getWebSocketAutoResponseTimestamp(conexao);
		const abertura = conexao.tags.find((tag) =>
			tag.startsWith(ETIQUETA_ABERTURA),
		);
		return (
			ping?.getTime() ?? Number(abertura?.slice(ETIQUETA_ABERTURA.length) ?? 0)
		);
	}

	/** Se alguém com assento está conectado; um visitante não conta (SALA-13). */
	#haJogador(estado: Estado): boolean {
		return this.#conectados().some((id) => sentado(estado, id));
	}

	#recusar(
		conexao: Conexao,
		motivo: "SALA_EXPIRADA" | "SALA_INEXISTENTE",
	): void {
		this.#enviar(conexao, { tipo: "SALA_INDISPONIVEL", motivo });
		conexao.close(CODIGO_FECHAMENTO.SALA_INDISPONIVEL, motivo);
	}

	#recusarTodas(motivo: "SALA_EXPIRADA" | "SALA_INEXISTENTE"): void {
		for (const conexao of this.getConnections<EstadoConexao>()) {
			this.#recusar(conexao, motivo);
		}
	}

	/** Manda a visão de quem está na conexão, com a hora do servidor. */
	#enviarVisao(conexao: Conexao, estado: Estado): void {
		this.#enviar(conexao, {
			tipo: "VISAO",
			agora: Date.now(),
			visao: visaoDoJogador(estado, idJogadorDe(conexao)),
		});
	}

	#enviarVisaoATodas(estado: Estado): void {
		for (const conexao of this.getConnections<EstadoConexao>()) {
			this.#enviarVisao(conexao, estado);
		}
	}

	#enviar(conexao: Conexao, mensagem: MensagemServidor): void {
		conexao.send(JSON.stringify(mensagem));
	}
}

function sentado(estado: Estado, idJogador: IdJogador): boolean {
	return estado.jogadores.some((jogador) => jogador.id === idJogador);
}

function ganhouAssento(
	antes: Estado,
	depois: Estado,
	idJogador: IdJogador,
): boolean {
	return !sentado(antes, idJogador) && sentado(depois, idJogador);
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
