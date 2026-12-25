import * as fc from "fast-check";
import type { Contexto } from "./comandos.ts";
import type { Configuracao } from "./configuracao.ts";
import {
	type Estado,
	estadoInicial,
	type IdJogador,
	MAXIMO_JOGADORES,
	MINIMO_CONECTADOS,
	type Votacao,
} from "./estado.ts";
import { proximoPrazo } from "./prazos.ts";
import { acoesDeAposta, previaAbrirVotacao } from "./previas.ts";
import { aceito, type SemVersao } from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

/*
 * O gerador das propriedades (seção 3 do roteiro): partidas inteiras, com
 * comandos sempre válidos. Cada passo é um par de números sorteados pelo
 * fast-check; quem os traduz num comando é `comandosPossiveis`, a partir do
 * estado em que a partida está. Assim, tirar um passo do meio (o
 * contraexemplo reduzido) ainda dá uma partida válida.
 *
 * Cada etapa que acrescenta comandos ou tipos de efeito acrescenta aqui.
 */

type Passo = { escolha: number; valor: number; semente: number };

export type Roteiro = {
	jogadores: number;
	configuracao: Configuracao;
	passos: Passo[];
};

/** Saldos pequenos perto do mínimo, para as partidas chegarem ao fim. */
const configuracoes: fc.Arbitrary<Configuracao> = fc
	.record({
		valorMinimo: fc.integer({ min: 1, max: 50 }),
		vezes: fc.integer({ min: 1, max: 12 }),
		resto: fc.nat({ max: 49 }),
		tempoTurno: fc.integer({ min: 15, max: 180 }),
		// Barata, para caber nos saldos pequenos.
		custoVotacao: fc.integer({ min: 1, max: 4 }),
	})
	.map(({ valorMinimo, vezes, resto, tempoTurno, custoVotacao }) => ({
		valorMinimo,
		saldoInicial: valorMinimo * vezes + 1 + (resto % valorMinimo),
		tempoTurno,
		custoVotacao,
	}));

export const roteiros: fc.Arbitrary<Roteiro> = fc.record({
	jogadores: fc.integer({ min: 2, max: MAXIMO_JOGADORES }),
	configuracao: configuracoes,
	passos: fc.array(
		fc.record({
			escolha: fc.nat(),
			valor: fc.nat(),
			semente: fc.integer({ min: 0, max: 2 ** 32 - 1 }),
		}),
		{ maxLength: 80, size: "max" },
	),
});

/** Os comandos que o engine tem de aceitar no estado atual. */
function comandosPossiveis(estado: Estado, valor: number): SemVersao[] {
	const lider = estado.idLider ?? "";
	// Os controles do líder valem em quase toda fase; um passo em cada dez.
	const controles = valor % 10 === 0 ? controlesPossiveis(estado, valor) : [];
	if (controles.length > 0) {
		return controles;
	}
	const algum = estado.jogadores[valor % estado.jogadores.length]?.id ?? "";
	switch (estado.fase) {
		case "LOBBY": {
			const entrar: SemVersao = {
				tipo: "ENTRAR",
				// A versão não se repete: um id novo, mesmo depois de uma remoção.
				idJogador: `v${estado.versao}`,
				apelido: `V${estado.versao}`,
			};
			return [
				...(estado.jogadores.length < MAXIMO_JOGADORES ? [entrar] : []),
				...(estado.jogadores.length >= MINIMO_CONECTADOS
					? [{ tipo: "COMECAR_JOGO", idJogador: lider } as const]
					: []),
				{
					tipo: "CONFIGURAR_SALA",
					idJogador: lider,
					configuracao: {
						valorMinimo: 5,
						saldoInicial: 6 + (valor % 60),
						tempoTurno: 30,
						custoVotacao: 1 + (valor % 3),
					},
				},
				{
					tipo: "TROCAR_APELIDO",
					idJogador: algum,
					apelido: `${algum}-${valor % 1_000}`,
				},
			];
		}
		case "APOSTAS":
			return estado.mesa?.rodada?.votacao
				? votosPossiveis(estado.mesa.rodada.votacao, valor)
				: [
						...apostasPossiveis(estado, valor),
						...aberturasPossiveis(estado, valor),
					];
		case "AGUARDANDO_RODADA_REAL":
			return [{ tipo: "INICIAR_RODADA_REAL", idJogador: lider }];
		case "RODADA_REAL": {
			const ativos =
				estado.mesa?.rodada?.participantes.filter(({ saiu }) => !saiu) ?? [];
			const um = ativos.slice(valor % ativos.length).slice(0, 1);
			const alguns = ativos.filter((_, i) => (valor >> i) % 2 === 1);
			const vencer = (lista: { id: string }[]): SemVersao => ({
				tipo: "DECLARAR_VENCEDORES",
				idJogador: lider,
				vencedores: lista.map(({ id }) => id),
			});
			return [
				vencer(um),
				vencer(um),
				vencer(alguns.length > 0 ? alguns : um),
				{ tipo: "ANULAR_RODADA", idJogador: lider },
			];
		}
		case "FIM":
			return [{ tipo: "NOVA_PARTIDA", idJogador: lider }];
	}
}

