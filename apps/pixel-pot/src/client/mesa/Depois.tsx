import type {
	IdJogador,
	SaldoDaLiquidacao,
	VisaoJogador,
	VisaoMesa,
} from "@pixel-pot/engine";
import { dinheiro } from "../dinheiro.ts";
import { SemContarAsCompras } from "./Efeitos.tsx";
import { ListaDeSaldos } from "./ListaDeSaldos.tsx";
import { nomes } from "./resultado.ts";

/**
 * O saldo de cada um depois da liquidação (CONF-03), e o que vem em seguida:
 * o próximo ante, já descontado, ou o fim da partida.
 */
export function Depois({
	visao,
	mesa,
	saldos,
	menos = [],
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	saldos: readonly SaldoDaLiquidacao[];
	/** Quem o modal já mostra em outro lugar. */
	menos?: readonly IdJogador[];
}) {
	const linhas = saldos.filter(
		({ id }) =>
			!menos.includes(id) &&
			mesa.lugares.some(
				(lugar) => lugar.id === id && lugar.situacao !== "ELIMINADO",
			),
	);
	const vencem = saldos.filter(({ vence }) => vence).map(({ id }) => id);
	return (
		<>
			{linhas.length > 0 && (
				<ListaDeSaldos
					visao={visao}
					mesa={mesa}
					rotulo="Saldo de cada um depois"
					className="deitado:grid-cols-4"
					linhas={linhas.map(({ id, saldo, eliminado }) => ({
						id,
						valor: saldo,
						eliminado,
					}))}
				/>
			)}
			<SemContarAsCompras visao={visao} />
			<p className="text-legenda text-marfim-sombra">
				{vencem.length > 0
					? `A partida acaba: ${nomes(visao, mesa, vencem)} ${vencem.length > 1 ? "vencem" : "vence"}.`
					: `Já com o ante da próxima rodada, ${dinheiro(visao.configuracao.valorMinimo)}.`}
			</p>
		</>
	);
}
