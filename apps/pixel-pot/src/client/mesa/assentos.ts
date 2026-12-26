import type {
	CorFicha,
	IdJogador,
	VisaoJogador,
	VisaoLugar,
	VisaoMesa,
} from "@pixel-pot/engine";
import { comAnte } from "./aposta.ts";

/** Um lugar da mesa, com tudo o que a tela mostra dele. */
export type Assento = {
	id: IdJogador;
	apelido: string;
	cor: CorFicha;
	lider: boolean;
	conectado: boolean;
	saldo: number;
	/** Tudo o que ele pôs no pote nesta rodada, com o ante (APO-13). */
	aposta: number;
	situacao: VisaoLugar["situacao"];
	/** É a vez dele nas apostas. */
	vez: boolean;
};

/**
 * Os assentos na ordem da mesa (ORD-01), a partir de quem olha: ele embaixo, e
 * os outros no sentido dos turnos, a partir do seguinte.
 */
export function assentosDe(
	visao: VisaoJogador,
	mesa: VisaoMesa,
): { eu: Assento | null; outros: Assento[] } {
	const assentos = mesa.lugares.flatMap((lugar): Assento[] => {
		const jogador = visao.jogadores.find(({ id }) => id === lugar.id);
		if (jogador === undefined) {
			return [];
		}
		const naRodada = mesa.ordem.includes(lugar.id);
		return [
			{
				...lugar,
				apelido: jogador.apelido,
				cor: jogador.cor,
				conectado: jogador.conectado,
				lider: lugar.id === visao.idLider,
				vez: lugar.id === mesa.vez,
				aposta: naRodada ? comAnte(visao, lugar.aposta) : 0,
			},
		];
	});
	const meu = assentos.findIndex(({ id }) => id === visao.eu);
	return {
		eu: assentos[meu] ?? null,
		outros: [
			...assentos.slice(meu + 1),
			...assentos.slice(0, Math.max(meu, 0)),
		],
	};
}