/** Os controles do líder e a saída de qualquer jogador da sala. */
function controlesPossiveis(estado: Estado, valor: number): SemVersao[] {
	const lider = estado.idLider ?? "";
	const sorteado = <T>(lista: readonly T[]): T | undefined =>
		lista[(valor / 10) % lista.length];
	const outro = sorteado(estado.jogadores.filter(({ id }) => id !== lider));
	const naPartida = sorteado(
		estado.fase === "FIM"
			? []
			: (estado.mesa?.lugares.filter(({ eliminado }) => !eliminado) ?? []),
	);
	const controles: SemVersao[] = [];
	const quemSai = sorteado(estado.jogadores);
	// O gerador precisa de alguém na sala para continuar.
	if (quemSai && estado.jogadores.length > 1) {
		controles.push({ tipo: "SAIR_DA_SALA", idJogador: quemSai.id });
	}
	if (outro) {
		const alvo = { idJogador: lider, jogador: outro.id };
		controles.push(
			{ tipo: "REMOVER_JOGADOR", ...alvo },
			{ tipo: "PASSAR_LIDERANCA", ...alvo },
		);
	}
	if (naPartida) {
		const alvo = { idJogador: lider, jogador: naPartida.id };
		controles.push(
			{ tipo: "ELIMINAR_JOGADOR", ...alvo },
			{ tipo: "DECLARAR_VENCEDOR_PARTIDA", ...alvo },
		);
	}
	return controles;
}

/** As ações que a pré-visualização promete a quem tem a vez (CONF-03). */
function apostasPossiveis(estado: Estado, valor: number): SemVersao[] {
	const idJogador = estado.mesa?.rodada?.vez ?? "";
	const acoes = acoesDeAposta(visaoDoJogador(estado, idJogador));
	if (acoes === null) {
		throw new Error("ninguém tem a vez nas apostas");
	}
	const { passar, cobrir, aumentar, maximo } = acoes;
	const possiveis: SemVersao[] = [
		// O tempo acaba menos vezes: senão, quase toda rodada acabaria em saída.
		valor % 3 === 0 ? { tipo: "TEMPO_ESGOTADO" } : { tipo: "SAIR", idJogador },
	];
	if (passar) {
		possiveis.push({ tipo: "PASSAR", idJogador });
	}
	if (cobrir) {
		// Duas vezes: cobrir mais que sair leva mais rodadas até o fim.
		possiveis.push(
			{ tipo: "COBRIR", idJogador },
			{ tipo: "COBRIR", idJogador },
		);
	}
	if (aumentar) {
		const { minimo, maximo: ate } = aumentar;
		possiveis.push({
			tipo: "AUMENTAR",
			idJogador,
			novoTotal: minimo + (valor % (ate - minimo + 1)),
		});
	}
	if (maximo) {
		possiveis.push({ tipo: "MAXIMO", idJogador });
	}
	return possiveis;
}

/** Quem a pré-visualização diz que pode abrir uma votação (INA-02). */
function aberturasPossiveis(estado: Estado, valor: number): SemVersao[] {
	const podem = estado.jogadores.filter(
		({ id }) =>
			previaAbrirVotacao(visaoDoJogador(estado, id))?.impedimento === null,
	);
	const quemAbre = podem[valor % podem.length];
	return quemAbre ? [{ tipo: "ABRIR_VOTACAO", idJogador: quemAbre.id }] : [];
}

/** Um eleitor que falta vota, ou o tempo da votação acaba. */
function votosPossiveis(
	{ id: votacao, eleitores }: Votacao,
	valor: number,
): SemVersao[] {
	const faltam = eleitores.filter(({ voto }) => voto === null);
	const idJogador = faltam[valor % faltam.length]?.id ?? "";
	const voto = { tipo: "VOTAR", idJogador, votacao } as const;
	return [
		{ ...voto, sim: true },
		{ ...voto, sim: true },
		{ ...voto, sim: false },
		{ tipo: "TEMPO_ESGOTADO" },
	];
}

/**
 * Quem está conectado: todos, menos na abertura de uma votação, em que o
 * sorteio tira alguns dos eleitores (INA-02).
 */
function conectadosPara(
	{ jogadores }: Estado,
	comando: SemVersao,
	semente: number,
): IdJogador[] {
	return jogadores
		.filter(
			({ id }, i) =>
				comando.tipo !== "ABRIR_VOTACAO" ||
				id === comando.idJogador ||
				(semente >> i) % 2 === 0,
		)
		.map(({ id }) => id);
}

/** Um comando aplicado, com o contexto, para repetir a partida igual. */
export type Aplicado = { comando: SemVersao; contexto: Contexto };

/**
 * Joga o roteiro inteiro e devolve cada estado por que a partida passou e os
 * comandos aplicados. Um comando possível recusado pelo engine é um erro.
 */
export function jogar({ jogadores, configuracao, passos }: Roteiro) {
	const estados: Estado[] = [estadoInicial("sala-1")];
	const aplicados: Aplicado[] = [];
	const atual = () => estados.at(-1) as Estado;
	let agora = 1_000;
	const aplicarUm = (comando: SemVersao, semente: number) => {
		// Cada comando leva 1 ms; o tempo só salta até o prazo que acabou.
		agora =
			comando.tipo === "TEMPO_ESGOTADO"
				? (proximoPrazo(atual()) ?? agora)
				: agora + 1;
		const contexto: Contexto = {
			agora,
			conectados: conectadosPara(atual(), comando, semente),
			semente,
		};
		estados.push(aceito(atual(), comando, contexto));
		aplicados.push({ comando, contexto });
	};

	for (let i = 1; i <= jogadores; i++) {
		aplicarUm({ tipo: "ENTRAR", idJogador: `j${i}`, apelido: `P${i}` }, i);
	}
	aplicarUm({ tipo: "CONFIGURAR_SALA", idJogador: "j1", configuracao }, 0);
	aplicarUm({ tipo: "COMECAR_JOGO", idJogador: "j1" }, passos.length);
	for (const { escolha, valor, semente } of passos) {
		const possiveis = comandosPossiveis(atual(), valor);
		const comando = possiveis[escolha % possiveis.length];
		if (comando !== undefined) {
			aplicarUm(comando, semente);
		}
	}
	return { estados, aplicados };
}
