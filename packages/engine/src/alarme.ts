import type { Estado } from "./estado.ts";
import type { Prazo } from "./prazos.ts";
import { prazosDaPresenca } from "./presenca.ts";

/**
 * O prazo mais próximo guardado no estado, para o alarme único do servidor
 * (ARQ-08); null se nada está para acabar. No empate, o do jogo vem antes dos
 * da presença.
 */
export function proximoPrazo(estado: Estado): Prazo | null {
	const { rodada } = estado.mesa ?? {};
	// Com uma votação aberta, o turno está pausado, e o prazo é o dela (INA-02).
	const doJogo = rodada?.votacao?.prazo ?? rodada?.prazo ?? null;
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
