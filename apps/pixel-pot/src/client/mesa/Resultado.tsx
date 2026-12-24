import type {
	ResultadoRodada,
	VisaoJogador,
	VisaoMesa,
} from "@pixel-pot/engine";
import { useState } from "react";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { ListaDeSaldos } from "./ListaDeSaldos.tsx";
import { comoAcabou, frase, lembreteDasCartas, nomes } from "./resultado.ts";

/**
 * O resultado da rodada que acabou, num modal, porque ninguém olha para o
 * celular durante a rodada real. Devolve o resultado ainda não lido e como
 * fechá-lo. Quem abre a página no meio de uma rodada só o vê enquanto ninguém
 * agiu nela.
 */
export function useResultado(
	{ ultimaRodada }: VisaoMesa,
	noInicio: boolean,
): { resultado: ResultadoRodada | null; fechar: () => void } {
	const numero = ultimaRodada?.numero ?? 0;
	const [lido, setLido] = useState(noInicio ? 0 : numero);
	// As rodadas recomeçam do 1 numa partida nova, que pode ter começado com
	// este aparelho desconectado.
	if (numero < lido) {
		setLido(noInicio ? 0 : numero);
	}
	return {
		resultado: numero > lido ? ultimaRodada : null,
		fechar: () => setLido(numero),
	};
}

/**
 * Como a rodada acabou, quanto cada um recebeu e quem saiu da partida. A
 * rodada seguinte já começou: o lembrete das cartas (VEN-05) vem aqui.
 */
export function Resultado({
	visao,
	mesa,
	resultado,
	aoFechar,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	resultado: ResultadoRodada;
	aoFechar: () => void;
}) {
	const { numero, recebidos, eliminados } = resultado;
	return (
		<Dialogo titulo={`Fim da rodada ${numero}`} aoFechar={aoFechar}>
			<div className="flex flex-col gap-3 text-balance text-center">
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
				{eliminados.length > 0 && (
					<p>
						{frase(nomes(visao, mesa, eliminados))}{" "}
						{eliminados.length > 1 ? "ficaram" : "ficou"} com menos que o valor
						mínimo: fora da partida.
					</p>
				)}
				<p className="text-ouro-claro">{lembreteDasCartas(mesa.rodada)}</p>
			</div>
			<Botao cor="azul" onClick={aoFechar}>
				Continuar
			</Botao>
		</Dialogo>
	);
}
