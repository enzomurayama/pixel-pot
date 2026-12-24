import { toast } from "sonner";
import { Moldura } from "./pecas/Moldura.tsx";

/**
 * Um recado curto no alto da tela, que some sozinho. Devolve a função que o
 * tira antes, quando ele deixa de valer.
 */
export function avisar(texto: string): () => void {
	const id = toast.custom(() => (
		<Moldura
			nome="carta"
			className="sombra-grande max-w-md font-sans text-contorno text-corpo leading-tight [--sombra:var(--color-tapete-sombra)]"
		>
			{texto}
		</Moldura>
	));
	return () => toast.dismiss(id);
}

/** Tira os recados da frente de um modal que abre. */
export function fecharAvisos(): void {
	toast.dismiss();
}
