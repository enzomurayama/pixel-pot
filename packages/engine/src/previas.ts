import type { Configuracao } from "./configuracao.ts";
import type { IdJogador } from "./estado.ts";
import type { VisaoJogador } from "./visao.ts";

/*
 * As pré-visualizações do modal de confirmação (CONF-03): funções puras
 * sobre a visão, que é tudo o que o cliente tem. Só mostram; quem decide é
 * o servidor (ARQ-02).
 */

export type SaldoPrevisto = { id: IdJogador; saldo: number };

/** O saldo de cada um depois de começar o jogo, já com o ante pago (APO-11). */
export function previaComecarJogo(
	visao: Pick<VisaoJogador, "jogadores">,
	{ saldoInicial, valorMinimo }: Configuracao,
): SaldoPrevisto[] {
	return visao.jogadores.map(({ id }) => ({
		id,
		saldo: saldoInicial - valorMinimo,
	}));
}
