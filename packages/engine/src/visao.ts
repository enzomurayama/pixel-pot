import { faltamEscolher, gastoEmCompras } from "./compras.ts";
import type { Configuracao } from "./configuracao.ts";
import type { CorFicha } from "./cores.ts";
import type {
	Compra,
	CompraRevelada,
	Estado,
	Fase,
	IdJogador,
	Jogador,
	Mesa,
	ResultadoRodada,
	ResultadoVotacao,
	Rodada,
	RodadaDoHistorico,
} from "./estado.ts";
import { ativosDa, emRodada, maiorApostaDa, poteDa } from "./mesa.ts";
import {
	aumentoBloqueado,
	compraDe,
	comprasDaRodada,
	type EfeitoACumprir,
	efeitosACumprir,
} from "./resolucao.ts";

export type VisaoLugar = {
	id: IdJogador;
	/** O dos outros, até a revelação, é o de antes das compras (APR-09). */
	saldo: number;
	/** O total apostado na fase de apostas, sem o ante (APO-12). */
	aposta: number;
	/** SAIU da rodada atual, ou ELIMINADO da partida. */
	situacao: "ATIVO" | "SAIU" | "ELIMINADO";
};

/** A votação aberta, sem os votos nem o nome de quem a abriu (INA-02). */
export type VisaoVotacao = {
	/** O que o VOTAR leva de volta (CONF-04). */
	id: number;
	alvo: IdJogador;
	/** O horário do servidor em que ela acaba. */
	prazo: number;
	/** Quem vê pode votar nela: era eleitor na abertura. */
	eleitor: boolean;
	/** Quem vê já votou; quem abriu já conta como "sim". */
	votou: boolean;
};

/** A fase de compras aberta. */
export type VisaoCompras = {
	/** O que o COMPRAR e o NAO_COMPRAR levam de volta (CONF-04). */
	id: number;
	/** O horário do servidor em que ela acaba. */
	prazo: number;
	/** Quem já escolheu, sem dizer se comprou (APR-09), na ordem de ação. */
	escolheram: IdJogador[];
};

export type VisaoMesa = {
	/** O número da partida na sala, a partir de 1 (SALA-14). */
	partida: number;
	/** O número da rodada na partida, a partir de 1; no FIM, o da última. */
	rodada: number;
	/** Na ordem sorteada, em que todos se sentam (ORD-01). */
	lugares: VisaoLugar[];
	/**
	 * A ordem de ação desta rodada: o primeiro age primeiro (ORD-03). Vazia
	 * no FIM.
	 */
	ordem: IdJogador[];
	pote: number;
	/** Null fora da fase de compras. */
	compras: VisaoCompras | null;
	/** O que quem vê comprou nesta rodada; null se nada (ainda). */
	minhaCompra: Compra | null;
	/**
	 * As compras de todos, com o que aconteceu com cada uma, na ordem da
	 * sala (APR-15); null até a revelação (APR-11).
	 */
	comprasReveladas: CompraRevelada[] | null;
	/** Na ordem em que são cumpridos; vazia até a revelação (APR-15). */
	efeitosACumprir: EfeitoACumprir[];
	/**
	 * Um aprimoramento impede quem vê de aumentar nestas apostas (EFE-03). É um
	 * aviso só para ele, sem dizer quem o comprou (APR-10).
	 */
	aumentoBloqueado: boolean;
	/** De quem é a vez nas apostas; null fora delas. */
	vez: IdJogador | null;
	/**
	 * O horário do servidor em que o turno da vez acaba (INA-01); null também
	 * com ele pausado por uma votação.
	 */
	prazo: number | null;
	votacao: VisaoVotacao | null;
	/** Já houve uma votação neste turno: não dá para abrir outra (INA-02). */
	votacaoFeita: boolean;
	/** Como acabou a última votação da partida; null antes dela. */
	ultimaVotacao: ResultadoVotacao | null;
	/** O máximo da aposta de cada um nesta rodada (APO-07); 0 nas compras. */
	teto: number;
	maiorAposta: number;
	/** Como acabou a rodada anterior; null na primeira. */
	ultimaRodada: ResultadoRodada | null;
	/**
	 * As últimas rodadas da partida, da mais antiga à mais recente (ARQ-04). A
	 * que está em andamento não está aqui: as compras dela são secretas.
	 */
	historico: RodadaDoHistorico[];
	/** Os vencedores da partida; vazio até o FIM (ELI-01, ELI-08). */
	vencedores: IdJogador[];
	/**
	 * Quem saiu da sala nesta partida (INA-04, SALA-16). Não está em `jogadores` nem em
	 * `lugares`, mas os resultados, o histórico e `vencedores` ainda podem
	 * citá-lo.
	 */
	removidos: Jogador[];
};

