import {
	CODIGO_FECHAMENTO,
	type ComandoCliente,
	esquemaMensagemServidor,
	type MensagemCliente,
	type MensagemServidor,
	PARAMETRO_VERSAO,
	PING,
	PONG,
	VERSAO_PROTOCOLO,
	type VisaoJogador,
} from "@pixel-pot/engine";
import PartySocket from "partysocket";
import { avisar, avisarSemFalta } from "../avisar.tsx";
import { mensagensDeErro } from "../erros.ts";
import { navegar } from "../rotas.ts";
import {
	abriu,
	estadoInicialSala,
	fechou,
	montarComando,
	receber,
} from "./estado.ts";
import { useSala } from "./loja.ts";
import {
	estaOffline,
	novidade,
	novidadeDaLideranca,
	novidadeDaVotacao,
} from "./novidades.ts";
import { batida, INTERVALO_PING } from "./pulso.ts";
import { apagarToken, guardarToken, lerToken } from "./sessao.ts";

let atual: PartySocket | null = null;

const codigosFinais = new Set<number>(Object.values(CODIGO_FECHAMENTO));

/**
 * Abre a conexão com a sala e devolve a função que a fecha. O PartySocket
 * reconecta sozinho (ARQ-09); a cada abertura, o token vai no RECONECTAR
 * (SALA-08), e o comando pendente é reenviado com o mesmo idComando.
 */
export function conectarSala(idSala: string): () => void {
	useSala.setState(estadoInicialSala(idSala), true);
	if (useSala.getState().indisponivel !== null) {
		return () => {};
	}
	const socket = new PartySocket({
		host: location.host,
		protocol: location.protocol === "https:" ? "wss" : "ws",
		party: "sala",
		room: idSala,
		// ARQ-10: a versão do protocolo vai na URL; o token, nunca.
		query: { [PARAMETRO_VERSAO]: String(VERSAO_PROTOCOLO) },
		// Os códigos próprios do protocolo encerram a sala: não há o que reconectar.
		shouldReconnectOnClose: (evento) => !codigosFinais.has(evento.code),
	});
	atual = socket;
	const enviar = (mensagem: MensagemCliente) =>
		socket.send(JSON.stringify(mensagem));

	let ultimoSinal = 0;
	let pingEnviado = 0;
	const bater = () => {
		// Fechado, o PartySocket guardaria o ping para depois.
		if (socket.readyState !== socket.OPEN) {
			return;
		}
		const agora = Date.now();
		const { visao } = useSala.getState();
		const proxima = batida({
			agora,
			ultimoSinal,
			offline: visao !== null && estaOffline(visao),
			escondida: document.hidden,
		});
		switch (proxima) {
			case "ping":
				pingEnviado = agora;
				socket.send(PING);
				return;
			case "reconectar":
				socket.reconnect();
				return;
			case "nada":
				return;
		}
	};
	const relogio = setInterval(bater, INTERVALO_PING);
	// Ao voltar para a página, sem esperar a próxima batida.
	document.addEventListener("visibilitychange", bater);

	socket.addEventListener("open", () => {
		ultimoSinal = Date.now();
		const token = lerToken(idSala);
		useSala.setState((estado) => abriu(estado, token !== null));
		if (token !== null) {
			enviar({ tipo: "RECONECTAR", token });
		}
		const { pendente } = useSala.getState();
		if (pendente !== null) {
			enviar(pendente);
		}
	});
	socket.addEventListener("close", (evento: CloseEvent) => {
		if (atual !== socket) {
			return;
		}
		if (evento.code === CODIGO_FECHAMENTO.SALA_INDISPONIVEL) {
			apagarToken(idSala);
		}
		if (evento.code === CODIGO_FECHAMENTO.VERSAO_INCOMPATIVEL) {
			recarregarUmaVez();
		}
		useSala.setState((estado) => fechou(estado, evento.code));
	});
	socket.addEventListener("message", (evento: MessageEvent) => {
		if (evento.data === PONG) {
			// O PONG pode esperar a página acordar, e o servidor conta do ping.
			ultimoSinal = pingEnviado;
			return;
		}
		const lida = esquemaMensagemServidor.safeParse(lerJson(evento.data));
		if (!lida.success) {
			return;
		}
		efeitos(socket, idSala, lida.data);
		if (lida.data.tipo === "VISAO") {
			contarNovidade(idSala, lida.data.visao);
		}
		useSala.setState((estado) => receber(estado, lida.data, Date.now()));
	});

	return () => {
		clearInterval(relogio);
		document.removeEventListener("visibilitychange", bater);
		if (atual === socket) {
			atual = null;
		}
		socket.close();
	};
}

