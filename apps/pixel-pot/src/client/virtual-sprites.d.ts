declare module "virtual:sprites" {
	import type { NomeLadrilho, NomeMoldura, NomeSprite } from "@/arte/catalogo";
	import type { Folha, FolhaMoldura, Sprites } from "@/arte/sprites";

	export const atlas: Folha;
	export const sprites: Record<NomeSprite, Sprites[string]>;
	export const molduras: Record<NomeMoldura, FolhaMoldura>;
	export const ladrilhos: Record<NomeLadrilho, Folha>;
}
