import type { Configuracao } from "./configuracao.ts";
import type { CorFicha } from "./cores.ts";
import type { Estado, Fase, IdJogador, Mesa } from "./estado.ts";
import { poteDa } from "./mesa.ts";

export type VisaoMesa = {
	/** O número da rodada na partida, a partir de 1. */
	rodada: number;
	/** Na ordem sorteada, em que todos se sentam (ORD-01). */
	lugares: { id: IdJogador; saldo: number }[];
	/** A ordem de ação desta rodada: o primeiro age primeiro (ORD-03). */
	ordem: IdJogador[];
	pote: number;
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
		lugares: lugares.map(({ id, saldo }) => ({ id, saldo })),
		ordem: rodada.participantes.map(({ id }) => id),
		pote: poteDa(rodada),
	};
}
