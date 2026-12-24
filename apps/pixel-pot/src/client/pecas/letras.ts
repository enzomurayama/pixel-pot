/** A ordem dos quadros da tira `letras.png`; a estrela serve para o resto. */
const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÁÂÃÀÉÊÍÓÔÕÚÇ★";

const ESTRELA = LETRAS.length - 1;

const grafemas = new Intl.Segmenter("pt-BR", { granularity: "grapheme" });

/**
 * O quadro da inicial de um apelido: o primeiro grafema, em maiúscula. Sem
 * desenho para ele, vale a letra sem o acento; um emoji, um símbolo ou outro
 * alfabeto vira a estrela.
 */
export function quadroDaInicial(apelido: string): number {
	const [primeiro] = grafemas.segment(apelido);
	const inicial = (primeiro?.segment ?? "")
		.toLocaleUpperCase("pt-BR")
		.normalize("NFC");
	const semAcento = inicial.normalize("NFD").replace(/\p{M}/gu, "");
	const quadro = [inicial, semAcento]
		.map((letra) => (letra.length === 1 ? LETRAS.indexOf(letra) : -1))
		.find((indice) => indice >= 0);
	return quadro ?? ESTRELA;
}
