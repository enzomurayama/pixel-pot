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
		"bolsa-saldo": {},
		"bolsa-saldo-pequena": {},
		moeda: {},
		"chave-lider": {},
		"chave-lider-grande": {},
		porta: {},
		"som-ligado": {},
		"som-desligado": {},
		recibo: {},
		"sem-sinal": {},
		ampulheta: {},
		// Um por aprimoramento do catálogo (pecas/aprimoramentos.ts).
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
		// O aumento bloqueado, no peso dos ícones da mesa.
		"cadeado-pequeno": {},
		// Os genéricos dos personalizados (PERS-11).
		"generico-pocao": { recolorido: "icone" },
		"generico-bola-de-cristal": { recolorido: "icone" },
		"generico-caveira": { recolorido: "icone" },
		"generico-aviao-de-papel": { recolorido: "icone" },
		"generico-relogio": { recolorido: "icone" },
		"generico-coracao": { recolorido: "icone" },
		"generico-trofeu": { recolorido: "icone" },
		"generico-lixeira": { recolorido: "icone" },
		"generico-estrela": { recolorido: "icone" },
		"generico-pato": { recolorido: "icone" },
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
		// As animações (VIS-03), que passam no pecas/SpriteAnimado.tsx.
		"ficha-girando": { recolorido: "jogador", quadros: 8 },
		"moeda-girando": { quadros: 8 },
		explosao: { quadros: 8 },
		faisca: { quadros: 6 },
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
		// As dos aprimoramentos: oficiais e personalizados (PERS-10).
		"carta-oficial": { fatia: 6, aneis: 2 },
		"carta-personalizada": { fatia: 6, aneis: 2 },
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
