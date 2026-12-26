import { AlertDialog, Dialog } from "radix-ui";
import { type ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/utils.ts";
import { abrirCaminho } from "../avisar.tsx";
import { Painel } from "./Painel.tsx";

/*
 * Os modais do jogo, sobre os primitivos da Radix, que cuidam do foco, do Esc
 * e do leitor de tela. O painel é centrado por uma grade, e não por um
 * translate de -50%, que o tiraria da grade do aparelho (encaixe.ts).
 */

const FUNDO =
	"fixed inset-0 z-50 grid place-items-center overflow-y-auto overscroll-contain bg-contorno/70 p-3";
const CAIXA =
	"w-full font-sans text-corpo text-marfim leading-tight outline-none [--sombra:var(--color-contorno)]";
const LARGURA = "max-w-md deitado:max-w-2xl";
const LARGURA_DE_LISTA = "max-w-md md:max-w-4xl deitado:max-w-3xl";

/** Quem abriu o modal, ou o primeiro de uma sequência deles. */
let quemAbriuOPrimeiro: Element | null = null;

/**
 * O que todo modal faz ao abrir e ao fechar: tira os recados da frente dele e,
 * no fim, devolve o foco a quem o abriu. A Radix faria isso pelo Trigger dela,
 * que não é usado aqui: quem abre o modal é o estado da tela.
 */
function useAberturaDoModal() {
	useEffect(abrirCaminho, []);
	const [quemAbriu] = useState(() => {
		// Um modal que troca de lugar com outro: o botão dele some junto, e o foco
		// pode já estar solto, se o botão se apagou ao ser tocado.
		if (document.querySelector("[role=dialog], [role=alertdialog]") === null) {
			quemAbriuOPrimeiro = document.activeElement;
		}
		return quemAbriuOPrimeiro;
	});
	return (evento: Event) => {
		evento.preventDefault();
		if (quemAbriu instanceof HTMLElement) {
			quemAbriu.focus();
		}
	};
}

/**
 * O meio de um modal que pode passar da altura da tela: só ele rola, e os
 * botões ficam sempre à vista. A altura máxima vem de quem usa.
 */
export function Rolagem({
	rotulo,
	className,
	children,
}: {
	rotulo: string;
	className: string;
	children: ReactNode;
}) {
	return (
		<section
			aria-label={rotulo}
			// biome-ignore lint/a11y/noNoninteractiveTabindex: rola pelo teclado
			tabIndex={0}
			className={cn(
				"contorno-de-foco overflow-y-auto overscroll-contain",
				className,
			)}
		>
			{children}
		</section>
	);
}

/** Um formulário, ou outra coisa que se fecha sem consequência. */
export function Dialogo({
	titulo,
	largo = false,
	aoFechar,
	children,
}: {
	titulo: string;
	/** Para uma lista, que em telas largas tem duas colunas. */
	largo?: boolean;
	aoFechar: () => void;
	children: ReactNode;
}) {
	const devolverFoco = useAberturaDoModal();
	return (
		<Dialog.Root open onOpenChange={(aberto) => !aberto && aoFechar()}>
			<Dialog.Portal>
				<Dialog.Overlay className={FUNDO}>
					<Dialog.Content
						className={cn(CAIXA, largo ? LARGURA_DE_LISTA : LARGURA)}
						aria-describedby={undefined}
						onCloseAutoFocus={devolverFoco}
					>
						<Painel
							titulo={
								<Dialog.Title asChild>
									<span>{titulo}</span>
								</Dialog.Title>
							}
						>
							{children}
						</Painel>
					</Dialog.Content>
				</Dialog.Overlay>
			</Dialog.Portal>
		</Dialog.Root>
	);
}

/**
 * Uma gaveta: ocupa a altura da tela, encostada no lado do botão que a abre, e
 * só o meio dela rola, com o rodapé sempre à vista.
 */
export function Gaveta({
	titulo,
	rodape,
	aoFechar,
	children,
}: {
	titulo: string;
	/** Os botões. */
	rodape: ReactNode;
	aoFechar: () => void;
	children: ReactNode;
}) {
	const devolverFoco = useAberturaDoModal();
	return (
		<Dialog.Root open onOpenChange={(aberto) => !aberto && aoFechar()}>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 flex bg-contorno/70 p-3">
					<Dialog.Content
						className={cn(CAIXA, "flex min-h-0 max-w-md")}
						aria-describedby={undefined}
						onCloseAutoFocus={devolverFoco}
					>
						<Painel
							alto
							className="w-full"
							titulo={
								<Dialog.Title asChild>
									<span>{titulo}</span>
								</Dialog.Title>
							}
						>
							<section
								aria-label={titulo}
								// biome-ignore lint/a11y/noNoninteractiveTabindex: rola pelo teclado
								tabIndex={0}
								className="contorno-de-foco flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain"
							>
								{children}
							</section>
							<div className="flex gap-3 *:flex-1">{rodape}</div>
						</Painel>
					</Dialog.Content>
				</Dialog.Overlay>
			</Dialog.Portal>
		</Dialog.Root>
	);
}

/** Um alerta: só fecha por um dos botões ou pelo Esc. */
export function Alerta({
	placa,
	aoFechar,
	children,
}: {
	placa: ReactNode;
	aoFechar: () => void;
	children: ReactNode;
}) {
	const devolverFoco = useAberturaDoModal();
	return (
		<AlertDialog.Root open onOpenChange={(aberto) => !aberto && aoFechar()}>
			<AlertDialog.Portal>
				<AlertDialog.Overlay className={FUNDO}>
					<AlertDialog.Content
						className={cn(CAIXA, LARGURA)}
						onCloseAutoFocus={devolverFoco}
					>
						<Painel titulo={placa}>{children}</Painel>
					</AlertDialog.Content>
				</AlertDialog.Overlay>
			</AlertDialog.Portal>
		</AlertDialog.Root>
	);
}
