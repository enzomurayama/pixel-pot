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
	}));
	return {
		...estado,
		fase: "APOSTAS",
		partida: estado.partida + 1,
		mesa: comecarRodada(lugares, ordem, 1, configuracao),
	};
}
