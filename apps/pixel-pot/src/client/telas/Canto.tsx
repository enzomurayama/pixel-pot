import type { VisaoJogador } from "@pixel-pot/engine";
import { useState } from "react";
import { cn } from "@/lib/utils.ts";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { BotaoDoSom } from "./BotaoDoSom.tsx";
import { Confirmacao, type Pedido } from "./Confirmacao.tsx";
import { ControlesDoLider } from "./ControlesDoLider.tsx";
import { pedidoDeAssumirLideranca, pedidoDeSairDaSala } from "./controles.tsx";

type Props = { visao: VisaoJogador; bloqueado: boolean };

/**
 * O canto de cima, à direita, o mesmo em todas as telas da sala: o botão do som
 * e a chave do líder, com a saída da sala dentro, ou a porta, direto, para os
 * outros. Com o líder offline há 2 min, a porta dos outros dá lugar à chave,
 * para assumir a liderança (LID-02). Um visitante não tem nada ali.
 */
export function Canto(props: Props & { className?: string }) {
	const { className, ...resto } = props;
	const { eu, idLider } = props.visao;
	if (eu === null) {
		return null;
	}
	return (
		<div className={cn("flex gap-1 md:gap-2", className)}>
			<BotaoDoSom />
			{eu === idLider ? (
				<ControlesDoLider {...resto} />
			) : (
				<PortaOuChave {...resto} />
			)}
		</div>
	);
}

/**
 * SALA-16 e LID-02. O modal aberto é um pedido guardado: se o líder volta, só o
 * botão muda, e o servidor recusa quem confirmar (CONF-04).
 */
function PortaOuChave({ visao, bloqueado }: Props) {
	const [aberto, setAberto] = useState<"lideranca" | Pedido | null>(null);
	const { podeAssumirLideranca: livre, jogadores, idLider } = visao;
	const lider = jogadores.find(({ id }) => id === idLider)?.apelido;
	const fechar = () => setAberto(null);
	const sair = () => setAberto(pedidoDeSairDaSala(visao));
	return (
		<>
			<Botao
				cor={livre ? "azul" : "cinza"}
				aria-label={livre ? "Assumir a liderança" : "Sair da sala"}
				onClick={livre ? () => setAberto("lideranca") : sair}
				className="botao-icone flex min-w-11 items-center justify-center"
			>
				<Sprite
					nome={livre ? "chave-lider-grande" : "porta"}
					className="sombra"
				/>
			</Botao>
			{aberto === "lideranca" && (
				<Dialogo titulo="Liderança" aoFechar={fechar}>
					<p className="text-balance text-center">
						{livre
							? `${lider} está offline há mais de 2 minutos.`
							: `${lider} está na liderança.`}
					</p>
					{livre && (
						<Botao
							cor="azul"
							onClick={() => setAberto(pedidoDeAssumirLideranca(visao))}
						>
							Assumir a liderança
						</Botao>
					)}
					<Botao cor="vermelho" onClick={sair}>
						Sair da sala
					</Botao>
					<Botao cor="cinza" onClick={fechar}>
						Fechar
					</Botao>
				</Dialogo>
			)}
			{aberto !== null && aberto !== "lideranca" && (
				<Confirmacao pedido={aberto} bloqueado={bloqueado} aoFechar={fechar} />
			)}
		</>
	);
}
