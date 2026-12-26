import {
	type Aprimoramento,
	type IconeGenerico,
	precoDe,
} from "@pixel-pot/engine";
import type {
	NomeSprite,
	Recolorido,
	SpriteRecolorido,
} from "../arte/catalogo.ts";
import { dinheiro } from "../dinheiro.ts";

/*
 * O que a tela acrescenta aos registros do catálogo, que são do engine
 * (ARQ-05): o ícone de cada um e o preço por escrito.
 */

/** Um desenho de uma cor só: o ícone não muda com o jogador. */
type NomeIcone = Exclude<NomeSprite, SpriteRecolorido<Recolorido>>;

const ICONES: Record<string, NomeIcone> = {
	"pote-gordo": "pote-gordo",
	seguro: "seguro",
	cadeado: "cadeado",
	"cadeado-geral": "cadeado-geral",
	escudo: "escudo",
	sabotagem: "sabotagem",
	espelho: "espelho",
	"voz-dupla": "voz-dupla",
	"gira-a-mesa": "giro",
	"rodada-de-compra": "rodada-de-compra",
	"carta-aberta": "carta-aberta",
	"passa-uma": "passa-uma",
	"descarte-e-compra": "descarte-e-compra",
};

/** O ícone de um oficial; null se ele ainda não tem um. */
export function iconeDe({ id }: Pick<Aprimoramento, "id">): NomeIcone | null {
	return ICONES[id] ?? null;
}

/** O desenho de um ícone genérico, que se pinta de uma cor de ficha (PERS-11). */
export function spriteDoGenerico(icone: IconeGenerico) {
	return `generico-${icone}` as const satisfies SpriteRecolorido<"icone">;
}

/** O múltiplo do valor mínimo e o valor: "2,5x = 25" (PERS-12). */
export function precoPorExtenso(
	aprimoramento: Pick<Aprimoramento, "precoMultiplo">,
	valorMinimo: number,
): string {
	return `${dinheiro(aprimoramento.precoMultiplo)}x = ${dinheiro(precoDe(aprimoramento, valorMinimo))}`;
}
