import { sprites } from "virtual:sprites";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { SpriteRecolorido } from "../arte/catalogo.ts";
import { useEncaixe } from "./encaixe.ts";
import { type CorDeJogador, fundoDoQuadro, SOBRA, u } from "./Sprite.tsx";

type Animacao =
	| { nome: "moeda-girando" | "explosao" | "faisca"; cor?: never }
	| {
			nome: Extract<SpriteRecolorido<"jogador">, "ficha-girando">;
			cor: CorDeJogador;
	  };

/**
 * Uma animação quadro a quadro (VIS-03): os quadros da tira ficam um em cima
 * do outro, e só um aparece de cada vez, pela `opacity`. Sem `repetir`, passa
 * uma vez e some. É sempre enfeite para o leitor de tela.
 */
export function SpriteAnimado({
	nome,
	cor,
	porQuadro,
	atraso = 0,
	repetir = false,
	caixa: ladoDaCaixa,
	aoAcabar,
	className = "",
}: Animacao & {
	/** Quanto cada quadro fica na tela, em ms. */
	porQuadro: number;
	/** Em ms. */
	atraso?: number;
	repetir?: boolean;
	/** Como no Sprite. */
	caixa?: number;
	aoAcabar?: () => void;
	className?: string;
}) {
	const caixa = useRef<HTMLSpanElement>(null);
	const peca = useRef<HTMLSpanElement>(null);
	useEncaixe(caixa, peca);
	const { lado, lugares } = sprites[nome];
	const quadros = lugares[cor ?? "unica"] ?? [];

	const acabar = useRef(aoAcabar);
	useEffect(() => {
		acabar.current = aoAcabar;
	});
	useLayoutEffect(() => {
		const camadas = Array.from(peca.current?.children ?? []);
		const vez = 1 / camadas.length;
		const animacoes = camadas.map((camada, i) =>
			camada.animate(
				[
					{ opacity: 1, offset: 0, easing: "steps(1, end)" },
					{ opacity: 0, offset: vez },
					{ opacity: 0, offset: 1 },
				],
				{
					duration: porQuadro * camadas.length,
					delay: atraso + porQuadro * i,
					iterations: repetir ? Number.POSITIVE_INFINITY : 1,
				},
			),
		);
		const fim = setTimeout(
			() => !repetir && acabar.current?.(),
			atraso + porQuadro * camadas.length,
		);
		return () => {
			clearTimeout(fim);
			for (const animacao of animacoes) {
				animacao.cancel();
			}
		};
	}, [porQuadro, atraso, repetir]);

	const naTela = ladoDaCaixa ?? lado;
	const canto = u((naTela - lado) / 2 - SOBRA);
	return (
		<span
			ref={caixa}
			aria-hidden
			data-animado
			className={`pointer-events-none relative block shrink-0 contain-layout ${className}`}
			style={{ width: u(naTela), height: u(naTela) }}
		>
			<span
				ref={peca}
				className="absolute block"
				style={{
					top: canto,
					left: canto,
					width: u(lado + SOBRA * 2),
					height: u(lado + SOBRA * 2),
				}}
			>
				{quadros.map((lugar) => (
					<span
						key={lugar.join()}
						className="arte absolute inset-0 block opacity-0"
						style={fundoDoQuadro(lugar)}
					/>
				))}
			</span>
		</span>
	);
}
