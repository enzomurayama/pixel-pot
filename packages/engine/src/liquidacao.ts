import { arredondar } from "./arredondamento.ts";
import type { Estado, IdJogador, ResultadoRodada, Valor } from "./estado.ts";
import {
	comecarRodada,
	comVotacaoEncerrada,
	type EstadoEmRodada,
	poteDa,
} from "./mesa.ts";
import { comprasNoResultado } from "./resolucao.ts";

/*
 * A liquidação (APR-13): (2) o pote é pago, (4) quem ficou abaixo do valor
 * mínimo é eliminado e (5) a ordem avança. Os seguros (1) e os bônus (3) são
 * efeitos e entram na E-33. A conta é uma função só, `fecharRodada`, que
 * serve ao estado e à pré-visualização do cliente (CONF-03).
 */

/** O que a conta da liquidação precisa saber da mesa. */
export type ContasDaRodada = {
	lugares: readonly { id: IdJogador; saldo: number; eliminado: boolean }[];
	/** Na ordem de ação da rodada. */
	ordem: readonly IdJogador[];
	valorMinimo: number;
};

export type Fechamento = {
	/** Os saldos depois do pagamento, ainda sem o ante da próxima rodada. */
	saldos: { id: IdJogador; saldo: number }[];
	/** Quem foi eliminado nesta liquidação (ELI-01). */
	eliminados: IdJogador[];
	/** Os vencedores da partida; vazio se ela continua. */
	vencedores: IdJogador[];
	/** A ordem da próxima rodada; vazia se a partida acabou. */
	proximaOrdem: IdJogador[];
};

/**
 * VEN-04: o pote dividido entre os vencedores, em partes inteiras; a sobra
 * vai para o primeiro deles na ordem de ação da rodada.
 */
export function dividirPote(
	pote: number,
	vencedores: readonly IdJogador[],
	ordem: readonly IdJogador[],
): Valor[] {
	const naOrdem = ordem.filter((id) => vencedores.includes(id));
	const parte = arredondar(pote, naOrdem.length, "PARA_BAIXO");
	const sobra = pote - parte * naOrdem.length;
	return naOrdem.map((id, i) => ({
		id,
		valor: i === 0 ? parte + sobra : parte,
	}));
}

/**
 * Paga cada um, elimina e avança a ordem (APR-13, passos 2, 4 e 5). Com um
 * vencedor da partida declarado pelo líder (ELI-07), ela acaba aqui.
 */
export function fecharRodada(
	{ lugares, ordem, valorMinimo }: ContasDaRodada,
	recebidos: readonly Valor[],
	vencedorDaPartida?: IdJogador,
): Fechamento {
	const pagos = lugares.map((lugar) => ({
		...lugar,
		saldo:
			lugar.saldo + (recebidos.find(({ id }) => id === lugar.id)?.valor ?? 0),
	}));
	const saldos = pagos.map(({ id, saldo }) => ({ id, saldo }));
	const naPartida = pagos.filter(({ eliminado }) => !eliminado);
	// ELI-01: quem não consegue pagar o próximo ante é eliminado.
	const ficam = naPartida.filter(({ saldo }) => saldo >= valorMinimo);
	if (vencedorDaPartida !== undefined) {
		return {
			saldos,
			eliminados: idsMenos(naPartida, ficam).filter(
				(id) => id !== vencedorDaPartida,
			),
			vencedores: [vencedorDaPartida],
			proximaOrdem: [],
		};
	}
	if (ficam.length > 1) {
		return {
			saldos,
			eliminados: idsMenos(naPartida, ficam),
			vencedores: [],
			proximaOrdem: avancar(ordem).filter((id) =>
				ficam.some((lugar) => lugar.id === id),
			),
		};
	}
	// ELI-08: se ninguém sobra, vence o maior saldo; o empate divide a vitória.
	const maiorSaldo = Math.max(...naPartida.map(({ saldo }) => saldo));
	const vencedores =
		ficam.length === 1
			? ficam
			: naPartida.filter(({ saldo }) => saldo === maiorSaldo);
	return {
		saldos,
		eliminados: idsMenos(naPartida, vencedores),
		vencedores: vencedores.map(({ id }) => id),
		proximaOrdem: [],
	};
}

