import {
	CODIGO_FECHAMENTO,
	type ComandoCliente,
	esquemaIdSala,
	type IdJogador,
	type MensagemCliente,
	type MensagemServidor,
	type VisaoJogador,
} from "@pixel-pot/engine";

/** Um comando enviado que ainda não teve resposta do servidor. */
export type ComandoPendente = Extract<MensagemCliente, { tipo: "COMANDO" }>;

/** O que o cliente sabe da sala: só o que chega do servidor (ARQ-01, ARQ-07). */
export type EstadoSala = {
	idSala: string;
	conexao: "conectando" | "aberta" | "reconectando";
	visao: VisaoJogador | null;
	/**
	 * Quanto o relógio do servidor está à frente do deste aparelho, em ms: os
	 * prazos da visão são horários do servidor.
	 */
	desvio: number;
	/** O desvio é desta conexão, e não de uma anterior. */
	desvioMedido: boolean;
	/** A sala expirou (ARQ-12) ou nunca existiu: não há o que reconectar. */
	indisponivel: "SALA_EXPIRADA" | "SALA_INEXISTENTE" | null;
	/** O servidor tem outra versão do protocolo: recarregar (ARQ-10). */
	versaoIncompativel: boolean;
	/** No máximo um comando por vez, reenviado com o mesmo idComando se a conexão cair. */
	pendente: ComandoPendente | null;
	/**
	 * Mandou o RECONECTAR e espera a resposta (SALA-08). Até lá, a visão de
	 * visitante que o servidor manda ao conectar fica guardada, sem aparecer.
	 */
	aguardandoAssento: boolean;
	visaoDeVisitante: VisaoJogador | null;
	/** O link do assento espera as apostas fecharem para abrir (SALA-09). */
	linkBloqueado: boolean;
	/** O código que o líder pediu para um assento, à vista só dele (SALA-09). */
	codigoDoAssento: { jogador: IdJogador; codigo: string } | null;
};

export type Tela =
	| "conectando"
	| "versao-incompativel"
	| "indisponivel"
	| "lobby"
	| "partida"
	| "partida-em-andamento";

export function estadoInicialSala(idSala: string): EstadoSala {
	return {
		idSala,
		conexao: "conectando",
		visao: null,
		desvio: 0,
		desvioMedido: false,
		// Um link com um id fora do formato nem tenta conectar.
		indisponivel: esquemaIdSala.safeParse(idSala).success
			? null
			: "SALA_INEXISTENTE",
		versaoIncompativel: false,
		pendente: null,
		aguardandoAssento: false,
		visaoDeVisitante: null,
		linkBloqueado: false,
		codigoDoAssento: null,
	};
}

/** A conexão abriu; com um token ou um código, o RECONECTAR vai em seguida. */
export function abriu(estado: EstadoSala, pedeAssento: boolean): EstadoSala {
	return {
		...estado,
		conexao: "aberta",
		aguardandoAssento: pedeAssento,
		visaoDeVisitante: null,
		linkBloqueado: false,
		desvioMedido: false,
	};
}

/**
 * A conexão fechou. Os códigos próprios do protocolo encerram a sala mesmo
 * que a mensagem antes deles não tenha sido entendida; os outros reconectam.
 */
export function fechou(estado: EstadoSala, codigo: number): EstadoSala {
	switch (codigo) {
		case CODIGO_FECHAMENTO.VERSAO_INCOMPATIVEL:
			return { ...estado, versaoIncompativel: true, pendente: null };
		case CODIGO_FECHAMENTO.SALA_INDISPONIVEL:
			return {
				...estado,
				indisponivel: estado.indisponivel ?? "SALA_EXPIRADA",
				pendente: null,
			};
		default:
			return { ...estado, conexao: "reconectando" };
	}
}

/**
 * Passa a mostrar uma visão. Uma mais nova que a do comando pendente o
 * resolve: ou ele foi aplicado, ou outro comando passou na frente e o dele
 * será recusado.
 */
function mostrar(estado: EstadoSala, visao: VisaoJogador | null): EstadoSala {
	const { pendente } = estado;
	const resolvido =
		pendente !== null && visao !== null && resolveu(pendente, visao);
	return {
		...estado,
		visao,
		pendente: resolvido ? null : pendente,
		aguardandoAssento: false,
		visaoDeVisitante: null,
		linkBloqueado: estado.linkBloqueado && visao?.eu == null,
		// Quem deixou a liderança não tem mais o que fazer com o link.
		codigoDoAssento:
			visao !== null && visao.eu === visao.idLider
				? estado.codigoDoAssento
				: null,
	};
}

