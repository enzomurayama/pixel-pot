import type { Comando, Contexto } from "./comandos.ts";
import type { CodigoErro } from "./erros.ts";
import { type Estado, MINIMO_CONECTADOS } from "./estado.ts";
import { comecarRodada } from "./mesa.ts";
import { novoSorteio } from "./sorteio.ts";

/**
 * O líder começa o jogo: sorteia a ordem da mesa com a semente do contexto
 * (ORD-01), dá o saldo inicial a todos (SALA-04) e começa a primeira rodada.
 * Quem está sentado e desconectado joga do mesmo jeito.
 */
export function comecarJogo(
	estado: Estado,
	comando: Extract<Comando, { tipo: "COMECAR_JOGO" }>,
	contexto: Contexto,
): Estado | CodigoErro {
	if (comando.idJogador !== estado.idLider) {
		return "SO_O_LIDER";
	}
	if (estado.fase !== "LOBBY") {
		return "FORA_DA_FASE";
	}
	// SALA-11: os visitantes também têm conexão, e só conta quem tem assento.
	const conectados = estado.jogadores.filter(({ id }) =>
		contexto.conectados.includes(id),
	);
	if (conectados.length < MINIMO_CONECTADOS) {
		return "POUCOS_CONECTADOS";
	}
	const { configuracao } = estado;
	const ordem = novoSorteio(contexto.semente ?? 0).embaralhar(
		estado.jogadores.map(({ id }) => id),
	);
	const lugares = ordem.map((id) => ({
		id,
		saldo: configuracao.saldoInicial,
		eliminado: false,
	}));
	const { fase, ...comeco } = comecarRodada(
		estado,
		lugares,
		ordem,
		1,
		contexto.agora,
	);
	return {
		...estado,
		fase,
		partida: estado.partida + 1,
		mesa: {
			...comeco,
			ultimaRodada: null,
			historico: [],
			ultimaVotacao: null,
			vencedores: [],
			removidos: [],
		},
	};
}

/**
 * SALA-14: depois do FIM, o líder leva a sala de volta ao lobby. Continuam
 * os jogadores, também os eliminados, o líder e a configuração; o saldo e a
 * ordem recomeçam no COMECAR_JOGO.
 */
export function novaPartida(
	estado: Estado,
	comando: Extract<Comando, { tipo: "NOVA_PARTIDA" }>,
): Estado | CodigoErro {
	if (comando.idJogador !== estado.idLider) {
		return "SO_O_LIDER";
	}
	if (estado.fase !== "FIM") {
		return "FORA_DA_FASE";
	}
	return { ...estado, fase: "LOBBY", mesa: null };
}
