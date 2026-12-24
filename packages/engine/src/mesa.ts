import type { Configuracao } from "./configuracao.ts";
import type { IdJogador, Lugar, Mesa, Participante, Rodada } from "./estado.ts";

/** O pote: a soma dos antes e das apostas da rodada. */
export function poteDa(rodada: Rodada): number {
	return rodada.participantes.reduce(
		(soma, { ante, aposta }) => soma + ante + aposta,
		0,
	);
}

/**
 * O começo de toda rodada: cobra o ante de cada um da ordem (APO-11) e zera
 * as apostas. Quem está na ordem sempre consegue pagar: o saldo inicial é
 * maior que o valor mínimo (SALA-05). Sem aprimoramentos ativos, a rodada
 * começa direto nas apostas (PERS-08).
 */
export function comecarRodada(
	lugares: readonly Lugar[],
	ordem: readonly IdJogador[],
	numero: number,
	{ valorMinimo }: Configuracao,
): Mesa {
	const participantes = ordem.map(
		(id): Participante => ({ id, ante: valorMinimo, aposta: 0 }),
	);
	return {
		lugares: lugares.map((lugar) =>
			ordem.includes(lugar.id)
				? { ...lugar, saldo: lugar.saldo - valorMinimo }
				: lugar,
		),
		rodada: { numero, participantes },
	};
}
