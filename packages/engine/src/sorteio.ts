/**
 * Os sorteios do engine saem todos da semente do contexto (ARQ-02): a mesma
 * semente dá sempre a mesma sequência. O gerador é o mulberry32.
 */
export type Sorteio = {
	/** Um inteiro de 0 a limite - 1. */
	inteiro(limite: number): number;
};

export function novoSorteio(semente: number): Sorteio {
	let estado = semente >>> 0;
	return {
		inteiro(limite) {
			estado = (estado + 0x6d2b79f5) >>> 0;
			let t = estado;
			t = Math.imul(t ^ (t >>> 15), t | 1);
			t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
			const fracao = ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
			return Math.floor(fracao * limite);
		},
	};
}
