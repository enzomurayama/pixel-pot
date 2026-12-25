import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { useState } from "react";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Valor } from "./pedidos.tsx";
import { Resultado } from "./Resultado.tsx";
import { lembreteDasCartas, saldoComOAnte } from "./resultado.ts";

/**
 * Se o começo desta rodada ainda não foi lido, e como fechá-lo. Quem abre a
 * página no meio de uma rodada só o vê enquanto ninguém agiu nela.
 */
export function useComecoDaRodada(
	{ rodada }: VisaoMesa,
	noInicio: boolean,
): { aberto: boolean; fechar: () => void } {
	const aoChegar = noInicio ? rodada - 1 : rodada;
	const [lida, setLida] = useState(aoChegar);
	// As rodadas recomeçam do 1 numa partida nova, que pode ter começado com
	// este aparelho desconectado.
	if (rodada < lida) {
		setLida(aoChegar);
	}
	return { aberto: rodada > lida, fechar: () => setLida(rodada) };
}

/**
 * O que aconteceu sem ninguém tocar em nada, num modal, porque ninguém olha
 * para o celular durante a rodada real: como acabou a rodada anterior, o
 * lembrete das cartas (VEN-05) e o ante, que sai sozinho do saldo (APO-11).
 */
export function ComecoDaRodada({
	visao,
	mesa,
	aoFechar,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	aoFechar: () => void;
}) {
	const { rodada, ultimaRodada } = mesa;
	return (
		<Dialogo
			titulo={
				ultimaRodada === null
					? "Começou a partida"
					: `Fim da rodada ${ultimaRodada.numero}`
			}
			aoFechar={aoFechar}
		>
			<div className="flex flex-col gap-3 text-balance text-center">
				{ultimaRodada && (
					<Resultado visao={visao} mesa={mesa} resultado={ultimaRodada} />
				)}
				<p className="text-ouro-claro">{lembreteDasCartas(rodada)}</p>
				<Ante visao={visao} mesa={mesa} />
			</div>
			<Botao cor="azul" onClick={aoFechar}>
				Continuar
			</Botao>
		</Dialogo>
	);
}

/** Quanto cada um pôs de ante e, de quem lê, o saldo antes e depois. */
function Ante({ visao, mesa }: { visao: VisaoJogador; mesa: VisaoMesa }) {
	const { valorMinimo } = visao.configuracao;
	const saldo = saldoComOAnte(visao, mesa);
	return (
		<div>
			<p>
				Ante: cada um pôs <Valor>{valorMinimo}</Valor> no pote.
			</p>
			{saldo && (
				<p>
					Seu saldo foi de <Valor>{saldo.antes}</Valor> para{" "}
					<Valor>{saldo.depois}</Valor>.
				</p>
			)}
		</div>
	);
}
