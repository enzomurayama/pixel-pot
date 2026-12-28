import type {
	ResultadoRodada,
	VisaoJogador,
	VisaoMesa,
} from "@pixel-pot/engine";
import { ListaDeCompras, PagosPelosEfeitos } from "./Efeitos.tsx";
import { quemFicouSemSaldo } from "./historico.ts";
import { ListaDeSaldos } from "./ListaDeSaldos.tsx";
import { comoAcabou } from "./resultado.ts";
import { Vitoria } from "./Vitoria.tsx";

/** Como a rodada acabou, quanto cada um recebeu e quem saiu da partida. */
export function Resultado({
	visao,
	mesa,
	resultado,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	resultado: ResultadoRodada;
}) {
	const { tipo, recebidos, eliminados, compras } = resultado;
	return (
		<>
			{tipo === "ANULADA" ? (
				<p>{comoAcabou(visao, mesa, resultado)}</p>
			) : (
				<Vitoria>{comoAcabou(visao, mesa, resultado)}</Vitoria>
			)}
			{recebidos.length > 1 && (
				<ListaDeSaldos
					visao={visao}
					mesa={mesa}
					rotulo="Quanto cada um recebeu"
					sinal="+"
					linhas={recebidos.map(({ id, valor }) => ({
						id,
						valor,
						eliminado: false,
					}))}
				/>
			)}
			<PagosPelosEfeitos visao={visao} mesa={mesa} pagamentos={resultado} />
			{/* APR-11: também se a rodada acabou antes da revelação. */}
			{compras.length > 0 && (
				<ListaDeCompras
					visao={visao}
					mesa={mesa}
					rotulo="Compras da rodada"
					compras={compras}
				/>
			)}
			{eliminados.length > 0 && (
				<p>{quemFicouSemSaldo(visao, mesa, resultado)}</p>
			)}
		</>
	);
}
