import type { ReactNode } from "react";

/** O fundo e a coluna de celular de todas as telas. */
export function Moldura({ children }: { children: ReactNode }) {
	return (
		<main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 bg-mesa p-4 font-sans text-texto">
			{children}
		</main>
	);
}
