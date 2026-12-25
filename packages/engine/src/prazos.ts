import type { Configuracao } from "./configuracao.ts";
import type { Estado } from "./estado.ts";

/** O horário em que acaba um turno que começa agora (INA-01, SALA-06). */
export function prazoDoTurno(
	{ tempoTurno }: Configuracao,
	agora: number,
): number {
	return agora + tempoTurno * 1_000;
}

/**
 * O prazo mais próximo guardado no estado, para o alarme único do servidor
 * (ARQ-08); null se nada está para acabar.
 */
export function proximoPrazo({ mesa }: Estado): number | null {
	// Com uma votação aberta, o turno está pausado, e o prazo é o dela (INA-02).
	return mesa?.rodada?.votacao?.prazo ?? mesa?.rodada?.prazo ?? null;
}
