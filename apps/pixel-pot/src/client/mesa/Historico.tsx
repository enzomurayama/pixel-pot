import {
	efeitosACumprir,
	type RodadaDoHistorico,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { useState } from "react";
import { cn } from "@/lib/utils.ts";
import { Botao } from "../pecas/Botao.tsx";
import { Gaveta } from "../pecas/Dialogo.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { foraDaLista } from "./compras.ts";
import { ListaDeCompras, PagosPelosEfeitos } from "./Efeitos.tsx";
import {
	apostasDaRodada,
	quemEstavaNaRodada,
	quemFicouFora,
} from "./historico.ts";
import { SuaCompra } from "./MinhaCompra.tsx";
import { comoAcabou } from "./resultado.ts";

type DaMesa = { visao: VisaoJogador; mesa: VisaoMesa };

/**
 * O recibo do canto de cima, à esquerda: a gaveta com o que já aconteceu na
 * partida (ARQ-04) e, durante a rodada, o caminho para a sua compra (APR-09).
 * Ela não aparece direto na gaveta: quem se senta ao lado pode ver a tela.
 */
export function BotaoDoHistorico({
	visao,
	mesa,
	className,
}: DaMesa & { className?: string }) {
	const [aberta, setAberta] = useState(false);
	// A rodada da compra aberta: na seguinte, ela não pode mostrar a nova.
	const [rodadaDaCompra, setRodadaDaCompra] = useState<number | null>(null);
	const { historico, minhaCompra, rodada } = mesa;
	const fechar = () => setAberta(false);
	return (
		<>
			<Botao
				cor="cinza"
				aria-label="Histórico"
				className={cn(
					"botao-icone flex min-w-11 items-center justify-center",
					className,
				)}
				onClick={() => setAberta(true)}
			>
				<Sprite nome="recibo" className="sombra" />
			</Botao>
			{aberta && (
				<Gaveta
					titulo="Histórico"
					aoFechar={fechar}
					rodape={
						<>
							{minhaCompra !== null && (
								<Botao
									cor="azul"
									onClick={() => {
										fechar();
										setRodadaDaCompra(rodada);
									}}
								>
									Ver sua compra
								</Botao>
							)}
							<Botao cor="cinza" onClick={fechar}>
								Fechar
							</Botao>
						</>
					}
				>
					{historico.length === 0 ? (
						<p className="text-balance text-center">
							Nenhuma rodada acabou ainda.
						</p>
					) : (
						// A mais recente primeiro.
						historico
							.toReversed()
							.map((passada) => (
								<Rodada
									key={passada.numero}
									visao={visao}
									mesa={mesa}
									rodada={passada}
								/>
							))
					)}
				</Gaveta>
			)}
			{rodadaDaCompra === rodada && (
				<SuaCompra
					visao={visao}
					mesa={mesa}
					aoFechar={() => setRodadaDaCompra(null)}
				/>
			)}
		</>
	);
}

/** Uma rodada que acabou: o resultado, as apostas, as compras e quem saiu. */
function Rodada({
	visao,
	mesa,
	rodada,
}: DaMesa & { rodada: RodadaDoHistorico }) {
	const titulo = `Rodada ${rodada.numero}`;
	const cumpridos = efeitosACumprir(visao.configuracao, rodada.compras);
	const outras = foraDaLista(visao, rodada.compras);
	return (
		<section
			aria-label={titulo}
			className="flex flex-col gap-2 border-feltro-sombra border-b-(length:--e-borda) pb-3 text-legenda last:border-b-0 last:pb-0"
		>
			<h3 className="text-corpo text-ouro-claro leading-none">{titulo}</h3>
			<p>{comoAcabou(visao, mesa, rodada)}</p>
			<PagosPelosEfeitos visao={visao} mesa={mesa} pagamentos={rodada} />
			<p className="text-marfim-sombra">
				{apostasDaRodada(visao, mesa, rodada)}
			</p>
			{cumpridos.length > 0 && (
				<ListaDeCompras
					visao={visao}
					mesa={mesa}
					rotulo="Efeitos com as cartas"
					compras={cumpridos}
					naPartida={quemEstavaNaRodada(rodada)}
					className="deitado:grid-cols-1"
				/>
			)}
			{outras.length > 0 && (
				<ListaDeCompras
					visao={visao}
					mesa={mesa}
					rotulo="Compras"
					compras={outras}
					className="deitado:grid-cols-1"
				/>
			)}
			{quemFicouFora(visao, mesa, rodada).map((frase) => (
				<p key={frase}>{frase}</p>
			))}
		</section>
	);
}
