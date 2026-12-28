import type { CorFicha, IdJogador } from "@pixel-pot/engine";
import { create } from "zustand";
import type { Assento } from "./assentos.ts";

/** O que já estava no pote na última vez em que a mesa foi vista. */
export type PoteVisto = {
	/** A partida e a rodada. */
	rodada: string;
	apostas: ReadonlyMap<IdJogador, number>;
};

export function verPote(
	rodada: string,
	assentos: readonly Assento[],
): PoteVisto {
	return {
		rodada,
		apostas: new Map(assentos.map(({ id, aposta }) => [id, aposta])),
	};
}

/**
 * De quem são as fichas que entraram no pote entre uma vista e a seguinte: uma
 * por jogador. Numa rodada nova, todos puseram o ante (APO-11). Quem recebeu as
 * apostas de volta (INA-02) não põe nada.
 */
export function quemPos(
	antes: PoteVisto,
	{ rodada, apostas }: PoteVisto,
): IdJogador[] {
	const vista = (id: IdJogador) =>
		antes.rodada === rodada ? (antes.apostas.get(id) ?? 0) : 0;
	return [...apostas].flatMap(([id, valor]) => (valor > vista(id) ? [id] : []));
}

/** Uma ficha a caminho do pote. */
export type FichaNoAr = {
	chave: string;
	id: IdJogador;
	cor: CorFicha;
	/** O lugar dela no grupo que saiu junto. */
	i: number;
};

/**
 * Quantos grupos de fichas já chegaram ao pote, para a moeda dele girar. Fica
 * fora da Mesa: um render dela mediria a mesa inteira de novo.
 */
export const useChegadas = create<{ vezes: number }>()(() => ({ vezes: 0 }));
