import type { ReactNode } from "react";

/**
 * O fundo de todas as telas, da largura da janela, e o conteúdo dentro dela:
 * a largura inteira no celular e no tablet, com um limite no notebook, para
 * as linhas não ficarem longas demais (VIS-02).
 */
export function Moldura({ children }: { children: ReactNode }) {
	return (
		<main className="flex min-h-dvh w-full flex-col bg-mesa font-sans text-texto">
			<div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-4 md:gap-8 md:p-8">
				{children}
			</div>
		</main>
	);
}
