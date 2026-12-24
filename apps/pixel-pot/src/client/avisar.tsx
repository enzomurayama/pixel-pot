import { type ExternalToast, toast } from "sonner";
import { Moldura } from "./pecas/Moldura.tsx";

/**
 * Um recado curto no alto da tela, que some sozinho. Devolve a função que o
 * tira antes, quando ele deixa de valer.
 */
export function avisar(texto: string): () => void {
	const id = mostrar(texto);
	return () => toast.dismiss(id);
}

/** Os recados na tela que um modal não pode simplesmente apagar. */
const importantes = new Map<string | number, string>();

/**
 * Um recado que explica o que a tela sozinha não diz. Se um modal o tira da
 * frente, ele volta quando o modal fecha.
 */
export function avisarSemFalta(texto: string): void {
	const lido = () => importantes.delete(id);
	const id = mostrar(texto, { onAutoClose: lido, onDismiss: lido });
	importantes.set(id, texto);
}

/**
 * Tira os recados da frente de um modal que abre. Devolve a função que traz de
 * volta, quando ele fecha, os que não podem se perder.
 */
export function abrirCaminho(): () => void {
	const guardados = [...importantes.values()];
	importantes.clear();
	toast.dismiss();
	return () => guardados.forEach(avisarSemFalta);
}

function mostrar(texto: string, opcoes?: ExternalToast): string | number {
	return toast.custom(
		() => (
			<Moldura
				nome="carta"
				className="sombra-grande max-w-md font-sans text-contorno text-corpo leading-tight [--sombra:var(--color-tapete-sombra)]"
			>
				{texto}
			</Moldura>
		),
		opcoes,
	);
}
