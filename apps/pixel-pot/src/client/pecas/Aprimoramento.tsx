import type { Aprimoramento } from "@pixel-pot/engine";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import {
	iconeDe,
	precoPorExtenso,
	spriteDoGenerico,
} from "./aprimoramentos.ts";
import { Rolagem } from "./Dialogo.tsx";
import { Moldura } from "./Moldura.tsx";
import { Sprite } from "./Sprite.tsx";

/** O ícone de um oficial, ou o genérico que o líder escolheu (PERS-11). */
export function IconeDoAprimoramento({
	aprimoramento,
	className = "",
}: {
	/** Sem um, nada: a sala não tem mais o que a tela pede. */
	aprimoramento: Aprimoramento | undefined;
	className?: string;
}) {
	if (aprimoramento?.origem === "personalizado") {
		const { icone, cor } = aprimoramento;
		return (
			<Sprite
				nome={spriteDoGenerico(icone)}
				cor={cor}
				caixa={10}
				className={className}
			/>
		);
	}
	const nome = aprimoramento ? iconeDe(aprimoramento) : null;
	return (
		nome !== null && <Sprite nome={nome} caixa={10} className={className} />
	);
}

/**
 * A moldura da carta de um aprimoramento: papel frio nos oficiais, e creme com
 * rebites nos personalizados, para ninguém confundir um com o outro (PERS-10).
 */
export function MolduraDeCarta({
	aprimoramento,
	className,
	children,
}: {
	aprimoramento: Aprimoramento | undefined;
	className?: string;
	children: ReactNode;
}) {
	const personalizado = aprimoramento?.origem === "personalizado";
	return (
		<Moldura
			nome={personalizado ? "carta-personalizada" : "carta"}
			espaco={3}
			className={cn(
				"flex h-full flex-col gap-2 text-contorno",
				personalizado
					? "[--sombra:var(--color-marfim-escuro)]"
					: "[--sombra:var(--color-papel-sombra)]",
				className,
			)}
		>
			{children}
		</Moldura>
	);
}

/**
 * A carta de um aprimoramento (guia visual, seção 8): papel claro, o ícone
 * ao lado do nome, a descrição e o preço. O que dá para fazer com ela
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
		<MolduraDeCarta aprimoramento={aprimoramento}>
			<h3 className="flex items-center gap-2 leading-none">
				<IconeDoAprimoramento
					aprimoramento={aprimoramento}
					className={cn(apagada && "opacity-50")}
				/>
				<span
					id={idNome}
					className="min-w-0 wrap-anywhere text-vermelho-sombra"
				>
					{aprimoramento.nome}
				</span>
			</h3>
			<p className="flex-1 wrap-anywhere text-legenda leading-tight">
				{aprimoramento.descricao}
			</p>
			<div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1">
				<span className="flex items-center gap-1 whitespace-nowrap tabular-nums leading-none">
					<Sprite nome="moeda" caixa={10} />
					{precoPorExtenso(aprimoramento, valorMinimo)}
				</span>
				{children}
			</div>
		</MolduraDeCarta>
	);
}

/**
 * As cartas num modal largo: uma coluna no celular em pé, duas nas outras
 * telas. Só ela rola, e os botões do modal ficam sempre à vista (VIS-02).
 */
export function ListaDeCartas({
	rotulo,
	className,
	children,
}: {
	rotulo: string;
	/** A altura máxima, se o modal tem mais que uma linha antes da lista. */
	className?: string;
	children: ReactNode;
}) {
	return (
		<ul
			aria-label={rotulo}
			// biome-ignore lint/a11y/noNoninteractiveTabindex: rola pelo teclado
			tabIndex={0}
			className={cn(
				"contorno-de-foco grid max-h-[calc(100dvh-var(--spacing)*60)] min-h-32 grid-cols-1 gap-3 overflow-y-auto overscroll-contain md:grid-cols-2 deitado:max-h-[calc(100dvh-var(--spacing)*52)] deitado:grid-cols-2",
				className,
			)}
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
				{aprimoramentos.map((aprimoramento) => (
					<li key={aprimoramento.id} className="flex items-start gap-2">
						<IconeDoAprimoramento
							aprimoramento={aprimoramento}
							className="sombra"
						/>
						<div className="min-w-0 wrap-anywhere">
							<p className="text-ouro-claro">{aprimoramento.nome}</p>
							<p>{aprimoramento.descricao}</p>
						</div>
					</li>
				))}
			</ul>
		</Rolagem>
	);
}
