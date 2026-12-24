import { toast } from "sonner";
import { Moldura } from "./pecas/Moldura.tsx";

/** Um recado curto no alto da tela, que some sozinho. */
export function avisar(texto: string): void {
	toast.custom(() => (
		<Moldura
			nome="carta"
			className="sombra-grande max-w-md font-sans text-contorno text-corpo leading-tight [--sombra:var(--color-tapete-sombra)]"
		>
			{texto}
		</Moldura>
	));
}
