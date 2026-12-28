import { aplicar } from "./aplicar.ts";
import type { Comando, Contexto } from "./comandos.ts";
import type { Configuracao } from "./configuracao.ts";
import { type Estado, estadoInicial, type IdJogador } from "./estado.ts";
import { comecarRodada } from "./mesa.ts";
import type { Personalizado } from "./personalizados.ts";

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
	com: Contexto = comQuemEntra(todosConectados(estado), comando),
) {
	return aplicar(estado, { ...comando, versao: estado.versao } as Comando, com);
}

/** Quem manda o ENTRAR tem conexão antes de ter o assento. */
function comQuemEntra(contexto: Contexto, comando: SemVersao): Contexto {
	return comando.tipo === "ENTRAR"
		? { ...contexto, conectados: [...contexto.conectados, comando.idJogador] }
		: contexto;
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
	custoVotacao: 5,
	aprimoramentos: [],
	personalizados: [],
};

/** Um personalizado físico, contra todos (PERS-03). */
export const FISICO: Personalizado = {
	id: "personalizado-1",
	nome: "Mão trocada",
	descricao: "Todos trocam uma carta com quem está à esquerda.",
	precoMultiplo: 1.5,
	alvo: "TODOS",
	efeito: { tipo: "FISICO" },
	icone: "lixeira",
	cor: "azul",
};

/** Um personalizado que o app executa (PERS-03). */
export const FINANCEIRO: Personalizado = {
	id: "personalizado-2",
	nome: "Meio a meio",
	precoMultiplo: 3,
	alvo: "COMPRADOR",
	efeito: { tipo: "SEGURO", percentual: 50 },
	icone: "trofeu",
	cor: "verde",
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

/** A rodada em andamento, ou falha o teste. */
export function rodadaDe(estado: Estado) {
	const { rodada } = mesaDe(estado);
	if (rodada === null) {
		throw new Error("a partida acabou");
	}
	return rodada;
}

/** Os ids na ordem de ação da rodada. */
export function ordemDe(estado: Estado): IdJogador[] {
	return rodadaDe(estado).participantes.map(({ id }) => id);
}

/** O saldo de um jogador na mesa. */
export function saldoDe(estado: Estado, id: IdJogador): number | undefined {
	return mesaDe(estado).lugares.find((lugar) => lugar.id === id)?.saldo;
}

/**
 * Uma rodada que acaba de começar com estes saldos, contados antes do ante e
 * na ordem de ação. O valor mínimo é 10.
 */
export function rodadaCom(...saldos: number[]): Estado {
	return comSaldos(partidaDe(saldos.length), ...saldos);
}

/** O mesmo, numa partida que já tem a configuração do teste. */
export function comSaldos(estado: Estado, ...saldos: number[]): Estado {
	const ordem = ordemDe(estado);
	const lugares = ordem.map((id, i) => ({
		id,
		saldo: saldos[i] ?? 0,
		eliminado: false,
	}));
	const { fase, ...comeco } = comecarRodada(estado, lugares, ordem, 1, 1_000);
	return { ...estado, fase, mesa: { ...mesaDe(estado), ...comeco } };
}

type Acao =
	| "PASSAR"
	| "COBRIR"
	| "MAXIMO"
	| "SAIR"
	/** AUMENTAR para este novo total. */
	| number;

function comandoDaVez(estado: Estado, acao: Acao): SemVersao {
	const idJogador = rodadaDe(estado).vez ?? "ninguém";
	return typeof acao === "number"
		? { tipo: "AUMENTAR", idJogador, novoTotal: acao }
		: { tipo: acao, idJogador };
}

/** Quem tem a vez faz cada uma destas ações, uma depois da outra. */
export function agindo(estado: Estado, ...acoes: Acao[]): Estado {
	return acoes.reduce(
		(atual, acao) => aceito(atual, comandoDaVez(atual, acao)),
		estado,
	);
}

/** Tenta uma ação de quem tem a vez, sem exigir que seja aceita. */
export function tentar(estado: Estado, acao: Acao) {
	return mandar(estado, comandoDaVez(estado, acao));
}

/** As apostas da rodada, na ordem de ação. */
export function apostasDe(estado: Estado): number[] {
	return rodadaDe(estado).participantes.map(({ aposta }) => aposta);
}

/** Os saldos, na ordem de ação da rodada. */
export function saldosDe(estado: Estado): (number | undefined)[] {
	return ordemDe(estado).map((id) => saldoDe(estado, id));
}

/** Todos passam, e o líder inicia a rodada real. */
export function ateRodadaReal(estado: Estado): Estado {
	const fechada =
		estado.fase === "APOSTAS"
			? rodadaDe(estado)
					.participantes.filter(({ saiu }) => !saiu)
					.reduce((atual) => agindo(atual, "PASSAR"), estado)
			: estado;
	return aceito(fechada, {
		tipo: "INICIAR_RODADA_REAL",
		idJogador: estado.idLider ?? "",
	});
}

/** O líder declara estes vencedores. */
export function vencendo(estado: Estado, ...vencedores: IdJogador[]): Estado {
	return aceito(estado, {
		tipo: "DECLARAR_VENCEDORES",
		idJogador: estado.idLider ?? "",
		vencedores,
	});
}

/** O jogador compra, contra o alvo se o aprimoramento pede um (APR-02). */
export function comprando(
	estado: Estado,
	idJogador: IdJogador,
	aprimoramento: string,
	alvo: IdJogador | null = null,
): Estado {
	const compras = rodadaDe(estado).compras?.id ?? -1;
	return aceito(estado, {
		tipo: "COMPRAR",
		idJogador,
		compras,
		aprimoramento,
		alvo,
	});
}

/** Cada um destes jogadores escolhe não comprar. */
export function semComprar(estado: Estado, ...ids: IdJogador[]): Estado {
	return ids.reduce(
		(atual, idJogador) =>
			aceito(atual, {
				tipo: "NAO_COMPRAR",
				idJogador,
				compras: rodadaDe(atual).compras?.id ?? -1,
			}),
		estado,
	);
}
