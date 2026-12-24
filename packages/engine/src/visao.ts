import type { Configuracao } from "./configuracao.ts";
import type { CorFicha } from "./cores.ts";
import type { Estado, Fase, IdJogador, Mesa } from "./estado.ts";
import { maiorApostaDa, poteDa } from "./mesa.ts";

export type VisaoLugar = {
	id: IdJogador;
	saldo: number;
	/** O total apostado na fase de apostas, sem o ante (APO-12). */
	aposta: number;
	/** SAIU: não está mais na rodada atual. */
	situacao: "ATIVO" | "SAIU";
};

export type VisaoMesa = {
	/** O número da rodada na partida, a partir de 1. */
	rodada: number;
	/** Na ordem sorteada, em que todos se sentam (ORD-01). */
	lugares: VisaoLugar[];
	/** A ordem de ação desta rodada: o primeiro age primeiro (ORD-03). */
	ordem: IdJogador[];
	pote: number;
	/** De quem é a vez nas apostas; null fora delas. */
	vez: IdJogador | null;
	/** O máximo da aposta de cada um nesta rodada (APO-07). */
	teto: number;
	maiorAposta: number;
};

export type VisaoJogador = {
	idSala: string;
	versao: number;
	fase: Fase;
	/** O id de quem recebe a visão, ou null para quem ainda não tem assento. */
	eu: IdJogador | null;
	idLider: IdJogador | null;
	jogadores: { id: IdJogador; apelido: string; cor: CorFicha }[];
	configuracao: Configuracao;
	/** Null no lobby e, durante a partida, para quem não tem assento (SALA-07). */
	mesa: VisaoMesa | null;
};

/**
 * O que cada jogador pode ver do estado (ARQ-07). No lobby não há nada
 * secreto: todos veem os apelidos, as cores de ficha, o líder e a
 * configuração. Durante a partida, quem não tem assento não vê a mesa nem
 * quem está nela: só a fase (SALA-07).
 */
export function visaoDoJogador(
	estado: Estado,
	idJogador: IdJogador | null,
): VisaoJogador {
	const sentado =
		idJogador !== null &&
		estado.jogadores.some((jogador) => jogador.id === idJogador);
	const visivel = sentado || estado.fase === "LOBBY";
	return {
		idSala: estado.idSala,
		versao: estado.versao,
		fase: estado.fase,
		eu: sentado ? idJogador : null,
		idLider: visivel ? estado.idLider : null,
		jogadores: visivel
			? estado.jogadores.map(({ id, apelido, cor }) => ({ id, apelido, cor }))
			: [],
		configuracao: estado.configuracao,
		mesa: visivel && estado.mesa !== null ? visaoDaMesa(estado.mesa) : null,
	};
}

function visaoDaMesa({ lugares, rodada }: Mesa): VisaoMesa {
	return {
		rodada: rodada.numero,
		lugares: lugares.map(({ id, saldo }) => {
			const participante = rodada.participantes.find((p) => p.id === id);
			return {
				id,
				saldo,
				aposta: participante?.aposta ?? 0,
				situacao: participante?.saiu === false ? "ATIVO" : "SAIU",
			};
		}),
		ordem: rodada.participantes.map(({ id }) => id),
		pote: poteDa(rodada),
		vez: rodada.vez,
		teto: rodada.teto,
		maiorAposta: maiorApostaDa(rodada),
	};
}
