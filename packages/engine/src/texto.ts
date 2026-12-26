/*
 * O texto que alguém digita e a mesa inteira lê: o apelido (SALA-02) e o nome e
 * a descrição de um personalizado (PERS-09).
 */

/**
 * O texto é guardado e comparado na forma NFC do Unicode, para que o mesmo
 * texto digitado em teclados diferentes conte como o mesmo.
 */
export function normalizar(texto: string): string {
	return texto.normalize("NFC");
}

/**
 * O que ocupa um caractere e não aparece na tela: controles, quebras de linha,
 * marcas de direção, espaços sem largura e os dois sinais vazios, do coreano
 * e do braille.
 */
const INVISIVEL =
	/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800]/u;
const INVISIVEIS = new RegExp(INVISIVEL, "gu");

/**
 * Um emoji com o que o completa: o tom de pele, a variação e a junção. As
 * teclas (1️⃣) e as bandeiras da Inglaterra, da Escócia e do País de Gales, que
 * têm letras escondidas, são casos à parte.
 */
const EMOJI =
	/[0-9#*]\ufe0f?\u20e3|\u{1f3f4}\u{e0067}\u{e0062}(?:\u{e0065}\u{e006e}\u{e0067}|\u{e0073}\u{e0063}\u{e0074}|\u{e0077}\u{e006c}\u{e0073})\u{e007f}|\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|\ufe0e|\ufe0f|\u200d)*/gu;

/**
 * De 1 a `maximo` caracteres, sem espaços no começo nem no fim, e sem
 * caracteres invisíveis, a não ser os que fazem parte de um emoji.
 */
export function textoValido(texto: string, maximo: number): boolean {
	const tamanho = Array.from(texto).length;
	return (
		tamanho >= 1 &&
		tamanho <= maximo &&
		texto.trim() === texto &&
		!INVISIVEL.test(texto.replace(EMOJI, ""))
	);
}

/**
 * O que se vê de um texto, para comparar dois: sem os invisíveis, sem
 * diferenciar maiúsculas de minúsculas e com os espaços seguidos como um só,
 * que é como a tela os mostra.
 */
export function naTela(texto: string): string {
	return normalizar(texto)
		.replace(INVISIVEIS, "")
		.replace(/\s+/gu, " ")
		.toLowerCase();
}
