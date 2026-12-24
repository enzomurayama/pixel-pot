/*
 * O que o gerador publica em `virtual:sprites` (a pasta sprites/, no build).
 */

/** O canto de cima, à esquerda, de um quadro no atlas, em pixels da arte. */
export type LugarNoAtlas = [x: number, y: number];

/** Onde está cada sprite: por variação de cor (ou "unica"), cada quadro. */
export type Sprites = Record<
	string,
	{ lado: number; lugares: Record<string, LugarNoAtlas[]> }
>;

/** Uma imagem inteira, com o tamanho dela em pixels da arte. */
export type Folha = { url: string; largura: number; altura: number };

/** Uma moldura de 9 fatias: a `fatia` e os `aneis` em pixels da arte. */
export type FolhaMoldura = {
	url: string;
	/** A fatia em pixels da imagem, que sai ampliada do gerador. */
	corte: number;
	fatia: number;
	aneis: number;
};
