import type { Estado } from "./estado.ts";

/**
 * O prazo mais próximo guardado no estado, para o alarme único do servidor
 * (ARQ-08). O lobby não tem prazos; os do turno entram na E-18.
 */
export function proximoPrazo(_estado: Estado): number | null {
	return null;
}
