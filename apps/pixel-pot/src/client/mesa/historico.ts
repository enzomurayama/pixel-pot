import type {
	IdJogador,
	ResultadoRodada,
	RodadaDoHistorico,
	VisaoJogador,
	VisaoMesa,
} from "@pixel-pot/engine";
import { dinheiro } from "../dinheiro.ts";
import { frase, nomes } from "./resultado.ts";

/* O que a tela diz de uma rodada que acabou, sem a tela. */

type Quem = Pick<VisaoJogador, "jogadores" | "eu">;
type Removidos = Pick<VisaoMesa, "removidos">;

const lista = new Intl.ListFormat("pt-BR", { type: "conjunction" });

/**
 * "Apostas, além do ante de 10: Ana 40, Beto 40 e você 0 (saiu).", na ordem de
 * ação da rodada (APO-12).
 */
export function apostasDaRodada(
	visao: Quem,
	mesa: Removidos,
	{ apostas }: Pick<RodadaDoHistorico, "apostas">,
): string {
	// O ante é o valor mínimo, igual para todos (APO-11).
	const ante = dinheiro(apostas[0]?.ante ?? 0);
	if (apostas.every(({ aposta, saiu }) => aposta === 0 && !saiu)) {
		return `Ninguém apostou além do ante de ${ante}.`;
	}
	const cada = apostas.map(({ id, aposta, saiu }) =>
		// Sem quebra de linha entre o nome e o valor.
		[nomes(visao, mesa, [id]), dinheiro(aposta), ...(saiu ? ["(saiu)"] : [])]
			.join(" ")
			.replaceAll(" ", "\u00a0"),
	);
	return `Apostas, além do ante de ${ante}: ${lista.format(cada)}.`;
}

/** Quem chegou ao fim da rodada na partida, também se foi eliminado nele. */
export function quemEstavaNaRodada({
	apostas,
	eliminadosPeloLider,
	removidos,
}: Pick<
	RodadaDoHistorico,
	"apostas" | "eliminadosPeloLider" | "removidos"
>): IdJogador[] {
	return apostas
		.map(({ id }) => id)
		.filter(
			(id) => !eliminadosPeloLider.includes(id) && !removidos.includes(id),
		);
}

/** ELI-01: quem não consegue pagar o próximo ante; "" se ninguém. */
export function quemFicouSemSaldo(
	visao: Quem,
	mesa: Removidos,
	{ eliminados }: Pick<ResultadoRodada, "eliminados">,
): string {
	return eliminados.length === 0
		? ""
		: `${frase(nomes(visao, mesa, eliminados))} ${
				eliminados.length > 1 ? "ficaram" : "ficou"
			} com menos que o valor mínimo: fora da partida.`;
}

/** Quem deixou a partida nesta rodada, uma frase para cada motivo. */
export function quemFicouFora(
	visao: Quem,
	mesa: Removidos,
	rodada: Pick<
		RodadaDoHistorico,
		"eliminados" | "eliminadosPeloLider" | "removidos"
	>,
): string[] {
	const { eliminadosPeloLider, removidos } = rodada;
	const saiu = removidos.length > 1 ? "saíram" : "saiu";
	return [
		quemFicouSemSaldo(visao, mesa, rodada),
		eliminadosPeloLider.length > 0
			? `Quem lidera a sala eliminou ${nomes(visao, mesa, eliminadosPeloLider)}.`
			: "",
		removidos.length > 0
			? `${frase(nomes(visao, mesa, removidos))} ${saiu} da sala.`
			: "",
	].filter((texto) => texto !== "");
}
