import type { Jogador } from "@pixel-pot/engine";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import { Botao } from "../pecas/Botao.tsx";
import { Medalhao } from "../pecas/Medalhao.tsx";
import { NomeRiscavel } from "./ListaDeSaldos.tsx";

/** Um jogador para escolher num modal: o medalhão, o nome e o que vier embaixo. */
export function BotaoDoJogador({
	jogador: { apelido, cor },
	eliminado,
	className,
	children,
	...props
}: Omit<ComponentProps<typeof Botao>, "children"> & {
	jogador: Jogador;
	eliminado: boolean;
	children?: ReactNode;
}) {
	return (
		<Botao
			className={cn(
				"flex min-w-0 items-center gap-2 px-2 py-1 text-left",
				className,
			)}
			{...props}
		>
			<Medalhao apelido={apelido} cor={cor} eliminado={eliminado} pequeno />
			<span className="flex min-w-0 flex-col gap-1">
				<NomeRiscavel riscado={eliminado} className="text-legenda">
					{apelido}
				</NomeRiscavel>
				{children}
			</span>
		</Botao>
	);
}
