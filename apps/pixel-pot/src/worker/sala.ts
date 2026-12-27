import {
	acabouOSigilo,
	aplicar,
	CODIGO_FECHAMENTO,
	type CodigoErro,
	type Comando,
	comprasEmSigilo,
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
	VISITANTES_DEMAIS,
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

/** O código do link de um assento e o token que o aparelho criou para ele. */
type LinkDoAssento = { codigo: string; token: string };

/**
 * O state da conexão guarda só o id do jogador (ARQ-09) e, enquanto as compras
 * estão em sigilo, o link que espera para abrir (SALA-09).
 */
type EstadoConexao = {
	idJogador: string;
	espera?: { link: LinkDoAssento; desde: number };
};
type Conexao = Connection<EstadoConexao>;

/** SALA-13: sem jogador conectado nem comando por este tempo, a sala some. */
const SEM_ATIVIDADE = 60 * 60 * 1_000;

/**
 * Quantas conexões sem assento uma sala mantém: os 10 lugares da mesa, com
 * folga para abas repetidas. O link basta para abrir uma.
 */
export const MAXIMO_VISITANTES = 30;

/**
 * O tamanho de uma mensagem do cliente, em caracteres. A maior do protocolo, a
 * configuração da sala, fica bem abaixo disto.
 */
const TAMANHO_MAXIMO_MENSAGEM = 16 * 1_024;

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
		this.#limitarVisitantes(conexao, carga.estado);
		// Uma sala sem alarme (de antes dele, ou se ele falhou vezes demais)
		// ficaria parada num turno vencido.
		if ((await this.ctx.storage.getAlarm()) === null) {
			await this.#agendar(carga.estado);
		}
	}

	/**
	 * Com visitantes demais, sai a conexão mais antiga. Nunca a que chega: um
	 * jogador que reconecta também começa como visitante, e uma sala cheia deles
	 * não pode tirá-lo do assento (SALA-08). Nem o ping nem o id servem para
	 * escolher: os dois estão nas mãos do cliente, e o id pode se repetir.
	 */
	#limitarVisitantes(nova: Conexao, estado: Estado): void {
		const visitantes = Array.from(this.getConnections<EstadoConexao>()).filter(
			(conexao) => !sentado(estado, idJogadorDe(conexao)),
		);
		if (visitantes.length <= MAXIMO_VISITANTES) {
			return;
		}
		visitantes
			.filter((conexao) => conexao !== nova)
			.reduce((antiga, outra) =>
				abertura(outra) < abertura(antiga) ? outra : antiga,
			)
			.close(VISITANTES_DEMAIS, "VISITANTES_DEMAIS");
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
			await this.#abrirOsQueEsperam(estado, resultado.estado);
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
		// Antes de ler a sala: uma mensagem inválida não custa mais que isto.
		const lida = esquemaMensagemCliente.safeParse(lerJson(mensagem));
		if (!lida.success) {
			this.#enviarErro(conexao, "MENSAGEM_INVALIDA");
			return;
		}
		const carga = await this.#carregar();
		if (carga.tipo === "indisponivel") {
			this.#recusarTodas(carga.motivo);
			return;
		}
		switch (lida.data.tipo) {
			case "RECONECTAR":
				await this.#reconectar(conexao, carga.estado, lida.data);
				return;
			case "REATRIBUIR_ASSENTO":
				await this.#reatribuir(conexao, carga.estado, lida.data.jogador);
				return;
			case "COMANDO":
				await this.#aplicar(conexao, carga.estado, lida.data);
		}
	}

	/**
	 * Liga a conexão a um assento: pelo link (SALA-09) ou, se ele não veio ou
	 * foi recusado, pelo token da sessão (SALA-08).
	 */
	async #reconectar(
		conexao: Conexao,
		estado: Estado,
		{ token, link }: Extract<MensagemCliente, { tipo: "RECONECTAR" }>,
	): Promise<void> {
		const idJogador = this.#donoDoToken(estado, token);
		const recusa =
			link && (await this.#abrirLink(conexao, estado, link, idJogador));
		if (link !== undefined && recusa === null) {
			return;
		}
		if (idJogador !== null) {
			await this.#sentar(conexao, estado, idJogador);
		} else if (
			// Quem espera com um link não precisa do token que perdeu.
			recusa !== "LINK_BLOQUEADO" &&
			(token !== undefined || link === undefined)
		) {
			this.#enviarErro(conexao, "SESSAO_INVALIDA");
		}
		if (recusa) {
			this.#enviarErro(conexao, recusa);
		}
	}

	#donoDoToken(estado: Estado, token: string | undefined): IdJogador | null {
		const idJogador =
			token === undefined ? null : this.persistencia.jogadorDaSessao(token);
		return idJogador !== null && sentado(estado, idJogador) ? idJogador : null;
	}

	/**
	 * SALA-09: o aparelho do link fica com o assento, na sessão que ele criou. O
	 * antigo o perde na hora, mesmo conectado, e vira visitante. Um aparelho que
	 * já tem outro assento na sala não gasta o link, senão perderia o dele. Com
	 * as compras em sigilo, o link espera: aberto pelo líder, que o gerou, ele
	 * mostraria a compra do dono do assento (APR-09). O aparelho que já está no
	 * assento a vê de qualquer jeito, e não espera.
	 * Devolve o motivo da recusa, ou null.
	 */
	async #abrirLink(
		conexao: Conexao,
		estado: Estado,
		link: LinkDoAssento,
		/** O assento que o aparelho já tem. */
		atual: IdJogador | null,
		sigilo = comprasEmSigilo(estado.fase),
	): Promise<CodigoErro | null> {
		// O link já valeu, e a resposta se perdeu numa queda.
		const repetido = this.#donoDoToken(estado, link.token);
		const idJogador =
			repetido ?? this.persistencia.jogadorDoCodigo(link.codigo);
		if (idJogador === null) {
			return "CODIGO_INVALIDO";
		}
		if (atual !== null && atual !== idJogador) {
			return "APARELHO_COM_ASSENTO";
		}
		if (repetido === null && atual === null && sigilo) {
			conexao.setState({
				idJogador: idJogadorDe(conexao),
				espera: { link, desde: Date.now() },
			});
			return "LINK_BLOQUEADO";
		}
		if (repetido === null) {
			this.persistencia.trocarSessao({ token: link.token, idJogador });
			for (const antiga of this.getConnections<EstadoConexao>()) {
				if (antiga !== conexao && idJogadorDe(antiga) === idJogador) {
					antiga.setState({ idJogador: crypto.randomUUID() });
					this.#enviarVisao(antiga, estado);
				}
			}
		}
		this.#enviar(conexao, { tipo: "SESSAO", token: link.token });
		await this.#sentar(conexao, estado, idJogador);
		return null;
	}

	/**
	 * SALA-09: as compras foram reveladas, e os links que esperavam abrem, na
	 * ordem em que chegaram; uma conexão morta não gasta o dela. É o servidor
	 * que os abre, no mesmo passo: se cada aparelho pedisse de novo, um que
	 * demorasse de propósito veria a compra da rodada seguinte (APR-09).
	 */
	async #abrirOsQueEsperam(antes: Estado, depois: Estado): Promise<void> {
		if (!acabouOSigilo(antes, depois)) {
			return;
		}
		const esperas = this.#conexoesVivas()
			.flatMap((conexao) => {
				const espera = conexao.state?.espera;
				return espera ? [{ conexao, ...espera }] : [];
			})
			.sort((uma, outra) => uma.desde - outra.desde);
		for (const { conexao, link } of esperas) {
			conexao.setState({ idJogador: idJogadorDe(conexao) });
			// O link anterior pode ter mudado a presença.
			const carga = await this.#carregar();
			if (carga.tipo !== "ok") {
				return;
			}
			const recusa = await this.#abrirLink(
				conexao,
				carga.estado,
				link,
				null,
				false,
			);
			if (recusa !== null) {
				this.#enviarErro(conexao, recusa);
			}
		}
	}

	/** SALA-09: só o líder pede um código, para qualquer assento, até o dele. */
	async #reatribuir(
		conexao: Conexao,
		estado: Estado,
		jogador: IdJogador,
	): Promise<void> {
		if (idJogadorDe(conexao) !== estado.idLider) {
			this.#enviarErro(conexao, "SO_O_LIDER");
			return;
		}
		if (!sentado(estado, jogador)) {
			this.#enviarErro(conexao, "JOGADOR_FORA_DA_SALA");
			return;
		}
		const codigo = base64urlAleatorio(16);
		this.persistencia.guardarCodigo(codigo, jogador);
		this.#enviar(conexao, { tipo: "CODIGO_ASSENTO", jogador, codigo });
		await this.#registrarAtividade(estado);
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
	 * de quem o gerou. Se o assento já foi para outro aparelho por um link, o
	 * reenvio não o devolve ao antigo (SALA-09). Quem não tem mais o assento é
	 * avisado, porque o cliente espera a resposta do ENTRAR (CONF-04).
	 */
	async #repetido(
		conexao: Conexao,
		estado: Estado,
		idComando: string,
		comando: Comando,
	): Promise<void> {
		// Os comandos do servidor, como o TEMPO_ESGOTADO, não têm jogador.
		if (!("idJogador" in comando)) {
			return;
		}
		const { idJogador: autor } = comando;
		if (sentado(estado, idJogadorDe(conexao))) {
			return;
		}
		const token = sentado(estado, autor)
			? this.persistencia.tokenDaEntrada(autor)
			: null;
		if (token === null) {
			if (comando.tipo === "ENTRAR") {
				const erro = "SESSAO_INVALIDA";
				this.#enviar(conexao, { tipo: "ERRO", idComando, erro });
			}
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
			await this.#repetido(conexao, estado, idComando, aplicado);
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
		await this.#abrirOsQueEsperam(estado, resultado.estado);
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

	/** Os jogadores com uma conexão que dá sinal de vida (ARQ-09). */
	#conectados(): IdJogador[] {
		return [...new Set(this.#conexoesVivas().map(idJogadorDe))];
	}

	/**
	 * As conexões com sinal de vida nos últimos 30 s (ARQ-09). Um celular
	 * bloqueado nem sempre fecha o WebSocket.
	 */
	#conexoesVivas(): Conexao[] {
		const agora = Date.now();
		return Array.from(this.getConnections<EstadoConexao>()).filter(
			(conexao) => agora - this.ultimoSinal(conexao) <= OFFLINE_DEPOIS,
		);
	}

	/** O horário do último ping ou, antes do primeiro, o da conexão. */
	ultimoSinal(conexao: Conexao): number {
		const ping = this.ctx.getWebSocketAutoResponseTimestamp(conexao);
		return ping?.getTime() ?? abertura(conexao);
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

	/** Um erro que não é de um comando. */
	#enviarErro(conexao: Conexao, erro: CodigoErro): void {
		this.#enviar(conexao, { tipo: "ERRO", idComando: null, erro });
	}

	#enviar(conexao: Conexao, mensagem: MensagemServidor): void {
		conexao.send(JSON.stringify(mensagem));
	}
}

/**
 * Quando a conexão abriu. A primeira etiqueta é o id, que o cliente escolhe na
 * URL e poderia imitar a da abertura.
 */
function abertura(conexao: Conexao): number {
	const etiqueta = conexao.tags
		.slice(1)
		.find((tag) => tag.startsWith(ETIQUETA_ABERTURA));
	return Number(etiqueta?.slice(ETIQUETA_ABERTURA.length) ?? 0);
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
	if (
		typeof mensagem !== "string" ||
		mensagem.length > TAMANHO_MAXIMO_MENSAGEM
	) {
		return null;
	}
	try {
		return JSON.parse(mensagem);
	} catch {
		return null;
	}
}
