import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { useState } from "react";
import {
	CartaDeAprimoramento,
	IconeDoAprimoramento,
} from "../pecas/Aprimoramento.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import {
	aprimoramentoDe,
	oQueComprei,
	situacaoDaMinhaCompra,
} from "./compras.ts";
import { useLidoNoAparelho } from "./lido.ts";

type DaMesa = { visao: VisaoJogador; mesa: VisaoMesa };

/**
 * O que você comprou nesta rodada (APR-09), num botão do canto de cima, à
 * esquerda. Ele não diz o quê: quem se senta ao lado pode ver a tela.
 */
export function MinhaCompra({ visao, mesa }: DaMesa) {
	const [aberto, setAberto] = useState(false);
	const { minhaCompra } = mesa;
	const fechar = () => setAberto(false);
	const comprado = aprimoramentoDe(minhaCompra?.aprimoramento ?? "");
	if (minhaCompra === null || comprado === undefined) {
		return null;
	}
	return (
		<>
			<Botao
				cor="cinza"
				aria-label="Sua compra"
				className="flex min-w-11 items-center justify-center"
				onClick={() => setAberto(true)}
			>
				<Sprite nome="recibo" caixa={10} className="sombra" />
			</Botao>
			{aberto && (
				<Dialogo titulo="Sua compra" aoFechar={fechar}>
					<p className="text-balance text-center">{oQueComprei(visao, mesa)}</p>
					<CartaDeAprimoramento
						aprimoramento={comprado}
						valorMinimo={visao.configuracao.valorMinimo}
					/>
					<p className="text-balance text-center text-legenda text-marfim-sombra">
						{situacaoDaMinhaCompra(visao, mesa)}
					</p>
					<Botao cor="cinza" onClick={fechar}>
						Fechar
					</Botao>
				</Dialogo>
			)}
		</>
	);
}

/**
 * APR-10: o aviso de que um aprimoramento impede você de aumentar. Abre
 * sozinho quando as apostas começam, uma vez por rodada em cada aparelho, e
 * depois pelos botões travados.
 */
export function AvisoDoBloqueio({ visao, mesa }: DaMesa) {
	const { lido, marcar } = useLidoNoAparelho(
		`pixel-pot:bloqueio-lido:${visao.idSala}`,
		`${mesa.partida}.${mesa.rodada}`,
	);
	// Quem já saiu da rodada continua bloqueado, mas não tem mais o que fazer.
	const joga =
		mesa.lugares.find(({ id }) => id === visao.eu)?.situacao === "ATIVO";
	return (
		mesa.aumentoBloqueado &&
		joga &&
		!lido && <AumentoBloqueado aoFechar={marcar} />
	);
}

export function AumentoBloqueado({ aoFechar }: { aoFechar: () => void }) {
	return (
		<Dialogo titulo="Aumento bloqueado" aoFechar={aoFechar}>
			<div className="flex flex-col items-center gap-3 text-balance text-center">
				<IconeDoAprimoramento id="cadeado" className="sombra" />
				<p>
					Um aprimoramento atingiu você: nesta rodada, você só pode passar,
					cobrir ou sair.
				</p>
				<p>Dá para cobrir qualquer aposta, até o máximo.</p>
				<p className="text-legenda text-marfim-sombra">
					Por enquanto, só você sabe. Quem comprou aparece quando as apostas
					fecharem.
				</p>
			</div>
			<Botao cor="azul" onClick={aoFechar}>
				Entendi
			</Botao>
		</Dialogo>
	);
}
