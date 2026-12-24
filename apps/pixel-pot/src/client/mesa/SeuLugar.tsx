import type { ReactNode } from "react";
import { dinheiro } from "../dinheiro.ts";
import { Medalhao } from "../pecas/Medalhao.tsx";
import { Moldura } from "../pecas/Moldura.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import type { Assento } from "./assentos.ts";

/**
 * O seu lugar: um cartão de couro que salta do feltro, com o seu nome numa
 * placa de ouro na borda de cima (guia visual, seção 8).
 */
export function SeuLugar({ eu }: { eu: Assento }) {
	const { apelido, cor, lider, saldo, aposta } = eu;
	return (
		<section
			aria-label="Seu lugar"
			className="cartao relative mx-auto mt-auto w-full max-w-xl leading-none"
		>
			<Moldura
				nome="couro"
				espaco={null}
				className="cartao-couro sombra-grande @container"
			>
				<div className="flex items-center gap-3 [--sombra:var(--color-madeira-sombra)]">
					<Medalhao apelido={apelido} cor={cor} className="sombra" />
					<div
						data-valores
						className="cartao-valores flex min-w-0 flex-1 items-end tabular-nums"
					>
						<Valor
							icone={
								<Sprite nome="bolsa-saldo" caixa={10} className="sombra" />
							}
							rotulo="saldo"
							className="text-ouro-claro"
						>
							{dinheiro(saldo)}
						</Valor>
						<Valor
							icone={
								<Sprite nome="aposta" cor={cor} caixa={10} className="sombra" />
							}
							rotulo="aposta"
						>
							{dinheiro(aposta)}
						</Valor>
					</div>
				</div>
			</Moldura>
			<div className="sobre-couro absolute inset-x-0 top-0 flex items-center justify-between gap-3 px-(--e-borda)">
				<Placa className="gap-1 text-madeira text-nome">
					{lider && (
						<Sprite
							nome="chave-lider"
							caixa={10}
							rotulo="líder"
							className="sombra"
						/>
					)}
					<span className="truncate">{apelido}</span>
				</Placa>
			</div>
		</section>
	);
}

/** Um número do seu cartão, com o ícone e o rótulo em cima. */
function Valor({
	icone,
	rotulo,
	className = "",
	children,
}: {
	icone: ReactNode;
	rotulo: string;
	className?: string;
	children: ReactNode;
}) {
	return (
		<span className="cartao-valor">
			<span className="flex items-center gap-1 text-corpo">
				{icone}
				<span className="cartao-rotulo">{rotulo}</span>
			</span>
			<span className={`cartao-numero ${className}`}>{children}</span>
		</span>
	);
}
