import type { ReactNode } from "react";
import { fundoDeLadrilho } from "../pecas/Sprite.tsx";

/**
 * O fundo de todas as telas, o tapete do cassino, da largura da janela. O
 * conteúdo ocupa a largura inteira no celular e no tablet, com um limite no
 * notebook, para as linhas não ficarem longas demais (VIS-02).
 */
export function Fundo({ children }: { children: ReactNode }) {
	return (
		<main
			className="arte flex min-h-dvh w-full flex-col bg-tapete text-corpo text-marfim leading-tight [--sombra:var(--color-tapete-sombra)]"
			style={fundoDeLadrilho("tapete")}
		>
			<div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 p-3">
				{children}
			</div>
		</main>
	);
}