/**
 * A entrada, o voto e a compra esperam a vez deles: valem também depois das
 * entradas, dos votos e das escolhas dos outros (CONF-04).
 */
function resolveu(
	{ comando, versao }: ComandoPendente,
	visao: VisaoJogador,
): boolean {
	switch (comando.tipo) {
		case "ENTRAR":
			return visao.eu !== null;
		case "VOTAR": {
			const votacao = visao.mesa?.votacao;
			return votacao?.id !== comando.votacao || votacao.votou;
		}
		case "COMPRAR":
		case "NAO_COMPRAR": {
			const compras = visao.mesa?.compras;
			return (
				compras?.id !== comando.compras ||
				compras.escolheram.some((id) => id === visao.eu)
			);
		}
		default:
			return visao.versao > versao;
	}
}

/** Aplica uma mensagem do servidor ao estado do cliente. */
export function receber(
	estado: EstadoSala,
	mensagem: MensagemServidor,
	/** A hora deste aparelho quando a mensagem chegou. */
	agora: number,
): EstadoSala {
	switch (mensagem.tipo) {
		case "VISAO": {
			// Uma mensagem que demora (uma rede lenta, uma página parada no fundo)
			// só diminui a medida: a maior da conexão é a mais certa.
			const medido = mensagem.agora - agora;
			const relogio = {
				desvio: estado.desvioMedido ? Math.max(estado.desvio, medido) : medido,
				desvioMedido: true,
			};
			if (estado.aguardandoAssento && mensagem.visao.eu === null) {
				return { ...estado, ...relogio, visaoDeVisitante: mensagem.visao };
			}
			return { ...mostrar(estado, mensagem.visao), ...relogio };
		}
		case "ERRO":
			if (mensagem.erro === "LINK_BLOQUEADO") {
				return {
					...mostrar(estado, estado.visaoDeVisitante ?? estado.visao),
					linkBloqueado: true,
				};
			}
			// Enquanto o link esperava, o líder gerou outro.
			if (mensagem.erro === "CODIGO_INVALIDO" && estado.linkBloqueado) {
				return { ...estado, linkBloqueado: false };
			}
			// O token ou o código não vale mais: a pessoa segue como visitante.
			if (
				estado.aguardandoAssento &&
				(mensagem.erro === "SESSAO_INVALIDA" ||
					mensagem.erro === "CODIGO_INVALIDO")
			) {
				return mostrar(estado, estado.visaoDeVisitante ?? estado.visao);
			}
			return mensagem.idComando !== null &&
				mensagem.idComando === estado.pendente?.idComando
				? { ...estado, pendente: null }
				: estado;
		case "SESSAO":
			return estado;
		case "CODIGO_ASSENTO": {
			const { jogador, codigo } = mensagem;
			return { ...estado, codigoDoAssento: { jogador, codigo } };
		}
		case "VERSAO_INCOMPATIVEL":
			return { ...estado, versaoIncompativel: true, pendente: null };
		case "SALA_INDISPONIVEL":
			return { ...estado, indisponivel: mensagem.motivo, pendente: null };
	}
}

/**
 * Pode enviar um comando agora? Só com a conexão aberta, o assento já
 * recuperado, a visão e nenhum outro pendente.
 */
export function podeEnviar(estado: EstadoSala): boolean {
	return (
		estado.conexao === "aberta" &&
		!estado.aguardandoAssento &&
		estado.visao !== null &&
		estado.pendente === null &&
		estado.indisponivel === null &&
		!estado.versaoIncompativel
	);
}

/** Monta o comando com a versão da visão atual (CONF-04). */
export function montarComando(
	estado: EstadoSala,
	comando: ComandoCliente,
	idComando: string,
	/** A versão que a pessoa via, se não for a atual (CONF-04). */
	versao = estado.visao?.versao,
): ComandoPendente | null {
	if (!podeEnviar(estado) || versao === undefined) {
		return null;
	}
	return { tipo: "COMANDO", idComando, versao, comando };
}

/** Qual tela da sala mostrar. */
export function telaDaSala(estado: EstadoSala): Tela {
	if (estado.versaoIncompativel) {
		return "versao-incompativel";
	}
	if (estado.indisponivel !== null) {
		return "indisponivel";
	}
	if (estado.visao === null) {
		return "conectando";
	}
	if (estado.visao.fase === "LOBBY") {
		return "lobby";
	}
	// O visitante não vê a mesa durante a partida: a sala está travada (SALA-07).
	return estado.visao.mesa === null ? "partida-em-andamento" : "partida";
}
