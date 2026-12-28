import { atlas, ladrilhos, sprites } from "virtual:sprites";
import type { CorFicha } from "@pixel-pot/engine";
import { type CSSProperties, useRef } from "react";
import type {
	NomeLadrilho,
	NomeSprite,
	SpriteRecolorido,
} from "../arte/catalogo.ts";
import type { LugarNoAtlas } from "../arte/sprites.ts";
import { useEncaixe } from "./encaixe.ts";

/** Tantos pixels da arte, em CSS. */
export const u = (pixels: number) => `calc(var(--u) * ${pixels})`;

/**
 * Quanto a peça passa do bloco, em pixels da arte, sobre o espaço transparente
 * que o atlas tem em volta de cada quadro. Numa densidade quebrada, o
 * navegador pode suavizar a beira da caixa: aqui ela não tem desenho.
 */
export const SOBRA = 1;

/** A cor de um sprite do jogador: a ficha dele, ou o cinza do eliminado. */
export type CorDeJogador = CorFicha | "eliminado";

type Cor<N extends NomeSprite> =
	N extends SpriteRecolorido<"jogador">
		? { cor: CorDeJogador }
		: N extends SpriteRecolorido<"letra">
			? { cor: "normal" | "eliminado" }
			: N extends SpriteRecolorido<"icone">
				? { cor: CorFicha }
				: { cor?: never };

type Props<N extends NomeSprite> = {
	nome: N;
	quadro?: number;
	/**
	 * O lado da caixa, em pixels da arte, com o bloco centrado nela: tira a
	 * margem transparente do desenho da conta do layout. Sem isto, o bloco.
	 */
	caixa?: number;
	/** O que o leitor de tela diz; sem isto, o sprite é só enfeite. */
	rotulo?: string;
	className?: string;
} & Cor<N>;

/**
 * Um sprite do atlas, com o pixel da arte do tamanho --u e encaixado na grade
 * do aparelho. O tamanho é fixo, sem salto enquanto o atlas carrega, e a sobra
 * da peça, com o `contain`, não conta como conteúdo que transborda.
 */
export function Sprite<N extends NomeSprite>({
	nome,
	cor,
	quadro = 0,
	caixa: ladoDaCaixa,
	rotulo,
	className = "",
}: Props<N>) {
	const caixa = useRef<HTMLSpanElement>(null);
	const peca = useRef<HTMLSpanElement>(null);
	useEncaixe(caixa, peca);
	const { lado, lugares } = sprites[nome];
	const lugar = lugares[cor ?? "unica"]?.[quadro] ?? [0, 0];
	const naTela = ladoDaCaixa ?? lado;
	const canto = u((naTela - lado) / 2 - SOBRA);
	return (
		<span
			ref={caixa}
			{...(rotulo === undefined
				? { "aria-hidden": true }
				: { role: "img", "aria-label": rotulo })}
			className={`relative block shrink-0 contain-layout ${className}`}
			style={{ width: u(naTela), height: u(naTela) }}
		>
			<span
				ref={peca}
				className="arte absolute block"
				style={{
					top: canto,
					left: canto,
					width: u(lado + SOBRA * 2),
					height: u(lado + SOBRA * 2),
					...fundoDoQuadro(lugar),
				}}
			/>
		</span>
	);
}

/** O pedaço do atlas com um quadro, numa peça com a sobra em volta. */
export function fundoDoQuadro([x, y]: LugarNoAtlas): CSSProperties {
	return {
		backgroundImage: `url("${atlas.url}")`,
		backgroundSize: `${u(atlas.largura)} ${u(atlas.altura)}`,
		backgroundPosition: `${u(SOBRA - x)} ${u(SOBRA - y)}`,
	};
}

/** O estilo de um fundo que repete um ladrilho; usar com a classe `arte`. */
export function fundoDeLadrilho(nome: NomeLadrilho): CSSProperties {
	const { url, largura, altura } = ladrilhos[nome];
	return {
		backgroundImage: `url("${url}")`,
		backgroundSize: `${u(largura)} ${u(altura)}`,
	};
}
