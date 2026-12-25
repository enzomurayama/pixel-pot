import type {
	ResultadoRodada,
	VisaoJogador,
	VisaoMesa,
} from "@pixel-pot/engine";
import { ListaDeCompras, PagosPelosEfeitos } from "./Efeitos.tsx";
import { ListaDeSaldos } from "./ListaDeSaldos.tsx";
import { comoAcabou, frase, nomes } from "./resultado.ts";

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
	const { recebidos, eliminados, compras } = resultado;
	return (
		<>
			<p>{comoAcabou(visao, mesa, resultado)}</p>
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
				<p>
					{frase(nomes(visao, mesa, eliminados))}{" "}
					{eliminados.length > 1 ? "ficaram" : "ficou"} com menos que o valor
					mínimo: fora da partida.
				</p>
			)}
		</>
	);
}
