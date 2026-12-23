import {
	type ComandoCliente,
	esquemaIdSala,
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
	/** A sala expirou (ARQ-12) ou nunca existiu: não há o que reconectar. */
	indisponivel: "SALA_EXPIRADA" | "SALA_INEXISTENTE" | null;
	/** O servidor tem outra versão do protocolo: recarregar (ARQ-10). */
	versaoIncompativel: boolean;
	/** No máximo um comando por vez, reenviado com o mesmo idComando se a conexão cair. */
	pendente: ComandoPendente | null;
};

export type Tela =
	| "conectando"
	| "versao-incompativel"
	| "indisponivel"
	| "lobby"
	| "partida-em-andamento";

export function estadoInicialSala(idSala: string): EstadoSala {
	return {
		idSala,
		conexao: "conectando",
		visao: null,
		// Um link com um id fora do formato nem tenta conectar.
		indisponivel: esquemaIdSala.safeParse(idSala).success
			? null
			: "SALA_INEXISTENTE",
		versaoIncompativel: false,
		pendente: null,
	};
}

/** Aplica uma mensagem do servidor ao estado do cliente. */
export function receber(
	estado: EstadoSala,
	mensagem: MensagemServidor,
): EstadoSala {
	switch (mensagem.tipo) {
		case "VISAO": {
			// Uma visão mais nova que a do comando pendente o resolve: ou ele foi
			// aplicado, ou outro comando passou na frente e o dele será recusado.
			const resolvido =
				estado.pendente !== null &&
				mensagem.visao.versao > estado.pendente.versao;
			return {
				...estado,
				visao: mensagem.visao,
				pendente: resolvido ? null : estado.pendente,
			};
		}
		case "ERRO":
			return mensagem.idComando !== null &&
				mensagem.idComando === estado.pendente?.idComando
				? { ...estado, pendente: null }
				: estado;
		case "SESSAO":
			return estado;
		case "VERSAO_INCOMPATIVEL":
			return { ...estado, versaoIncompativel: true, pendente: null };
		case "SALA_INDISPONIVEL":
			return { ...estado, indisponivel: mensagem.motivo, pendente: null };
	}
}

/** Pode enviar um comando agora? Só com a visão e sem outro pendente. */
export function podeEnviar(estado: EstadoSala): boolean {
	return (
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
): ComandoPendente | null {
	if (!podeEnviar(estado) || estado.visao === null) {
		return null;
	}
	return { tipo: "COMANDO", idComando, versao: estado.visao.versao, comando };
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
	// O visitante não vê a mesa durante a partida: a sala está travada (SALA-07).
	if (estado.visao.fase !== "LOBBY" && estado.visao.eu === null) {
		return "partida-em-andamento";
	}
	return "lobby";
}