/**
 * ORD-02: a ordem avança no sentido horário, e quem agiu em segundo passa a
 * ser o primeiro. Os eliminados saem depois (ORD-04): se quem abriu a rodada
 * foi eliminado, a próxima começa em quem se senta ao lado dele, sem pular
 * ninguém.
 */
function avancar(ordem: readonly IdJogador[]): IdJogador[] {
	return [...ordem.slice(1), ...ordem.slice(0, 1)];
}

/** Os ids da primeira lista que não estão na segunda. */
function idsMenos(
	todos: readonly { id: IdJogador }[],
	menos: readonly { id: IdJogador }[],
): IdJogador[] {
	const fora = new Set(menos.map(({ id }) => id));
	return todos.map(({ id }) => id).filter((id) => !fora.has(id));
}

/**
 * Fecha a rodada no estado. A liquidação começa e termina no mesmo comando:
 * ou a próxima rodada já começa, com o ante cobrado, ou a partida acaba.
 */
export function liquidar(
	estado: EstadoEmRodada,
	tipo: ResultadoRodada["tipo"],
	recebidos: Valor[],
	agora: number,
	vencedorDaPartida?: IdJogador,
): Estado {
	const { configuracao } = estado;
	// INA-02: a rodada acaba com o turno do alvo, e a votação contra ele também.
	const mesa = comVotacaoEncerrada(estado.mesa, "CANCELADA");
	const { numero, participantes } = mesa.rodada;
	const { saldos, eliminados, vencedores, proximaOrdem } = fecharRodada(
		{
			lugares: mesa.lugares,
			ordem: participantes.map(({ id }) => id),
			valorMinimo: configuracao.valorMinimo,
		},
		recebidos,
		vencedorDaPartida,
	);
	const lugares = mesa.lugares.map((lugar) => ({
		...lugar,
		saldo: saldos.find(({ id }) => id === lugar.id)?.saldo ?? lugar.saldo,
		eliminado: lugar.eliminado || eliminados.includes(lugar.id),
	}));
	const ultimaRodada = {
		numero,
		tipo,
		recebidos,
		eliminados,
		compras: comprasNoResultado(estado),
	};
	if (vencedores.length > 0) {
		return {
			...estado,
			fase: "FIM",
			mesa: { ...mesa, lugares, rodada: null, ultimaRodada, vencedores },
		};
	}
	const { fase, ...comeco } = comecarRodada(
		estado,
		lugares,
		proximaOrdem,
		numero + 1,
		agora,
	);
	return {
		...estado,
		fase,
		mesa: {
			...mesa,
			...comeco,
			ultimaRodada,
			vencedores,
		},
	};
}

/** Paga o pote aos vencedores da rodada e a fecha (VEN-02, VEN-04). */
export function pagarPote(
	estado: EstadoEmRodada,
	tipo: "VITORIA" | "EMPATE" | "VITORIA_AUTOMATICA",
	vencedores: readonly IdJogador[],
	agora: number,
): Estado {
	const { rodada } = estado.mesa;
	const ordem = rodada.participantes.map(({ id }) => id);
	return liquidar(
		estado,
		tipo,
		dividirPote(poteDa(rodada), vencedores, ordem),
		agora,
	);
}

/**
 * VEN-06: cada um recebe de volta o ante e as apostas que pôs no pote. O de
 * quem foi removido da sala não tem para quem voltar, e sai do jogo.
 */
export function devolucoesDa({ mesa }: EstadoEmRodada): Valor[] {
	return mesa.rodada.participantes
		.filter(({ id }) => mesa.lugares.some((lugar) => lugar.id === id))
		.map(({ id, ante, aposta }) => ({ id, valor: ante + aposta }));
}
