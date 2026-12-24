import { aplicar } from "./aplicar.ts";
import type { Comando, Contexto } from "./comandos.ts";
import type { Configuracao } from "./configuracao.ts";
import { type Estado, estadoInicial, type IdJogador } from "./estado.ts";

export const contexto: Contexto = { agora: 1_000, conectados: [] };

/** Um comando sem a versao: o teste usa sempre a do estado atual. */
export type SemVersao = Comando extends infer C
	? C extends Comando
		? Omit<C, "versao">
		: never
	: never;

/** Todos os sentados conectados, com uma semente fixa. */
export function todosConectados(estado: Estado, semente = 1): Contexto {
	return {
		agora: 1_000,
		conectados: estado.jogadores.map(({ id }) => id),
		semente,
	};
}

/** Aplica um comando sobre a versão atual, com todos conectados. */
export function mandar(
	estado: Estado,
	comando: SemVersao,
	com: Contexto = todosConectados(estado),
) {
	return aplicar(estado, { ...comando, versao: estado.versao } as Comando, com);
}

/** Aplica um comando que precisa ser aceito, ou falha o teste. */
export function aceito(
	estado: Estado,
	comando: SemVersao,
	com?: Contexto,
): Estado {
	const resultado = mandar(estado, comando, com);
	if (!resultado.ok) {
		throw new Error(`${comando.tipo} recusado: ${resultado.erro}`);
	}
	return resultado.estado;
}

/** Uma sala em que os apelidos entraram nesta ordem, com ids j1, j2... */
export function salaCom(...apelidos: string[]): Estado {
	return apelidos.reduce(
		(estado, apelido, i) =>
			aceito(estado, { tipo: "ENTRAR", idJogador: `j${i + 1}`, apelido }),
		estadoInicial("sala-1"),
	);
}

/** A configuração usada nos exemplos, com números fáceis de conferir. */
export const configuracao: Configuracao = {
	valorMinimo: 10,
	saldoInicial: 500,
	tempoTurno: 60,
};

/** Uma sala de n jogadores (j1 é o líder), já configurada, ainda no lobby. */
export function salaDe(n: number, mudancas: Partial<Configuracao> = {}) {
	const apelidos = Array.from({ length: n }, (_, i) => `P${i + 1}`);
	return aceito(salaCom(...apelidos), {
		tipo: "CONFIGURAR_SALA",
		idJogador: "j1",
		configuracao: { ...configuracao, ...mudancas },
	});
}

/** Uma partida de n jogadores que acabou de começar. */
export function partidaDe(
	n: number,
	mudancas: Partial<Configuracao> = {},
	semente = 1,
): Estado {
	const sala = salaDe(n, mudancas);
	return aceito(
		sala,
		{ tipo: "COMECAR_JOGO", idJogador: "j1" },
		todosConectados(sala, semente),
	);
}

/** A mesa de um estado em partida, ou falha o teste. */
export function mesaDe(estado: Estado) {
	if (estado.mesa === null) {
		throw new Error("a sala não está em partida");
	}
	return estado.mesa;
}

/** Os ids na ordem de ação da rodada. */
export function ordemDe(estado: Estado): IdJogador[] {
	return mesaDe(estado).rodada.participantes.map(({ id }) => id);
}

/** O saldo de um jogador na mesa. */
export function saldoDe(estado: Estado, id: IdJogador): number | undefined {
	return mesaDe(estado).lugares.find((lugar) => lugar.id === id)?.saldo;
}
