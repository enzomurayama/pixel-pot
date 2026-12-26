import type { Aprimoramento } from "@pixel-pot/engine";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import { iconeDe, precoPorExtenso } from "./aprimoramentos.ts";
import { Rolagem } from "./Dialogo.tsx";
import { Moldura } from "./Moldura.tsx";
import { Sprite } from "./Sprite.tsx";

export function IconeDoAprimoramento({
	id,
	className = "",
}: {
	id: Aprimoramento["id"];
	className?: string;
}) {
	const nome = iconeDe({ id });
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
				<IconeDoAprimoramento
					id={aprimoramento.id}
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

/**
 * As cartas num modal largo: uma coluna no celular em pé, duas nas outras
 * telas. Só ela rola, e os botões do modal ficam sempre à vista (VIS-02).
 */
export function ListaDeCartas({
	rotulo,
	children,
}: {
	rotulo: string;
	children: ReactNode;
}) {
	return (
		<ul
			aria-label={rotulo}
			// biome-ignore lint/a11y/noNoninteractiveTabindex: rola pelo teclado
			tabIndex={0}
			className="contorno-de-foco grid max-h-[calc(100dvh-var(--spacing)*60)] min-h-32 gap-3 overflow-y-auto overscroll-contain md:grid-cols-2 deitado:max-h-[calc(100dvh-var(--spacing)*52)] deitado:grid-cols-2"
		>
			{children}
		</ul>
	);
}

/** O ícone, o nome e o que faz cada um: o resumo de uma lista, num modal. */
export function ListaDeAprimoramentos({
	aprimoramentos,
}: {
	aprimoramentos: readonly Aprimoramento[];
}) {
	return (
		<Rolagem
			rotulo="O que cada aprimoramento faz"
			className="max-h-[calc(100dvh-var(--spacing)*128)] min-h-24 deitado:max-h-[calc(100dvh-var(--spacing)*72)]"
		>
			<ul
				aria-label="Aprimoramentos ligados"
				className="grid gap-2 text-wrap text-left text-legenda leading-tight deitado:grid-cols-2"
			>
				{aprimoramentos.map(({ id, nome, descricao }) => (
					<li key={id} className="flex items-start gap-2">
						<IconeDoAprimoramento id={id} className="sombra" />
						<div className="min-w-0">
							<p className="text-ouro-claro">{nome}</p>
							<p>{descricao}</p>
						</div>
					</li>
				))}
			</ul>
		</Rolagem>
	);
}
