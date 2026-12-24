import { ladrilhos, molduras } from "virtual:sprites";
import { type ReactNode, useRef } from "react";
import type { NomeLadrilho, NomeMoldura } from "../arte/catalogo.ts";
import { useEncaixe } from "./encaixe.ts";
import { fundoDeLadrilho, u } from "./Sprite.tsx";

/**
 * Uma caixa com uma moldura de 9 fatias em volta. O miolo é o do próprio
 * desenho, ou um ladrilho com `textura`. O conteúdo fica afastado da borda
 * por `espaco` pixels da arte, ou pelo que a className disser.
 */
export function Moldura({
	nome,
	textura,
	espaco = 2,
	className = "",
	children,
}: {
	nome: NomeMoldura;
	textura?: NomeLadrilho;
	espaco?: number | null;
	className?: string;
	children?: ReactNode;
}) {
	const caixa = useRef<HTMLDivElement>(null);
	const peca = useRef<HTMLSpanElement>(null);
	useEncaixe(caixa, peca, true);
	const { url, corte, fatia, aneis } = molduras[nome];
	return (
		<div
			ref={caixa}
			className={`relative isolate ${className}`}
			style={espaco === null ? undefined : { padding: u(aneis + espaco) }}
		>
			{/*
			 * Uma caixa só para a peça, com o tamanho que o encaixe escreveu nela:
			 * com o `contain`, a sobra não conta como conteúdo que transborda.
			 */}
			<span
				aria-hidden
				className="-z-10 pointer-events-none absolute inset-0 block contain-layout"
			>
				<span
					ref={peca}
					className="arte absolute top-0 left-0 box-border block size-full bg-clip-padding"
					style={{
						...(textura === undefined ? {} : fundoDeLadrilho(textura)),
						borderStyle: "solid",
						borderColor: "transparent",
						borderWidth: u(fatia),
						borderImage: `url("${url}") ${corte}${textura === undefined ? " fill" : ""} stretch`,
					}}
				>
					{nome === "couro" && <Costura recuo={aneis + 2 - fatia} />}
				</span>
			</span>
			{children}
		</div>
	);
}

/**
 * A costura tracejada do couro, logo dentro da borda: uma linha de 1 pixel em
 * cada lado, feita de um ladrilho de 2 pontos e 2 vãos, a partir do canto.
 */
function Costura({ recuo }: { recuo: number }) {
	const deitada = `url("${ladrilhos["costura-deitada"].url}")`;
	const emPe = `url("${ladrilhos["costura-em-pe"].url}")`;
	return (
		<span
			className="arte absolute block"
			style={{
				inset: u(recuo),
				backgroundImage: `${deitada}, ${deitada}, ${emPe}, ${emPe}`,
				backgroundSize: `${u(4)} ${u(1)}, ${u(4)} ${u(1)}, ${u(1)} ${u(4)}, ${u(1)} ${u(4)}`,
				backgroundRepeat: "repeat-x, repeat-x, repeat-y, repeat-y",
				backgroundPosition: "left top, left bottom, left top, right top",
			}}
		/>
	);
}
