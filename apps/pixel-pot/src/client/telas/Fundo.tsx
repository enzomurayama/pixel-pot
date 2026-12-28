import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import { fundoDeLadrilho } from "../pecas/Sprite.tsx";

/**
 * O fundo de todas as telas, o tapete do cassino, da largura da janela. O
 * conteúdo ocupa a largura inteira no celular e no tablet, com um limite no
 * notebook, para as linhas não ficarem longas demais (VIS-02). A tela da mesa
 * tem a altura da janela e nunca rola.
 */
export function Fundo({
	semRolagem = false,
	children,
}: {
	semRolagem?: boolean;
	children: ReactNode;
}) {
	return (
		<main
			className={cn(
				"arte flex w-full flex-col bg-tapete text-corpo text-marfim leading-tight [--sombra:var(--color-tapete-sombra)]",
				// O que treme (mesa/tremor.ts) não pode criar uma barra de rolagem.
				semRolagem ? "h-dvh overflow-hidden" : "min-h-dvh overflow-clip",
			)}
			style={fundoDeLadrilho("tapete")}
		>
			<div
				data-treme
				className={cn(
					"mx-auto flex w-full flex-1 flex-col gap-3 p-3",
					semRolagem ? "min-h-0" : "max-w-5xl",
				)}
			>
				{children}
			</div>
		</main>
	);
}
