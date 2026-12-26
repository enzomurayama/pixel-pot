import {
	aprimoramentoDaSala,
	type IdJogador,
	type Jogador,
	precoDe,
	type ResultadoRodada,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { dinheiro } from "../dinheiro.ts";

/*
 * O que a tela diz da liquidação (VEN-02 a VEN-06, APO-09, ELI-01), sem a
 * tela. Quem lê é "você"; os outros, pelo apelido.
 */

/** Um jogador da partida, também quem o líder já tirou da sala. */
export function jogadorDe(
	visao: Pick<VisaoJogador, "jogadores">,
	mesa: Pick<VisaoMesa, "removidos">,
	id: IdJogador,
): Jogador | undefined {
	return [...visao.jogadores, ...mesa.removidos].find(
		(jogador) => jogador.id === id,
	);
}

const lista = new Intl.ListFormat("pt-BR", { type: "conjunction" });

/** "Ana, Beto e você": quem lê vem por último, em minúscula. */
export function nomes(
	visao: Pick<VisaoJogador, "jogadores" | "eu">,
	mesa: Pick<VisaoMesa, "removidos">,
	ids: readonly IdJogador[],
): string {
	const dosOutros = ids
		.filter((id) => id !== visao.eu)
		.map((id) => jogadorDe(visao, mesa, id)?.apelido ?? "alguém");
	const comigo = ids.some((id) => id === visao.eu);
	return lista.format(comigo ? [...dosOutros, "você"] : dosOutros);
}

/** Uma frase começa com maiúscula, também quando é "você" que a abre. */
export function frase(texto: string): string {
	return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Como acabou uma rodada, numa frase. */
export function comoAcabou(
	visao: Pick<VisaoJogador, "jogadores" | "eu">,
	mesa: Pick<VisaoMesa, "removidos">,
	{ tipo, recebidos }: ResultadoRodada,
): string {
	const quem = nomes(
		visao,
		mesa,
		recebidos.map(({ id }) => id),
	);
	const total = dinheiro(
		recebidos.reduce((soma, { valor }) => soma + valor, 0),
	);
	switch (tipo) {
		case "VITORIA":
			return frase(`${quem} venceu e levou ${total}.`);
		case "VITORIA_AUTOMATICA":
			return `Só ${quem} continuou na rodada e levou ${total}.`;
		case "EMPATE":
			return `Empate: ${quem} dividem ${total}.`;
		case "ANULADA":
			return "Rodada anulada: cada um recebeu de volta o que pôs no pote.";
	}
}

/**
 * O saldo de quem lê antes e depois do ante desta rodada (APO-11), ou null
 * para quem já está fora da partida e não paga. A aposta e a compra
 * contam como saldo: o aviso pode ser lido depois delas.
 */
export function saldoComOAnte(
	{ eu, configuracao }: Pick<VisaoJogador, "eu" | "configuracao">,
	{ lugares, minhaCompra }: Pick<VisaoMesa, "lugares" | "minhaCompra">,
): { antes: number; depois: number } | null {
	const lugar = lugares.find(({ id }) => id === eu);
	if (lugar === undefined || lugar.situacao === "ELIMINADO") {
		return null;
	}
	const comprado =
		minhaCompra && aprimoramentoDaSala(configuracao, minhaCompra.aprimoramento);
	const gasto = comprado ? precoDe(comprado, configuracao.valorMinimo) : 0;
	const depois = lugar.saldo + lugar.aposta + gasto;
	return { antes: depois + configuracao.valorMinimo, depois };
}

/** VEN-05: as cartas são distribuídas no começo da rodada. */
export function lembreteDasCartas(rodada: number): string {
	return `Rodada ${rodada}: distribuam as cartas`;
}
