import { arredondar } from "./arredondamento.ts";
import {
	type CompraRevelada,
	type Estado,
	type IdJogador,
	type ResultadoRodada,
	RODADAS_NO_HISTORICO,
	type Valor,
} from "./estado.ts";
import {
	ativosDa,
	comecarRodada,
	comVotacaoEncerrada,
	type EstadoEmRodada,
	poteDa,
} from "./mesa.ts";
import type { ListaDaSala } from "./personalizados.ts";
import {
	comprasDaRodada,
	comprasNoResultado,
	registroDe,
} from "./resolucao.ts";

/*
 * A liquidação (APR-13): (1) os seguros saem do pote, (2) o resto é dividido
 * entre os vencedores, (3) o banco paga os bônus, (4) quem ficou abaixo do
 * valor mínimo é eliminado e (5) a ordem avança. As contas são duas funções,
 * `pagamentosDaVitoria` e `fecharRodada`, que servem ao estado e à
 * pré-visualização do cliente (CONF-03).
 */

/** Quem recebe o quê na liquidação, separado pela origem. */
export type Pagamentos = Pick<
	ResultadoRodada,
	"recebidos" | "seguros" | "bonus"
>;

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

/** P% de um valor, para baixo (VEN-07), por efeito que paga alguma coisa. */
function percentuais(
	configuracao: ListaDaSala,
	compras: readonly CompraRevelada[],
	tipo: "SEGURO" | "BONUS_VITORIA",
	baseDe: (id: IdJogador) => number | undefined,
): Valor[] {
	return compras.flatMap((compra) => {
		const { efeito } = registroDe(configuracao, compra);
		return efeito.tipo === tipo
			? compra.atingidos
					.map((id) => ({
						id,
						valor: arredondar(
							(baseDe(id) ?? 0) * efeito.percentual,
							100,
							"PARA_BAIXO",
						),
					}))
					.filter(({ valor }) => valor > 0)
			: [];
	});
}

/**
 * Os passos 1 a 3 da liquidação: os seguros dos perdedores saem do pote, o
 * resto é dividido entre os vencedores, e o banco paga os bônus sobre o que
 * cada um levou (EFE-01, EFE-02, EFE-10).
 */
export function pagamentosDaVitoria(
	configuracao: ListaDaSala,
	{
		pote,
		ordem,
		perdedores,
	}: {
		pote: number;
		ordem: readonly IdJogador[];
		/** Quem chegou ao fim da rodada sem vencer, com o que pôs no pote. */
		perdedores: readonly Valor[];
	},
	vencedores: readonly IdJogador[],
	compras: readonly CompraRevelada[],
): Pagamentos {
	const em = (lista: readonly Valor[]) => (id: IdJogador) =>
		lista.find((outro) => outro.id === id)?.valor;
	const seguros = percentuais(configuracao, compras, "SEGURO", em(perdedores));
	const resto = seguros.reduce((soma, { valor }) => soma - valor, pote);
	const recebidos = dividirPote(resto, vencedores, ordem);
	return {
		recebidos,
		seguros,
		bonus: percentuais(configuracao, compras, "BONUS_VITORIA", em(recebidos)),
	};
}

/**
 * Paga cada um, elimina e avança a ordem (APR-13, passos 4 e 5). Com um
 * vencedor da partida declarado pelo líder (ELI-07), ela acaba aqui.
 */
export function fecharRodada(
	{ lugares, ordem, valorMinimo }: ContasDaRodada,
	pagamentos: Pagamentos,
	vencedorDaPartida?: IdJogador,
): Fechamento {
	const pagos = lugares.map((lugar) => ({
		...lugar,
		saldo: lugar.saldo + totalDe(pagamentos, lugar.id),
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

/** Tudo o que um jogador recebe na liquidação. */
export function totalDe(
	{ recebidos, seguros, bonus }: Pagamentos,
	jogador: IdJogador,
): number {
	return [...recebidos, ...seguros, ...bonus]
		.filter(({ id }) => id === jogador)
		.reduce((soma, { valor }) => soma + valor, 0);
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
	pagamentos: Pagamentos,
	agora: number,
	vencedorDaPartida?: IdJogador,
): Estado {
	const { configuracao } = estado;
	// INA-02: a rodada acaba com o turno do alvo, e a votação contra ele também.
	const mesa = comVotacaoEncerrada(estado.mesa, "CANCELADA");
	const { numero, participantes } = mesa.rodada;
	const lugarDe = (id: IdJogador) =>
		mesa.lugares.find((lugar) => lugar.id === id);
	const { saldos, eliminados, vencedores, proximaOrdem } = fecharRodada(
		{
			lugares: mesa.lugares,
			ordem: participantes.map(({ id }) => id),
			valorMinimo: configuracao.valorMinimo,
		},
		pagamentos,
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
		...pagamentos,
		eliminados,
		compras: comprasNoResultado(estado, tipo === "ANULADA"),
	};
	// Quem começou a rodada na partida, e já não está nela.
	const historico = [
		...mesa.historico,
		{
			...ultimaRodada,
			apostas: participantes.map(({ agiu: _, ...resto }) => resto),
			eliminadosPeloLider: participantes
				.map(({ id }) => id)
				.filter((id) => lugarDe(id)?.eliminado),
			removidos: participantes
				.map(({ id }) => id)
				.filter((id) => lugarDe(id) === undefined),
		},
	].slice(-RODADAS_NO_HISTORICO);
	const acabada = { ...mesa, ultimaRodada, historico, vencedores };
	if (vencedores.length > 0) {
		return {
			...estado,
			fase: "FIM",
			mesa: { ...acabada, lugares, rodada: null },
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
		mesa: { ...acabada, ...comeco },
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
	const pagamentos = pagamentosDaVitoria(
		estado.configuracao,
		{
			pote: poteDa(rodada),
			ordem: rodada.participantes.map(({ id }) => id),
			perdedores: ativosDa(rodada)
				.filter(({ id }) => !vencedores.includes(id))
				.map(({ id, ante, aposta }) => ({ id, valor: ante + aposta })),
		},
		vencedores,
		comprasDaRodada(estado),
	);
	return liquidar(estado, tipo, pagamentos, agora);
}

/**
 * VEN-06: cada um recebe de volta o ante e as apostas que pôs no pote. O de
 * quem foi removido da sala não tem para quem voltar, e sai do jogo.
 */
export function devolucoesDa({ mesa }: EstadoEmRodada): Pagamentos {
	return soDevolucoes(
		mesa.rodada.participantes
			.filter(({ id }) => mesa.lugares.some((lugar) => lugar.id === id))
			.map(({ id, ante, aposta }) => ({ id, valor: ante + aposta })),
	);
}

/** VEN-06: numa rodada anulada, não há seguro nem bônus. */
export function soDevolucoes(recebidos: Valor[]): Pagamentos {
	return { recebidos, seguros: [], bonus: [] };
}
