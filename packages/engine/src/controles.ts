import type { Comando, Contexto } from "./comandos.ts";
import type { CodigoErro } from "./erros.ts";
import type { Estado, IdJogador } from "./estado.ts";
import { devolucoesDa, liquidar } from "./liquidacao.ts";
import { emRodada } from "./mesa.ts";
import { sairDaRodada } from "./rodada.ts";

type ComandoDeControle = Extract<
	Comando,
	{
		tipo:
			| "ELIMINAR_JOGADOR"
			| "DECLARAR_VENCEDOR_PARTIDA"
			| "REMOVER_JOGADOR"
			| "PASSAR_LIDERANCA";
	}
>;

/**
 * Os controles do líder sobre a partida e a sala. Como nos da rodada real, o
 * que vale é a liderança, não se ele ainda joga (LID-01).
 */
export function controlarPartida(
	estado: Estado,
	comando: ComandoDeControle,
	contexto: Contexto,
): Estado | CodigoErro {
	if (comando.idJogador !== estado.idLider) {
		return "SO_O_LIDER";
	}
	const { jogador } = comando;
	switch (comando.tipo) {
		case "ELIMINAR_JOGADOR":
			return eliminar(estado, jogador, contexto);
		case "DECLARAR_VENCEDOR_PARTIDA":
			return declararVencedor(estado, jogador, contexto);
		case "REMOVER_JOGADOR":
			return remover(estado, jogador, contexto);
		case "PASSAR_LIDERANCA":
			return passarLideranca(estado, jogador, contexto);
	}
}

/** ELI-06: vale como sair da rodada, e o saldo que resta sai do jogo. */
function eliminar(
	estado: Estado,
	jogador: IdJogador,
	{ agora }: Contexto,
): Estado | CodigoErro {
	if (!emRodada(estado)) {
		return "FORA_DA_FASE";
	}
	if (!naPartida(estado, jogador)) {
		return "JOGADOR_FORA_DA_PARTIDA";
	}
	const lugares = estado.mesa.lugares.map((lugar) =>
		lugar.id === jogador ? { ...lugar, saldo: 0, eliminado: true } : lugar,
	);
	return sairDaRodada(
		{ ...estado, mesa: { ...estado.mesa, lugares } },
		jogador,
		agora,
	);
}

/** ELI-07: a rodada em andamento é anulada antes, e a partida acaba. */
function declararVencedor(
	estado: Estado,
	jogador: IdJogador,
	{ agora }: Contexto,
): Estado | CodigoErro {
	if (!emRodada(estado)) {
		return "FORA_DA_FASE";
	}
	return naPartida(estado, jogador)
		? liquidar(estado, "ANULADA", devolucoesDa(estado), agora, jogador)
		: "JOGADOR_FORA_DA_PARTIDA";
}

/**
 * INA-04: tira da sala e, durante a partida, da mesa, com o saldo. O que ele
 * pôs no pote fica no pote: por isso ele continua entre os participantes da
 * rodada em andamento.
 */
function remover(
	estado: Estado,
	jogador: IdJogador,
	{ agora }: Contexto,
): Estado | CodigoErro {
	if (jogador === estado.idLider) {
		return "LIDER_NAO_SE_REMOVE";
	}
	const { mesa, jogadores } = estado;
	const removido = jogadores.find(({ id }) => id === jogador);
	if (removido === undefined) {
		return "JOGADOR_FORA_DA_SALA";
	}
	const semEle: Estado = {
		...estado,
		jogadores: jogadores.filter(({ id }) => id !== jogador),
		mesa: mesa && {
			...mesa,
			lugares: mesa.lugares.filter(({ id }) => id !== jogador),
			removidos: [...mesa.removidos, removido],
		},
	};
	return emRodada(semEle) ? sairDaRodada(semEle, jogador, agora) : semEle;
}

/** LID-03: só para quem está na sala e conectado, ativo ou eliminado. */
function passarLideranca(
	estado: Estado,
	jogador: IdJogador,
	{ conectados }: Contexto,
): Estado | CodigoErro {
	const sentado = estado.jogadores.some(({ id }) => id === jogador);
	return sentado && conectados.includes(jogador)
		? { ...estado, idLider: jogador }
		: "NOVO_LIDER_DESCONECTADO";
}

/** Se o jogador ainda está na partida, também se já saiu da rodada. */
function naPartida({ mesa }: Estado, jogador: IdJogador): boolean {
	return (
		mesa?.lugares.some(({ id, eliminado }) => id === jogador && !eliminado) ??
		false
	);
}
