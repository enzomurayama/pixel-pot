import type { IdJogador, VisaoJogador } from "@pixel-pot/engine";
import { useState } from "react";
import { cn } from "@/lib/utils.ts";
import { BotaoDoJogador } from "../mesa/BotaoDoJogador.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Medalhao } from "../pecas/Medalhao.tsx";
import { Offline } from "../pecas/Offline.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { Confirmacao, type Pedido } from "./Confirmacao.tsx";
import { controlesSobre, pedidoDeSairDaSala } from "./controles.tsx";

type Aberto =
	| { tipo: "jogadores" }
	| { tipo: "acoes"; id: IdJogador }
	| { tipo: "pedido"; pedido: Pedido };

/**
 * Os controles do líder sobre os jogadores: a chave abre a lista, o jogador
 * escolhido mostra o que dá para fazer com ele agora, e cada ação passa pelo
 * modal (CONF-02). Valem também para o líder eliminado (LID-01). A saída da
 * própria sala fica junto (SALA-16).
 */
export function ControlesDoLider({
	visao,
	bloqueado,
	className,
}: {
	visao: VisaoJogador;
	bloqueado: boolean;
	className?: string;
}) {
	const [aberto, setAberto] = useState<Aberto | null>(null);
	const fechar = () => setAberto(null);
	const jogadores = visao.jogadores.flatMap((jogador) => {
		const controles = controlesSobre(visao, jogador);
		return controles.length > 0 ? [{ jogador, controles }] : [];
	});
	const eliminado = (id: IdJogador) =>
		visao.mesa?.lugares.find((lugar) => lugar.id === id)?.situacao ===
		"ELIMINADO";
	// A sala continua mudando com a lista aberta: quem saiu dela volta à lista.
	const escolhido =
		aberto?.tipo === "acoes"
			? jogadores.find(({ jogador }) => jogador.id === aberto.id)
			: undefined;

	return (
		<>
			<Botao
				cor="cinza"
				aria-label="Controles do líder"
				onClick={() => setAberto({ tipo: "jogadores" })}
				className={cn("flex min-w-11 items-center justify-center", className)}
			>
				<Sprite nome="chave-lider" caixa={10} className="sombra" />
			</Botao>
			{aberto !== null && aberto.tipo !== "pedido" && (
				<Dialogo titulo="Controles do líder" aoFechar={fechar}>
					{escolhido === undefined ? (
						<>
							<p className="text-center">Escolha um jogador.</p>
							<div className="grid grid-cols-2 gap-x-2 deitado:grid-cols-4">
								{jogadores.map(({ jogador }) => (
									<BotaoDoJogador
										key={jogador.id}
										jogador={jogador}
										eliminado={eliminado(jogador.id)}
										cor="cinza"
										onClick={() => setAberto({ tipo: "acoes", id: jogador.id })}
									>
										{jogador.id === visao.eu && (
											<span className="text-legenda">você</span>
										)}
										{!jogador.conectado && jogador.id !== visao.eu && (
											<Offline comTexto />
										)}
									</BotaoDoJogador>
								))}
							</div>
							<Botao
								cor="vermelho"
								onClick={() =>
									setAberto({
										tipo: "pedido",
										pedido: pedidoDeSairDaSala(visao),
									})
								}
							>
								Sair da sala
							</Botao>
							<Botao cor="cinza" onClick={fechar}>
								Fechar
							</Botao>
						</>
					) : (
						<>
							<p className="texto-contorno flex min-w-0 items-center justify-center gap-2 text-ouro-claro text-titulo leading-none">
								<Medalhao
									apelido={escolhido.jogador.apelido}
									cor={escolhido.jogador.cor}
									eliminado={eliminado(escolhido.jogador.id)}
									className="sombra"
								/>
								<span className="truncate">{escolhido.jogador.apelido}</span>
							</p>
							{!escolhido.jogador.conectado && (
								<p className="text-balance text-center">
									{escolhido.jogador.apelido} está offline. A liderança só passa
									a quem está conectado.
								</p>
							)}
							<div className="grid gap-x-3 deitado:grid-cols-2">
								{escolhido.controles.map(({ rotulo, cor, pedido }) => (
									<Botao
										key={rotulo}
										cor={cor}
										onClick={() =>
											setAberto({ tipo: "pedido", pedido: pedido() })
										}
									>
										{rotulo}
									</Botao>
								))}
							</div>
							<Botao
								cor="cinza"
								onClick={() => setAberto({ tipo: "jogadores" })}
							>
								Voltar
							</Botao>
						</>
					)}
				</Dialogo>
			)}
			{aberto?.tipo === "pedido" && (
				<Confirmacao
					pedido={aberto.pedido}
					bloqueado={bloqueado}
					aoFechar={fechar}
				/>
			)}
		</>
	);
}
