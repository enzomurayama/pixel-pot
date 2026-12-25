import { z } from "zod";
import { aprimoramentosValidos } from "./aprimoramentos.ts";

/** As faixas da configuração (SALA-15). */
export const FAIXAS_CONFIGURACAO = {
	valorMinimo: { minimo: 1, maximo: 1_000 },
	/** O mínimo do saldo inicial é o valor mínimo mais 1 (SALA-05). */
	saldoInicial: { maximo: 1_000_000 },
	/** Em segundos. */
	tempoTurno: { minimo: 15, maximo: 180 },
	/** Em múltiplos do valor mínimo. */
	custoVotacao: { minimo: 1, maximo: 20 },
} as const;

const { valorMinimo, saldoInicial, tempoTurno, custoVotacao } =
	FAIXAS_CONFIGURACAO;

/**
 * A configuração da sala (SALA-04 a SALA-06 e SALA-10), com as faixas da
 * SALA-15 e os aprimoramentos que valem nela (PERS-01). É a mesma validação no
 * formulário do líder e no engine.
 */
export const esquemaConfiguracao = z
	.object({
		/** O ante de cada rodada (APO-11) e a base dos aumentos (APO-12). */
		valorMinimo: z
			.number()
			.int()
			.min(valorMinimo.minimo)
			.max(valorMinimo.maximo),
		saldoInicial: z.number().int().positive().max(saldoInicial.maximo),
		/** O tempo de turno, em segundos. */
		tempoTurno: z.number().int().min(tempoTurno.minimo).max(tempoTurno.maximo),
		/** O custo de abrir uma votação, em múltiplos do valor mínimo (SALA-10). */
		custoVotacao: z
			.number()
			.int()
			.min(custoVotacao.minimo)
			.max(custoVotacao.maximo),
		/**
		 * Os ids dos ligados. Só muda no lobby, como o resto: durante a partida, a
		 * lista está congelada (PERS-06).
		 */
		aprimoramentos: z.array(z.string()).refine(aprimoramentosValidos),
	})
	// SALA-05: quem começa precisa poder pagar o ante e continuar com saldo.
	.refine((dados) => dados.saldoInicial > dados.valorMinimo, {
		path: ["saldoInicial"],
		error: "SALDO_INICIAL_BAIXO",
	});

export type Configuracao = z.infer<typeof esquemaConfiguracao>;

/** SALA-15: o saldo inicial padrão é 50 vezes o valor mínimo. */
export function saldoInicialPadrao(valorMinimo: number): number {
	return valorMinimo * 50;
}

export const CONFIGURACAO_PADRAO: Configuracao = {
	valorMinimo: 10,
	saldoInicial: saldoInicialPadrao(10),
	tempoTurno: 60,
	custoVotacao: 5,
	// Tudo desligado até as telas do Marco 4 ficarem prontas; depois, o catálogo
	// inteiro (PERS-01, E-34 do roteiro).
	aprimoramentos: [],
};

/**
 * SALA-05: abaixo de 10 vezes o valor mínimo, a partida acaba rápido demais.
 * É só um aviso do formulário; a configuração vale.
 */
export function saldoInicialCurto(configuracao: Configuracao): boolean {
	return configuracao.saldoInicial < configuracao.valorMinimo * 10;
}
