import type { IdJogador, VisaoJogador } from "@pixel-pot/engine";
import { useState } from "react";
import { cn } from "@/lib/utils.ts";
import { BotaoDoJogador } from "../mesa/BotaoDoJogador.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Medalhao } from "../pecas/Medalhao.tsx";
import { Offline } from "../pecas/Offline.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { caminhoDoAssento } from "../rotas.ts";
import { useSala } from "../sala/loja.ts";
import { CampoDeLink } from "./CampoDeLink.tsx";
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
	const { jogadores } = visao;
	const reatribuido = useSala(({ codigoDoAssento }) => codigoDoAssento);
	const eliminado = (id: IdJogador) =>
		visao.mesa?.lugares.find((lugar) => lugar.id === id)?.situacao ===
		"ELIMINADO";
	// A sala continua mudando com a lista aberta: quem saiu dela volta à lista.
	const escolhido =
		aberto?.tipo === "acoes"
			? jogadores.find(({ id }) => id === aberto.id)
			: undefined;

	return (
		<>
			<Botao
				cor="cinza"
				aria-label="Controles do líder"
				onClick={() => setAberto({ tipo: "jogadores" })}
				className={cn(
					"botao-icone flex min-w-11 items-center justify-center",
					className,
				)}
			>
				<Sprite nome="chave-lider-grande" className="sombra" />
			</Botao>
			{aberto !== null && aberto.tipo !== "pedido" && (
				<Dialogo titulo="Controles do líder" aoFechar={fechar}>
					{escolhido === undefined ? (
						<>
							<p className="text-center">Escolha um jogador.</p>
							<div className="grid grid-cols-2 gap-x-2 deitado:grid-cols-4">
								{jogadores.map((jogador) => (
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
									apelido={escolhido.apelido}
									cor={escolhido.cor}
									eliminado={eliminado(escolhido.id)}
									className="sombra"
								/>
								<span className="truncate">{escolhido.apelido}</span>
							</p>
							{!escolhido.conectado && (
								<p className="text-balance text-center">
									{escolhido.apelido} está offline. A liderança só passa a quem
									está conectado.
								</p>
							)}
							<div className="grid gap-x-3 deitado:grid-cols-[auto_auto]">
								{controlesSobre(visao, escolhido).map(
									({ rotulo, cor, pedido }) => (
										<Botao
											key={rotulo}
											cor={cor}
											onClick={() =>
												setAberto({ tipo: "pedido", pedido: pedido() })
											}
										>
											{rotulo}
										</Botao>
									),
								)}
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
			{aberto === null && reatribuido !== null && (
				<LinkDoAssento visao={visao} {...reatribuido} />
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

/** SALA-09: o link que o servidor gerou, para o líder mandar ao jogador. */
function LinkDoAssento({
	visao,
	jogador,
	codigo,
}: {
	visao: VisaoJogador;
	jogador: IdJogador;
	codigo: string;
}) {
	const dono = visao.jogadores.find(({ id }) => id === jogador);
	const fechar = () => useSala.setState({ codigoDoAssento: null });
	if (dono === undefined) {
		return null;
	}
	const link = `${location.origin}${caminhoDoAssento(visao.idSala, codigo)}`;
	return (
		<Dialogo titulo="Link do assento" aoFechar={fechar}>
			<p className="text-balance text-center">
				{jogador === visao.eu
					? "Abra este link só no seu outro aparelho."
					: `Mande este link só para ${dono.apelido}.`}{" "}
				Ele vale uma vez: quem o abrir primeiro fica com o assento.
			</p>
			<CampoDeLink
				rotulo={`Link do assento de ${dono.apelido}`}
				link={link}
				compartilhar={`O seu assento na sala do Pixel Pot, ${dono.apelido}. O link vale uma vez só.`}
			/>
			<Botao cor="cinza" onClick={fechar}>
				Fechar
			</Botao>
		</Dialogo>
	);
}
