import type { Comando, Contexto } from "./comandos.ts";
import type { CodigoErro } from "./erros.ts";
import type { Estado } from "./estado.ts";
import { devolucoesDa, liquidar, pagarPote } from "./liquidacao.ts";
import { ativosDa, emRodada } from "./mesa.ts";
import { comprasDaRodada } from "./resolucao.ts";

type ComandoDaRodadaReal = Extract<
	Comando,
	{ tipo: "INICIAR_RODADA_REAL" | "DECLARAR_VENCEDORES" | "ANULAR_RODADA" }
>;

/**
 * Os controles do líder em volta da rodada real, com o baralho (VEN-01). O
 * que vale é a liderança, não se ele está na rodada: o líder que saiu ou foi
 * eliminado continua controlando a mesa (LID-01).
 */
export function controlarRodadaReal(
	estado: Estado,
	comando: ComandoDaRodadaReal,
	{ agora }: Contexto,
): Estado | CodigoErro {
	if (comando.idJogador !== estado.idLider) {
		return "SO_O_LIDER";
	}
	const fase =
		comando.tipo === "INICIAR_RODADA_REAL"
			? "AGUARDANDO_RODADA_REAL"
			: "RODADA_REAL";
	if (estado.fase !== fase || !emRodada(estado)) {
		return "FORA_DA_FASE";
	}
	const { rodada } = estado.mesa;
	switch (comando.tipo) {
		case "INICIAR_RODADA_REAL":
			return {
				...estado,
				fase: "RODADA_REAL",
				mesa: {
					...estado.mesa,
					rodada: {
						...rodada,
						// APR-15: os efeitos físicos já foram cumpridos, e quem sair daqui
						// em diante não os muda mais.
						compras: rodada.compras && {
							...rodada.compras,
							resolvidas: comprasDaRodada(estado),
						},
					},
				},
			};
		case "DECLARAR_VENCEDORES": {
			// VEN-03: só quem continua na rodada pode vencer, uma vez cada um.
			const { vencedores } = comando;
			const ativos = ativosDa(rodada).map(({ id }) => id);
			const validos =
				vencedores.length > 0 &&
				new Set(vencedores).size === vencedores.length &&
				vencedores.every((id) => ativos.includes(id));
			return validos
				? pagarPote(
						estado,
						vencedores.length === 1 ? "VITORIA" : "EMPATE",
						vencedores,
						agora,
					)
				: "VENCEDOR_INVALIDO";
		}
		case "ANULAR_RODADA":
			return liquidar(estado, "ANULADA", devolucoesDa(estado), agora);
	}
}
