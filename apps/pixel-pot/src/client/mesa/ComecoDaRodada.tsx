import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo, Rolagem } from "../pecas/Dialogo.tsx";
import { useLidoNoAparelho } from "./lido.ts";
import { Valor } from "./pedidos.tsx";
import { Resultado } from "./Resultado.tsx";
import { lembreteDasCartas, saldoComOAnte } from "./resultado.ts";

/** Se o começo desta rodada ainda não foi lido neste aparelho, e como fechá-lo. */
export function useComecoDaRodada(
	{ idSala }: VisaoJogador,
	{ partida, rodada }: VisaoMesa,
): { aberto: boolean; fechar: () => void } {
	const { lido, marcar } = useLidoNoAparelho(
		`pixel-pot:rodada-lida:${idSala}`,
		`${partida}.${rodada}`,
	);
	return { aberto: !lido, fechar: marcar };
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
			<Rolagem
				rotulo="O que aconteceu"
				className="flex max-h-[calc(100dvh-var(--spacing)*44)] flex-col gap-3 text-balance text-center deitado:max-h-[calc(100dvh-var(--spacing)*36)]"
			>
				{ultimaRodada && (
					<Resultado visao={visao} mesa={mesa} resultado={ultimaRodada} />
				)}
				{(visao.fase === "COMPRAS" || visao.fase === "APOSTAS") && (
					<p className="text-ouro-claro">{lembreteDasCartas(rodada)}</p>
				)}
				<Ante visao={visao} mesa={mesa} />
			</Rolagem>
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
