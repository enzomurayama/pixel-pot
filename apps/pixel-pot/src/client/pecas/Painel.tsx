import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import { Moldura } from "./Moldura.tsx";
import { Placa } from "./Placa.tsx";

/**
 * Um bloco de tela, feito como a mesa: mogno, filete de ouro e feltro, com o
 * título numa placa de ouro, metade para fora da borda de cima.
 */
export function Painel({
	titulo,
	idTitulo,
	className,
	children,
}: {
	titulo: ReactNode;
	/** O id do título, para quem é nomeado por ele. */
	idTitulo?: string;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div className={cn("relative pt-3.5", className)}>
			<Moldura
				nome="painel"
				espaco={null}
				className="sombra-grande flex flex-col gap-3 px-4 pt-5 pb-4"
			>
				<div className="contents [--sombra:var(--color-feltro-sombra)]">
					{children}
				</div>
			</Moldura>
			<div className="absolute inset-x-4 top-0 flex justify-center">
				<Placa pequena>
					<h2 id={idTitulo} className="truncate">
						{titulo}
					</h2>
				</Placa>
			</div>
		</div>
	);
}
