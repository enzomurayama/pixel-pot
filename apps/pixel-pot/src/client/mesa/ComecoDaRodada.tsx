import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { useState } from "react";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { guardarNoAparelho, lerDoAparelho } from "../sala/aparelho.ts";
import { Valor } from "./pedidos.tsx";
import { Resultado } from "./Resultado.tsx";
import { lembreteDasCartas, saldoComOAnte } from "./resultado.ts";

/**
 * Se o começo desta rodada ainda não foi lido neste aparelho, e como fechá-lo.
 * O aparelho guarda a última lida: quem recarrega a página não a vê de novo, e
 * quem ficou fora no começo da rodada a vê ao voltar.
 */
export function useComecoDaRodada(
	{ idSala }: VisaoJogador,
	{ partida, rodada }: VisaoMesa,
): { aberto: boolean; fechar: () => void } {
	const chave = `pixel-pot:rodada-lida:${idSala}`;
	const atual = `${partida}.${rodada}`;
	const [lida, setLida] = useState(() => lerDoAparelho(chave));
	return {
		aberto: lida !== atual,
		fechar: () => {
			guardarNoAparelho(chave, atual);
			setLida(atual);
		},
	};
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
				{(visao.fase === "COMPRAS" || visao.fase === "APOSTAS") && (
					<p className="text-ouro-claro">{lembreteDasCartas(rodada)}</p>
				)}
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
