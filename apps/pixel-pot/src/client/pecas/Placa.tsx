import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import type { NomeMoldura } from "../arte/catalogo.ts";
import { Moldura } from "./Moldura.tsx";

const CORES = {
	ouro: { moldura: "placa-ouro", texto: "text-contorno" },
	vermelha: { moldura: "placa-vermelha", texto: "text-marfim" },
	cinza: { moldura: "placa-cinza", texto: "text-marfim" },
} as const satisfies Record<string, { moldura: NomeMoldura; texto: string }>;

/**
 * Uma placa de metal com uma linha de texto: os títulos dos painéis e os
 * avisos curtos. A pequena tem 14 pixels da arte de altura.
 */
export function Placa({
	cor = "ouro",
	pequena = false,
	className,
	children,
}: {
	cor?: keyof typeof CORES;
	pequena?: boolean;
	className?: string;
	children: ReactNode;
}) {
	const { moldura, texto } = CORES[cor];
	return (
		<Moldura
			nome={moldura}
			espaco={null}
			className={cn(
				"sombra-grande flex min-w-0 max-w-full items-center whitespace-nowrap px-2 leading-none",
				pequena ? "h-7 text-legenda md:text-corpo" : "py-2 text-corpo",
				texto,
				className,
			)}
		>
			{children}
		</Moldura>
	);
}
