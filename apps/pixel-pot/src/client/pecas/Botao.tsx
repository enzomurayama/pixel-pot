import type { ComponentProps } from "react";
import { cn } from "@/lib/utils.ts";

/** Por inteiro, para o Tailwind não ter de adivinhar as classes. */
const CORES = {
	ouro: "",
	azul: "botao-azul",
	verde: "botao-verde",
	vermelho: "botao-vermelho",
	cinza: "botao-cinza",
};

export type CorBotao = keyof typeof CORES;

/** A tecla de todas as ações do jogo. O ouro é a cor da ação principal. */
export function Botao({
	cor = "ouro",
	className,
	...props
}: ComponentProps<"button"> & { cor?: CorBotao }) {
	return (
		<button
			type="button"
			className={cn(
				"botao whitespace-nowrap text-center text-corpo leading-none",
				CORES[cor],
				className,
			)}
			{...props}
		/>
	);
}