/**
 * Envia um comando com a versão da visão que a pessoa via: a atual, ou a de
 * quando o modal de confirmação abriu (CONF-04). Um por vez, e só com a
 * conexão aberta, para não sair antes do RECONECTAR.
 */
export function enviarComando(comando: ComandoCliente, versao?: number): void {
	const pendente = montarComando(
		useSala.getState(),
		comando,
		crypto.randomUUID(),
		versao,
	);
	if (atual === null || pendente === null) {
		return;
	}
	useSala.setState({ pendente });
	atual.send(JSON.stringify(pendente));
}

/** O que cada mensagem faz fora do store: aparelho, toast e conexão. */
function efeitos(
	socket: PartySocket,
	idSala: string,
	mensagem: MensagemServidor,
): void {
	switch (mensagem.tipo) {
		case "SESSAO":
			guardarToken(idSala, mensagem.token);
			return;
		case "ERRO":
			if (mensagem.erro === "SESSAO_INVALIDA") {
				apagarToken(idSala);
				// A conexão caiu depois de o servidor aceitar a saída.
				if (saindoDaSala()) {
					irAoInicio();
					return;
				}
			}
			avisar(mensagensDeErro[mensagem.erro]);
			return;
		case "SALA_INDISPONIVEL":
			apagarToken(idSala);
			socket.close();
			return;
		case "VERSAO_INCOMPATIVEL":
			socket.close();
			recarregarUmaVez();
			return;
		case "VISAO":
			return;
	}
}

/** Se o comando à espera da resposta é a saída da sala (SALA-16). */
function saindoDaSala(): boolean {
	return useSala.getState().pendente?.comando.tipo === "SAIR_DA_SALA";
}

/** Quem saiu da sala vai à tela inicial; sair da rota fecha a conexão. */
function irAoInicio(): void {
	navegar("/");
	avisar("Você saiu da sala.");
}

/**
 * O que o líder fez com esta pessoa, e o que houve com a votação, desde a
 * última visão com o assento.
 */
function contarNovidade(idSala: string, visao: VisaoJogador): void {
	const { visao: antes, aguardandoAssento } = useSala.getState();
	// Ao reconectar, a primeira visão ainda é a de visitante.
	if (aguardandoAssento && visao.eu === null) {
		return;
	}
	if (antes?.eu != null && visao.eu === null) {
		apagarToken(idSala);
		if (saindoDaSala()) {
			irAoInicio();
			return;
		}
	}
	const recado = novidade(antes, visao, !aguardandoAssento);
	if (recado !== null) {
		avisarSemFalta(recado);
	}
	for (const daSala of [novidadeDaLideranca, novidadeDaVotacao]) {
		const outro = daSala(antes, visao, !aguardandoAssento);
		if (outro !== null) {
			(outro.semFalta ? avisarSemFalta : avisar)(outro.texto);
		}
	}
}

const CHAVE_RECARGA = "pixel-pot:recarregou-em";

/**
 * ARQ-10: recarrega a página para pegar a versão nova. Se já recarregou há
 * menos de um minuto (o deploy ainda não chegou a todos), fica na tela com o
 * botão de recarregar, em vez de entrar num ciclo.
 */
function recarregarUmaVez(): void {
	try {
		const ultima = Number(sessionStorage.getItem(CHAVE_RECARGA) ?? 0);
		if (Date.now() - ultima < 60_000) {
			return;
		}
		sessionStorage.setItem(CHAVE_RECARGA, String(Date.now()));
	} catch {
		return;
	}
	location.reload();
}

function lerJson(dados: unknown): unknown {
	if (typeof dados !== "string") {
		return null;
	}
	try {
		return JSON.parse(dados);
	} catch {
		return null;
	}
}
