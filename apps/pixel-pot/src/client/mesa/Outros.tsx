import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import { dinheiro } from "../dinheiro.ts";
import { useConsulta } from "../pecas/consulta.ts";
import { Medalhao } from "../pecas/Medalhao.tsx";
import { Offline } from "../pecas/Offline.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import type { Assento } from "./assentos.ts";
import { Contador } from "./Contador.tsx";
import { NomeRiscavel } from "./ListaDeSaldos.tsx";

/** Uma tela mais larga que alta, em que cabem mais assentos no alto da mesa. */
const LARGA = "(min-aspect-ratio: 6/5)";

const NOME_DA_LISTA = "Outros jogadores, na ordem da mesa";

/**
 * Os outros em volta do pote (guia visual, seção 8), de dois jeitos: sentados
 * na borda da mesa e, se ela não couber, na reserva. Os dois ficam na página,
 * e o aperto.ts mostra um. Nos dois, a ordem da lista é a dos turnos.
 */
export function Outros({
	outros,
	pote,
}: {
	outros: readonly Assento[];
	/** O pote no meio da mesa; null se ele está na bandeja. */
	pote: ReactNode;
}) {
	return (
		<>
			<div data-borda className="relative min-h-0 flex-1">
				<ol aria-label={NOME_DA_LISTA}>
					{outros.map((assento) => (
						<AssentoDoOutro
							key={assento.id}
							assento={assento}
							className="absolute"
						/>
					))}
				</ol>
				<div data-centro className="absolute flex flex-col">
					{pote}
				</div>
			</div>
			<Reserva outros={outros} pote={pote} />
		</>
	);
}

/**
 * Quando a borda não cabe: uma fileira no alto, de ponta a ponta, e os lados
 * embaixo dela, espalhados na altura que sobra.
 */
function Reserva({
	outros,
	pote,
}: {
	outros: readonly Assento[];
	pote: ReactNode;
}) {
	const larga = useConsulta(LARGA);
	const { length } = outros;
	const porLado = larga ? Math.floor(length / 4) : Math.round(length / 3);
	const fileira = (assentos: readonly Assento[]) =>
		assentos.map((assento) => (
			<AssentoDoOutro key={assento.id} assento={assento} className="relative" />
		));
	return (
		// biome-ignore lint/a11y/useSemanticElements: um fieldset é de formulário.
		<div
			data-reserva
			role="group"
			aria-label={NOME_DA_LISTA}
			hidden
			className="mesa-fileiras grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)] gap-x-(--e-item)"
		>
			{/*
			 * Os da esquerda sobem: o primeiro da lista fica embaixo. Com o
			 * justify-end, o que não cabe passa por baixo, onde a lista rola.
			 */}
			<ol className="mesa-fileiras col-start-1 row-start-2 flex flex-col-reverse justify-end *:my-auto">
				{fileira(outros.slice(0, porLado))}
			</ol>
			<ol className="mesa-fileiras col-span-3 row-start-1 flex flex-wrap items-start justify-center gap-x-(--e-item)">
				{fileira(outros.slice(porLado, length - porLado))}
			</ol>
			<div
				data-centro
				className="col-start-2 row-start-2 flex min-h-0 min-w-0 flex-col"
			>
				{pote}
			</div>
			<ol className="mesa-fileiras col-start-3 row-start-2 flex flex-col *:my-auto">
				{fileira(outros.slice(length - porLado))}
			</ol>
		</div>
	);
}

/**
 * Um dos outros: o nome e, embaixo, o medalhão ao lado do saldo e da aposta.
 * Na vez dele, a seta com o tempo, o aro e o nome em ouro; quem saiu da rodada
 * fica apagado, e quem foi eliminado, riscado, só com o medalhão cinza.
 */
function AssentoDoOutro({
	assento: { id, apelido, cor, lider, conectado, saldo, aposta, situacao, vez },
	className,
}: {
	assento: Assento;
	className: string;
}) {
	const saiu = situacao === "SAIU";
	const eliminado = situacao === "ELIMINADO";
	const arte = cn("sombra", saiu && "opacity-60");
	return (
		<li
			data-assento={id}
			data-vez={vez || undefined}
			className={cn(
				"assento flex flex-col items-center gap-(--e-linha) leading-none",
				className,
				saiu && "text-marfim-sombra",
			)}
		>
			{vez && (
				<span className="seta-acima absolute inset-x-0 bottom-full mx-auto flex w-max items-center gap-1 text-nome text-ouro-claro">
					<Sprite nome="seta-vez" caixa={10} className="sombra" />
					{/* INA-06: o tempo é dele, e fica no lugar dele. */}
					<Contador comIcone={false} />
				</span>
			)}
			{/* Numa linha só, cortado se não couber, para a fileira alinhar. */}
			<span
				className={cn(
					"assento-nome flex items-center justify-center gap-1 text-nome",
					vez && "text-ouro-claro",
				)}
			>
				{lider && (
					<Sprite
						nome="chave-lider"
						caixa={10}
						rotulo="líder"
						className="sombra"
					/>
				)}
				{!conectado && <Offline />}
				<NomeRiscavel riscado={eliminado} falado={vez ? ", é a vez" : ""}>
					{apelido}
				</NomeRiscavel>
			</span>
			<span className="flex items-center gap-1">
				<Medalhao
					apelido={apelido}
					cor={cor}
					vez={vez}
					eliminado={eliminado}
					pequeno
					className={arte}
				/>
				{!eliminado && (
					<span className="assento-valores grid grid-cols-[auto_auto] items-center gap-1 tabular-nums">
						<Sprite
							nome="bolsa-saldo-pequena"
							caixa={8}
							rotulo="saldo"
							className={arte}
						/>
						<span className={saiu ? "" : "text-ouro-claro"}>
							{dinheiro(saldo)}
						</span>
						<Sprite
							nome="aposta-pequena"
							cor={cor}
							caixa={8}
							rotulo="aposta"
							className={arte}
						/>
						<span>{saiu ? "saiu" : dinheiro(aposta)}</span>
					</span>
				)}
			</span>
		</li>
	);
}
