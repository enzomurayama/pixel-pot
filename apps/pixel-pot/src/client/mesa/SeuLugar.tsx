import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import { dinheiro } from "../dinheiro.ts";
import { Medalhao } from "../pecas/Medalhao.tsx";
import { Moldura } from "../pecas/Moldura.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import type { Assento } from "./assentos.ts";
import { Contador } from "./Contador.tsx";

/**
 * O seu lugar: um cartão de couro que salta do feltro, com o seu nome numa
 * placa de ouro na borda de cima e, na sua vez, uma placa vermelha ao lado
 * (guia visual, seção 8).
 */
export function SeuLugar({
	eu,
	turno,
}: {
	eu: Assento;
	/** O de quem tem a vez, que uma votação pausa (INA-02); null fora dele. */
	turno: "correndo" | "pausado" | null;
}) {
	const { apelido, cor, lider, saldo, aposta, situacao, vez } = eu;
	const saiu = situacao === "SAIU";
	const eliminado = situacao === "ELIMINADO";
	const arte = cn("sombra", saiu && "opacity-60");
	return (
		<section
			aria-label="Seu lugar"
			className="cartao relative mx-auto mt-auto w-full max-w-xl leading-none"
		>
			<Moldura
				nome="couro"
				espaco={null}
				className="cartao-couro sombra-grande @container"
			>
				<div className="flex items-center gap-3 [--sombra:var(--color-madeira-sombra)]">
					<Medalhao
						apelido={apelido}
						cor={cor}
						vez={vez}
						eliminado={eliminado}
						className={arte}
					/>
					{eliminado ? (
						<span className="sr-only">eliminado</span>
					) : (
						<div
							data-valores
							className={cn(
								"cartao-valores flex min-w-0 flex-1 items-end tabular-nums",
								saiu && "text-marfim-sombra",
							)}
						>
							<Valor
								icone={
									<Sprite nome="bolsa-saldo" caixa={10} className={arte} />
								}
								rotulo="saldo"
								className={saiu ? "" : "text-ouro-claro"}
							>
								{dinheiro(saldo)}
							</Valor>
							<Valor
								icone={
									<Sprite nome="aposta" cor={cor} caixa={10} className={arte} />
								}
								rotulo="aposta"
							>
								{saiu ? "saiu" : dinheiro(aposta)}
							</Valor>
						</div>
					)}
				</div>
			</Moldura>
			<div className="sobre-couro absolute inset-x-0 top-0 flex items-center justify-between gap-3 px-(--e-borda)">
				<Placa className="gap-1 text-madeira text-nome">
					{lider && (
						<Sprite
							nome="chave-lider"
							caixa={10}
							rotulo="líder"
							className="sombra"
						/>
					)}
					<span className="truncate">{apelido}</span>
				</Placa>
				{/* O tempo do turno fica sempre no mesmo lugar, na vez de todos. */}
				{vez ? (
					<Placa cor="vermelha" className="shrink-0 gap-1.5 text-nome">
						<Sprite nome="seta-vez-pequena" caixa={8} className="sombra" />
						<span>{turno === "pausado" ? "vez pausada" : "sua vez"}</span>
						{/* Já tem a seta, e o seu nome precisa do espaço. */}
						<Contador comIcone={false} />
					</Placa>
				) : (
					turno && (
						<Placa cor="cinza" className="shrink-0 text-nome">
							{turno === "pausado" ? "turno pausado" : <Contador />}
						</Placa>
					)
				)}
			</div>
		</section>
	);
}

/** Um número do seu cartão, com o ícone e o rótulo em cima. */
function Valor({
	icone,
	rotulo,
	className = "",
	children,
}: {
	icone: ReactNode;
	rotulo: string;
	className?: string;
	children: ReactNode;
}) {
	return (
		<span className="cartao-valor">
			<span className="flex items-center gap-1 text-corpo">
				{icone}
				<span className="cartao-rotulo">{rotulo}</span>
			</span>
			<span className={`cartao-numero ${className}`}>{children}</span>
		</span>
	);
}
