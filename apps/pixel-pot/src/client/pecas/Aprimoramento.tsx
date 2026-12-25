import type { Aprimoramento } from "@pixel-pot/engine";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import { iconeDe, precoPorExtenso } from "./aprimoramentos.ts";
import { Moldura } from "./Moldura.tsx";
import { Sprite } from "./Sprite.tsx";

function Icone({
	aprimoramento,
	className = "",
}: {
	aprimoramento: Aprimoramento;
	className?: string;
}) {
	const nome = iconeDe(aprimoramento);
	return (
		nome !== null && <Sprite nome={nome} caixa={10} className={className} />
	);
}

/**
 * A carta de um aprimoramento oficial (guia visual, seção 8): papel claro, o
 * ícone ao lado do nome, a descrição e o preço. O que dá para fazer com ela
 * fica no canto de baixo, à direita.
 */
export function CartaDeAprimoramento({
	aprimoramento,
	valorMinimo,
	apagada = false,
	idNome,
	children,
}: {
	aprimoramento: Aprimoramento;
	valorMinimo: number;
	/** Fora do jogo por agora: o ícone fica mais fraco, e o texto, legível. */
	apagada?: boolean;
	/** O id do nome, para o botão da carta ser nomeado por ele. */
	idNome?: string;
	children?: ReactNode;
}) {
	return (
		<Moldura
			nome="carta"
			espaco={3}
			className="flex h-full flex-col gap-2 text-contorno [--sombra:var(--color-papel-sombra)]"
		>
			<h3 className="flex items-center gap-2 leading-none">
				<Icone
					aprimoramento={aprimoramento}
					className={cn(apagada && "opacity-50")}
				/>
				<span id={idNome} className="min-w-0 text-vermelho-sombra">
					{aprimoramento.nome}
				</span>
			</h3>
			<p className="flex-1 text-legenda leading-tight">
				{aprimoramento.descricao}
			</p>
			<div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
				<span className="flex items-center gap-1 whitespace-nowrap tabular-nums leading-none">
					<Sprite nome="moeda" caixa={10} />
					{precoPorExtenso(aprimoramento, valorMinimo)}
				</span>
				{children}
			</div>
		</Moldura>
	);
}

/** Só o ícone e o nome de cada um: o resumo de uma lista, num modal. */
export function ListaDeAprimoramentos({
	aprimoramentos,
}: {
	aprimoramentos: readonly Aprimoramento[];
}) {
	return (
		<ul
			aria-label="Aprimoramentos ligados"
			className="flex flex-wrap justify-center gap-x-3 gap-y-2 text-legenda leading-none"
		>
			{aprimoramentos.map((aprimoramento) => (
				<li key={aprimoramento.id} className="flex items-center gap-1">
					<Icone aprimoramento={aprimoramento} className="sombra" />
					{aprimoramento.nome}
				</li>
			))}
		</ul>
	);
}
