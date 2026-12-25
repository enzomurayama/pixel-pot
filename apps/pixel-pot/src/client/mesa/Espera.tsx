import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import { Placa } from "../pecas/Placa.tsx";

/** O que a mesa espera, no lugar das ações. */
export function Espera({
	titulo,
	cor = "cinza",
	emLinha = false,
	children,
}: {
	titulo: ReactNode;
	cor?: "cinza" | "vermelha";
	/** Com a tela larga, tudo numa linha, da altura das ações. */
	emLinha?: boolean;
	children?: ReactNode;
}) {
	return (
		<div
			className={cn(
				"m-auto flex max-w-full flex-col items-center gap-2 text-balance text-center text-legenda md:text-corpo",
				emLinha && "md:flex-row md:gap-4 deitado:flex-col deitado:gap-2",
			)}
		>
			<Placa cor={cor} className="shrink-0">
				{titulo}
			</Placa>
			{children}
		</div>
	);
}
