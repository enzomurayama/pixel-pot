import type { Estado, Rodada } from "./estado.ts";
import type { Prazo } from "./prazos.ts";
import { prazosDaPresenca } from "./presenca.ts";

/**
 * O prazo do jogo que está correndo: o das compras, o do turno ou, com ele
 * pausado, o da votação (INA-01, INA-02).
 */
export function prazoDoJogo(rodada: Rodada | null | undefined): number | null {
	return (
		rodada?.votacao?.prazo ?? rodada?.prazo ?? rodada?.compras?.prazo ?? null
	);
}

/**
 * O prazo mais próximo guardado no estado, para o alarme único do servidor
 * (ARQ-08); null se nada está para acabar. No empate, o do jogo vem antes dos
 * da presença.
 */
export function proximoPrazo(estado: Estado): Prazo | null {
	const doJogo = prazoDoJogo(estado.mesa?.rodada);
	const prazos: Prazo[] = [
		...(doJogo === null
			? []
			: [{ horario: doJogo, tipo: "TEMPO_ESGOTADO" as const }]),
		...prazosDaPresenca(estado),
	];
	return prazos.reduce<Prazo | null>(
		(proximo, prazo) =>
			proximo === null || prazo.horario < proximo.horario ? prazo : proximo,
		null,
	);
}
