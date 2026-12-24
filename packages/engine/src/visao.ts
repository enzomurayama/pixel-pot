import type { CorFicha } from "./cores.ts";
import type { Estado, IdJogador } from "./estado.ts";

export type VisaoJogador = {
	idSala: string;
	versao: number;
	fase: Estado["fase"];
	/** O id de quem recebe a visão, ou null para quem ainda não tem assento. */
	eu: IdJogador | null;
	idLider: IdJogador | null;
	jogadores: { id: IdJogador; apelido: string; cor: CorFicha }[];
};

/**
 * O que cada jogador pode ver do estado (ARQ-07). No lobby não há nada
 * secreto: todos veem os apelidos, as cores de ficha e o líder.
 */
export function visaoDoJogador(
	estado: Estado,
	idJogador: IdJogador | null,
): VisaoJogador {
	const sentado =
		idJogador !== null &&
		estado.jogadores.some((jogador) => jogador.id === idJogador);
	return {
		idSala: estado.idSala,
		versao: estado.versao,
		fase: estado.fase,
		eu: sentado ? idJogador : null,
		idLider: estado.idLider,
		jogadores: estado.jogadores.map(({ id, apelido, cor }) => ({
			id,
			apelido,
			cor,
		})),
	};
}
