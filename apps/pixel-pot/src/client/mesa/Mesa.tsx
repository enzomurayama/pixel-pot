import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { type ReactNode, useRef } from "react";
import { cn } from "@/lib/utils.ts";
import { useConsulta } from "../pecas/consulta.ts";
import { Moldura } from "../pecas/Moldura.tsx";
import { useAperto } from "./aperto.ts";
import { assentosDe } from "./assentos.ts";
import { FichasAoPote } from "./FichasAoPote.tsx";
import { BotaoDoHistorico } from "./Historico.tsx";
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
	coberta,
	children,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	/** O que fica no canto de cima, à direita. */
	canto: ReactNode;
	/** O aviso do começo da rodada está por cima dela. */
	coberta: boolean;
	/** O rodapé, embaixo da mesa ou na coluna da direita: as ações. */
	children: ReactNode;
}) {
	const raiz = useRef<HTMLDivElement>(null);
	const emPe = useConsulta(CELULAR_EM_PE);
	const deitado = useConsulta(CELULAR_DEITADO);
	const { eu, outros } = assentosDe(visao, mesa);
	const assentos = eu === null ? outros : [eu, ...outros];
	const pote = { valor: mesa.pote, assentos };
	const historico = eu !== null && (
		<BotaoDoHistorico visao={visao} mesa={mesa} />
	);
	// No trilho, um pouco para fora, para não descer até os assentos.
	const noTopo = emPe || deitado ? "top-0" : "-top-3";
	const seuLugar = eu !== null && (
		<SeuLugar eu={eu} pausada={mesa.votacao !== null} />
	);
	useAperto(raiz);

	return (
		<div
			ref={raiz}
			className="relative mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-4 deitado:grid-cols-[minmax(0,1fr)_17rem] deitado:grid-rows-1"
		>
			{/* Fora do celular, a mesa desce: os botões não cobrem os assentos. */}
			<div
				className={cn(
					"relative flex min-h-0 flex-col",
					!emPe && !deitado && "pt-[18px]",
				)}
			>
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
						{/* A bandeja só sai do centro se um canto precisar do espaço. */}
						<div className={cn("flex-1", historico && "min-w-13")} />
						<Bandeja {...pote} />
						<div className={cn("flex-1", canto && "min-w-26")} />
					</div>
				)}
			</div>

			<div className="relative flex min-h-0 flex-col justify-end gap-4">
				{deitado && <div className="absolute top-0 left-0">{historico}</div>}
				{/* A coluna é estreita e baixa: o cartão já vem numa linha. */}
				{deitado && (
					<div className="mesa-apertada mesa-compacta">{seuLugar}</div>
				)}
				<div className="mx-auto w-full max-w-3xl">{children}</div>
			</div>
			{!deitado && (
				<div className={cn("absolute left-0", noTopo)}>{historico}</div>
			)}
			{canto && <div className={cn("absolute right-0", noTopo)}>{canto}</div>}
			<FichasAoPote
				rodada={`${mesa.partida}.${mesa.rodada}`}
				assentos={assentos}
				esperar={coberta}
			/>
		</div>
	);
}
