/*
 * O manifesto da arte (E-47 do roteiro, ADR-0001): cada PNG desta pasta tem
 * uma entrada aqui, com o que o gerador não consegue ler do desenho. Um
 * arquivo sem entrada, ou uma entrada sem arquivo, quebra o build. As regras
 * do desenho estão no LEIA-ME.md.
 */

/**
 * O que muda de cor: com o jogador, ou com a situação dele, e o ícone de um
 * personalizado, com a cor que o líder escolheu (PERS-11).
 */
export type Recolorido = "jogador" | "letra" | "icone";

export type EntradaSprite = {
	/** Os quadros da tira horizontal; sem isto, o PNG é um quadro só. */
	quadros?: number;
	/** Desenhado com as cores-chave, trocadas no build. */
	recolorido?: Recolorido;
	/** Só para a arte que o dono já aprovou com mais que as 8 do guia visual. */
	maximoDeCores?: number;
};

export type EntradaMoldura = {
	/** O lado do canto, em pixels da arte: o corte das 9 fatias. */
	fatia: number;
	/** A espessura da borda, em pixels da arte: o conteúdo começa depois. */
	aneis: number;
};

export type Catalogo = {
	/** `<nome>.png`, num bloco de 16×16 ou de 32×32. */
	sprites: Record<string, EntradaSprite>;
	/** `moldura-<nome>.png`, em 9 fatias. */
	molduras: Record<string, EntradaMoldura>;
	/** `ladrilho-<nome>.png`, que se repete; de qualquer tamanho. */
	ladrilhos: Record<string, object>;
};

export const catalogo = {
	sprites: {
		// Aprovada na E-06 com 10 cores, e a pequena com 9.
		"bolsa-saldo": { maximoDeCores: 10 },
		"bolsa-saldo-pequena": { maximoDeCores: 9 },
		moeda: {},
		"chave-lider": {},
		porta: {},
		recibo: {},
		"sem-sinal": {},
		ampulheta: {},
		// Um por aprimoramento do catálogo (pecas/aprimoramentos.ts), provisórios
		// até a E-41; o espelho e o giro vêm do protótipo visual.
		"pote-gordo": {},
		seguro: {},
		cadeado: {},
		"cadeado-geral": {},
		escudo: {},
		sabotagem: {},
		espelho: {},
		"voz-dupla": {},
		giro: {},
		"rodada-de-compra": {},
		"carta-aberta": {},
		"passa-uma": {},
		"descarte-e-compra": {},
		// Os genéricos dos personalizados (PERS-11), também provisórios.
		"generico-raio": { recolorido: "icone" },
		"generico-escudo": { recolorido: "icone" },
		"generico-caveira": { recolorido: "icone" },
		"generico-trevo": { recolorido: "icone" },
		"generico-olho": { recolorido: "icone" },
		"generico-coracao": { recolorido: "icone" },
		"generico-estrela": { recolorido: "icone" },
		"generico-bomba": { recolorido: "icone" },
		"generico-dado": { recolorido: "icone" },
		"generico-fogo": { recolorido: "icone" },
		"seta-vez": {},
		"seta-vez-pequena": {},
		aposta: { recolorido: "jogador" },
		"aposta-pequena": { recolorido: "jogador" },
		medalhao: { recolorido: "jogador" },
		"medalhao-pequeno": { recolorido: "jogador" },
		"medalhao-aro": {},
		"medalhao-pequeno-aro": {},
		"ficha-cima": { recolorido: "jogador" },
		"ficha-cima-pequena": { recolorido: "jogador" },
		// As listras alternam de uma ficha para a outra na pilha.
		"ficha-lado": { recolorido: "jogador", quadros: 2 },
		"ficha-lado-pequena": { recolorido: "jogador", quadros: 2 },
		// Na ordem de LETRAS, em pecas/letras.ts.
		letras: { recolorido: "letra", quadros: 49 },
	},
	molduras: {
		mesa: { fatia: 12, aneis: 8 },
		painel: { fatia: 6, aneis: 6 },
		bandeja: { fatia: 3, aneis: 3 },
		couro: { fatia: 4, aneis: 3 },
		"placa-ouro": { fatia: 2, aneis: 2 },
		"placa-vermelha": { fatia: 2, aneis: 2 },
		"placa-cinza": { fatia: 2, aneis: 2 },
		carta: { fatia: 2, aneis: 2 },
		// A dos personalizados (PERS-10), provisória até a E-41.
		"carta-personalizada": { fatia: 3, aneis: 2 },
	},
	ladrilhos: {
		tapete: {},
		"costura-deitada": {},
		"costura-em-pe": {},
	},
} as const satisfies Catalogo;

type Sprites = typeof catalogo.sprites;

export type NomeSprite = keyof Sprites;
export type NomeMoldura = keyof typeof catalogo.molduras;
export type NomeLadrilho = keyof typeof catalogo.ladrilhos;

/** Os sprites recoloridos de um jeito: `SpriteRecolorido<"jogador">`. */
export type SpriteRecolorido<R extends Recolorido> = {
	[N in NomeSprite]: Sprites[N] extends { recolorido: R } ? N : never;
}[NomeSprite];
