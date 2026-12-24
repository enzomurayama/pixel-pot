import type { IdJogador, VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { cn } from "@/lib/utils.ts";
import { dinheiro } from "../dinheiro.ts";
import { Medalhao } from "../pecas/Medalhao.tsx";
import { jogadorDe } from "./resultado.ts";

export type LinhaDeSaldo = {
	id: IdJogador;
	valor: number;
	/** Saiu da partida: o nome riscado e o medalhão cinza. */
	eliminado: boolean;
};

/** Um valor por jogador, em colunas: num modal e no fim da partida. */
export function ListaDeSaldos({
	visao,
	mesa,
	rotulo,
	linhas,
	sinal = "",
	className,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	/** O que os valores são, para o leitor de tela. */
	rotulo: string;
	linhas: readonly LinhaDeSaldo[];
	/** Antes de cada valor: "+" para o que alguém recebe. */
	sinal?: string;
	className?: string;
}) {
	return (
		<ul
			aria-label={rotulo}
			className={cn(
				"grid grid-cols-2 gap-x-3 gap-y-2 text-left leading-none deitado:grid-cols-3",
				className,
			)}
		>
			{linhas.map(({ id, valor, eliminado }) => {
				const jogador = jogadorDe(visao, mesa, id);
				return (
					jogador && (
						<li key={id} className="flex min-w-0 items-center gap-2">
							<Medalhao
								apelido={jogador.apelido}
								cor={jogador.cor}
								eliminado={eliminado}
								pequeno
								className="sombra"
							/>
							<span className="flex min-w-0 flex-col gap-1">
								<NomeRiscavel riscado={eliminado} className="text-legenda">
									{jogador.apelido}
								</NomeRiscavel>
								<span
									className={cn(
										"tabular-nums",
										eliminado ? "text-marfim-sombra" : "text-ouro-claro",
									)}
								>
									{sinal}
									{dinheiro(valor)}
								</span>
							</span>
						</li>
					)
				);
			})}
		</ul>
	);
}

/**
 * Um apelido que se corta se não couber e, riscado, é o de quem foi eliminado:
 * a palavra não aparece, mas o leitor de tela a ouve (guia visual, seção 8).
 */
export function NomeRiscavel({
	riscado,
	falado = "",
	className,
	children,
}: {
	riscado: boolean;
	/** O que o leitor de tela diz depois do nome. */
	falado?: string;
	className?: string;
	children: string;
}) {
	return (
		// O risco fica fora do corte das reticências, para passar do nome.
		<span
			className={cn(
				"flex min-w-0",
				riscado && "riscado text-marfim-sombra",
				className,
			)}
		>
			{/* Relativo, para o texto escondido se cortar com o nome. */}
			<span className="relative min-w-0 truncate">
				{children}
				<span className="sr-only">
					{riscado && ", eliminado"}
					{falado}
				</span>
			</span>
		</span>
	);
}
