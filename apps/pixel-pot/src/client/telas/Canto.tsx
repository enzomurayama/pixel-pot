import type { VisaoJogador } from "@pixel-pot/engine";
import { useState } from "react";
import { cn } from "@/lib/utils.ts";
import { Botao } from "../pecas/Botao.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { Confirmacao, type Pedido } from "./Confirmacao.tsx";
import { ControlesDoLider } from "./ControlesDoLider.tsx";
import { pedidoDeSairDaSala } from "./controles.tsx";

type Props = { visao: VisaoJogador; bloqueado: boolean; className?: string };

/**
 * O canto de cima, à direita, o mesmo em todas as telas da sala: a chave do
 * líder, com a saída da sala dentro, ou a porta, direto, para os outros e para
 * o líder sozinho na sala. Um visitante não tem nada ali.
 */
export function Canto(props: Props) {
	const { eu, idLider, jogadores } = props.visao;
	if (eu === null) {
		return null;
	}
	return eu === idLider && jogadores.length > 1 ? (
		<ControlesDoLider {...props} />
	) : (
		<Porta {...props} />
	);
}

/** SALA-16: sair da sala, a qualquer momento. */
function Porta({ visao, bloqueado, className }: Props) {
	const [pedido, setPedido] = useState<Pedido | null>(null);
	return (
		<>
			<Botao
				cor="cinza"
				aria-label="Sair da sala"
				onClick={() => setPedido(pedidoDeSairDaSala(visao))}
				className={cn("flex min-w-11 items-center justify-center", className)}
			>
				<Sprite nome="porta" caixa={10} className="sombra" />
			</Botao>
			{pedido !== null && (
				<Confirmacao
					pedido={pedido}
					bloqueado={bloqueado}
					aoFechar={() => setPedido(null)}
				/>
			)}
		</>
	);
}
