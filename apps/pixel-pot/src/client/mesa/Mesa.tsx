import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { type ReactNode, useRef } from "react";
import { cn } from "@/lib/utils.ts";
import { Moldura } from "../pecas/Moldura.tsx";
import { useAperto } from "./aperto.ts";
import { assentosDe } from "./assentos.ts";
import { useConsulta } from "./consulta.ts";
import { Outros } from "./Outros.tsx";
import { Bandeja, PoteNoMeio } from "./Pote.tsx";
import { SeuLugar } from "./SeuLugar.tsx";

/* Os pontos de quebra do guia visual, seção 4. */
const CELULAR_EM_PE = "(orientation: portrait) and (max-width: 767px)";
/* O mesmo da variante "deitado" do tema.css. */
const CELULAR_DEITADO =
	"(orientation: landscape) and (max-height: 599px) and (min-width: 560px)";

/**
 * A mesa vista de cima, do tamanho da tela, sem rolagem (guia visual, seções 5
 * e 8). Os outros se sentam na borda, em volta do pote, e você embaixo, num
 * cartão de couro. No celular em pé, o pote vai para a bandeja no trilho de
 * cima; no deitado, o seu cartão vai para a coluna da direita, com as ações.
 */
export function Mesa({
	visao,
	mesa,
	canto,
	children,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	/** O que fica no canto de cima, à direita. */
	canto: ReactNode;
	/** O rodapé, embaixo da mesa ou na coluna da direita: as ações. */
	children: ReactNode;
}) {
	const raiz = useRef<HTMLDivElement>(null);
	const emPe = useConsulta(CELULAR_EM_PE);
	const deitado = useConsulta(CELULAR_DEITADO);
	const { eu, outros } = assentosDe(visao, mesa);
	const assentos = eu === null ? outros : [eu, ...outros];
	const pote = { valor: mesa.pote, assentos };
	const seuLugar = eu !== null && (
		<SeuLugar
			eu={eu}
			turno={mesa.vez === null ? null : mesa.votacao ? "pausado" : "correndo"}
		/>
	);
	useAperto(raiz);

	return (
		<div
			ref={raiz}
			className="relative mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-4 deitado:grid-cols-[minmax(0,1fr)_17rem] deitado:grid-rows-1"
		>
			<div className="relative flex min-h-0 flex-col">
				<Moldura
					nome="mesa"
					espaco={null}
					className={cn(
						"trilho sombra-grande flex min-h-0 flex-1 flex-col",
						emPe && "trilho-com-bandeja",
					)}
				>
					<div
						data-mesa
						className="mesa flex min-h-0 flex-1 flex-col gap-(--e-bloco)"
					>
						<Outros
							outros={outros}
							pote={emPe ? null : <PoteNoMeio {...pote} />}
						/>
						{!deitado && seuLugar}
					</div>
				</Moldura>
				{emPe && (
					<div className="absolute inset-x-0 top-0 flex">
						<div className="flex-1" />
						<Bandeja {...pote} />
						{/* A bandeja só sai do centro se o canto precisar do espaço. */}
						<div className={cn("flex-1", canto && "min-w-13")} />
					</div>
				)}
			</div>

			<div className="flex min-h-0 flex-col justify-end gap-4">
				{/* A coluna é estreita e baixa: o cartão já vem numa linha. */}
				{deitado && (
					<div className="mesa-apertada mesa-compacta">{seuLugar}</div>
				)}
				<div className="mx-auto w-full max-w-3xl">{children}</div>
			</div>
			{canto && (
				<div
					className={cn(
						"absolute right-0",
						// No trilho, um pouco para fora, para não descer até os assentos.
						emPe || deitado ? "top-0" : "-top-2",
					)}
				>
					{canto}
				</div>
			)}
		</div>
	);
}