export type VisaoJogador = {
	idSala: string;
	versao: number;
	fase: Fase;
	/** O id de quem recebe a visão, ou null para quem ainda não tem assento. */
	eu: IdJogador | null;
	idLider: IdJogador | null;
	jogadores: {
		id: IdJogador;
		apelido: string;
		cor: CorFicha;
		/** Na última vez em que o servidor olhou (ARQ-09). */
		conectado: boolean;
	}[];
	/** O líder está offline há 2 min, e quem vê pode assumir (LID-02). */
	podeAssumirLideranca: boolean;
	configuracao: Configuracao;
	/** Null no lobby e, durante a partida, para quem não tem assento (SALA-07). */
	mesa: VisaoMesa | null;
};

/** APR-09: se as compras da rodada ainda são secretas, antes da revelação. */
export function comprasEmSigilo(fase: Fase): boolean {
	return fase === "COMPRAS" || fase === "APOSTAS";
}

/**
 * SALA-09: se as compras que eram secretas em `antes` já foram reveladas em
 * `depois`. Quando alguém vence na hora (APO-09), a rodada seguinte já começa
 * no mesmo comando, ainda sem nenhuma compra.
 */
export function acabouOSigilo(antes: Estado, depois: Estado): boolean {
	return (
		!comprasEmSigilo(depois.fase) ||
		antes.mesa?.rodada?.numero !== depois.mesa?.rodada?.numero
	);
}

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
			? estado.jogadores.map(({ id, apelido, cor }) => ({
					id,
					apelido,
					cor,
					conectado: estado.conectados.includes(id),
				}))
			: [],
		podeAssumirLideranca:
			sentado &&
			idJogador !== estado.idLider &&
			estado.ausenciaDoLider?.liberada === true,
		configuracao: estado.configuracao,
		mesa:
			visivel && estado.mesa !== null
				? visaoDaMesa(estado, estado.mesa, idJogador)
				: null,
	};
}

function visaoDaMesa(
	estado: Estado,
	{
		lugares,
		rodada,
		ultimaRodada,
		historico,
		ultimaVotacao,
		vencedores,
		removidos,
	}: Mesa,
	idJogador: IdJogador | null,
): VisaoMesa {
	const { partida, fase } = estado;
	const participantes = rodada?.participantes ?? [];
	// APR-11: as apostas fecharam, e as compras já estão à vista de todos.
	const comprasReveladas =
		emRodada(estado) && !comprasEmSigilo(fase) ? comprasDaRodada(estado) : null;
	return {
		partida,
		rodada: rodada?.numero ?? ultimaRodada?.numero ?? 1,
		lugares: lugares.map(({ id, saldo, eliminado }) => {
			const participante = participantes.find((p) => p.id === id);
			return {
				id,
				// APR-09: o que alguém gastou só aparece para os outros na revelação.
				saldo:
					comprasReveladas !== null || id === idJogador || eliminado
						? saldo
						: saldo + gastoEmCompras(estado, id),
				aposta: participante?.aposta ?? 0,
				situacao: eliminado
					? "ELIMINADO"
					: participante?.saiu
						? "SAIU"
						: "ATIVO",
			};
		}),
		// Quem foi removido da sala no meio da rodada não está mais na mesa.
		ordem: participantes
			.map(({ id }) => id)
			.filter((id) => lugares.some((lugar) => lugar.id === id)),
		pote: rodada === null ? 0 : poteDa(rodada),
		compras: visaoDasCompras(estado),
		minhaCompra: compraDe(rodada, idJogador),
		comprasReveladas,
		efeitosACumprir: efeitosACumprir(
			estado.configuracao,
			comprasReveladas ?? [],
		),
		aumentoBloqueado:
			fase === "APOSTAS" &&
			emRodada(estado) &&
			idJogador !== null &&
			aumentoBloqueado(estado, idJogador),
		vez: rodada?.vez ?? null,
		prazo: rodada?.prazo ?? null,
		votacao: visaoDaVotacao(rodada, idJogador),
		votacaoFeita: rodada?.votacaoFeita ?? false,
		ultimaVotacao,
		teto: rodada?.teto ?? 0,
		maiorAposta: rodada === null ? 0 : maiorApostaDa(rodada),
		ultimaRodada,
		historico,
		vencedores,
		removidos,
	};
}

function visaoDasCompras(estado: Estado): VisaoCompras | null {
	const { rodada } = estado.mesa ?? {};
	if (!rodada?.compras || rodada.compras.prazo === null) {
		return null;
	}
	const { id, prazo } = rodada.compras;
	const faltam = faltamEscolher(estado);
	return {
		id,
		prazo,
		escolheram: ativosDa(rodada)
			.map((ativo) => ativo.id)
			.filter((ativo) => !faltam.includes(ativo)),
	};
}

function visaoDaVotacao(
	rodada: Rodada | null,
	idJogador: IdJogador | null,
): VisaoVotacao | null {
	if (rodada === null || rodada.votacao === null) {
		return null;
	}
	const { id, alvo, prazo, eleitores } = rodada.votacao;
	const eu = eleitores.find((eleitor) => eleitor.id === idJogador);
	return {
		id,
		alvo,
		prazo,
		eleitor: eu !== undefined,
		votou: eu !== undefined && eu.voto !== null,
	};
}
