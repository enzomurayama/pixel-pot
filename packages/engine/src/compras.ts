import {
	type Aprimoramento,
	aprimoramentosAtivos,
	CATALOGO,
	precoDe,
} from "./aprimoramentos.ts";
import type { Comando, Contexto } from "./comandos.ts";
import type { Configuracao } from "./configuracao.ts";
import type { CodigoErro } from "./erros.ts";
import type {
	Compra,
	CompraRevelada,
	Estado,
	IdJogador,
	Rodada,
} from "./estado.ts";
import {
	ativosDa,
	comApostasAbertas,
	type EstadoEmRodada,
	emRodada,
} from "./mesa.ts";

/*
 * A fase de compras (APR-04): todos escolhem ao mesmo tempo, uma vez cada um,
 * e em segredo até a revelação (APR-09, APR-11). O dinheiro sai do saldo na
 * hora e do jogo para sempre (APR-05).
 */

/** O que impede uma compra: o preço, para o saldo de quem compra. */
export type ImpedimentoDaCompra = Extract<CodigoErro, "SALDO_NAO_COBRE_COMPRA">;

/**
 * APR-18: depois de pagar, o saldo continua maior ou igual ao valor mínimo. É
 * a mesma conta no engine e na pré-visualização.
 */
export function impedimentoDaCompra(
	saldo: number,
	aprimoramento: Aprimoramento,
	valorMinimo: number,
): ImpedimentoDaCompra | null {
	return saldo - precoDe(aprimoramento, valorMinimo) >= valorMinimo
		? null
		: "SALDO_NAO_COBRE_COMPRA";
}

/** Se o jogador tem saldo para algum dos aprimoramentos ativos (APR-04). */
function podeComprarAlgo(saldo: number, configuracao: Configuracao): boolean {
	return aprimoramentosAtivos(configuracao).some(
		(aprimoramento) =>
			impedimentoDaCompra(saldo, aprimoramento, configuracao.valorMinimo) ===
			null,
	);
}

/**
 * Quem falta escolher, na ordem de ação. Quem não tem saldo para nada conta
 * como já escolhido, e não é segredo: o saldo do começo da fase é público.
 */
export function faltamEscolher({ configuracao, mesa }: Estado): IdJogador[] {
	const { compras } = mesa?.rodada ?? {};
	if (!mesa?.rodada || !compras) {
		return [];
	}
	return ativosDa(mesa.rodada)
		.map(({ id }) => id)
		.filter(
			(id) =>
				!compras.escolhas.some((escolha) => escolha.id === id) &&
				podeComprarAlgo(
					mesa.lugares.find((lugar) => lugar.id === id)?.saldo ?? 0,
					configuracao,
				),
		);
}

/** COMPRAR e NAO_COMPRAR (APR-04). */
export function escolherCompra(
	estado: Estado,
	comando: Extract<Comando, { tipo: "COMPRAR" | "NAO_COMPRAR" }>,
	{ agora }: Contexto,
): Estado | CodigoErro {
	// CONF-04: o que diz se a escolha chegou a tempo é a fase de compras, e não
	// a versao do estado.
	const compras = emRodada(estado) ? estado.mesa.rodada.compras : null;
	if (
		estado.fase !== "COMPRAS" ||
		!emRodada(estado) ||
		compras === null ||
		compras.id !== comando.compras ||
		compras.prazo === null ||
		agora >= compras.prazo
	) {
		return "COMPRAS_ENCERRADAS";
	}
	const { idJogador } = comando;
	if (!ativosDa(estado.mesa.rodada).some(({ id }) => id === idJogador)) {
		return "JOGADOR_FORA_DA_PARTIDA";
	}
	if (compras.escolhas.some(({ id }) => id === idJogador)) {
		return "JA_ESCOLHEU";
	}
	if (comando.tipo === "NAO_COMPRAR") {
		return faltamEscolher(estado).includes(idJogador)
			? comEscolha(estado, idJogador, null, 0)
			: "JA_ESCOLHEU";
	}
	return comprar(estado, comando);
}

function comprar(
	estado: EstadoEmRodada,
	{
		idJogador,
		aprimoramento: idAprimoramento,
		alvo,
	}: Extract<Comando, { tipo: "COMPRAR" }>,
): Estado | CodigoErro {
	const { configuracao, mesa } = estado;
	const aprimoramento = aprimoramentosAtivos(configuracao).find(
		({ id }) => id === idAprimoramento,
	);
	if (aprimoramento === undefined) {
		return "APRIMORAMENTO_INDISPONIVEL";
	}
	const saldo = mesa.lugares.find(({ id }) => id === idJogador)?.saldo ?? 0;
	const { valorMinimo } = configuracao;
	const impedimento = impedimentoDaCompra(saldo, aprimoramento, valorMinimo);
	if (impedimento !== null) {
		return impedimento;
	}
	// APR-02 e APR-16: outro jogador que continua na partida, e só quando o
	// aprimoramento pede um.
	const alvoValido =
		aprimoramento.alvo === "UM_JOGADOR"
			? alvo !== null &&
				alvo !== idJogador &&
				mesa.lugares.some(({ id, eliminado }) => id === alvo && !eliminado)
			: alvo === null;
	return alvoValido
		? comEscolha(
				estado,
				idJogador,
				{ aprimoramento: idAprimoramento, alvo },
				precoDe(aprimoramento, valorMinimo),
			)
		: "ALVO_INVALIDO";
}

function comEscolha(
	estado: EstadoEmRodada,
	id: IdJogador,
	compra: Compra | null,
	custo: number,
): Estado {
	const { mesa } = estado;
	const { compras } = mesa.rodada;
	return {
		...estado,
		mesa: {
			...mesa,
			lugares: mesa.lugares.map((lugar) =>
				lugar.id === id ? { ...lugar, saldo: lugar.saldo - custo } : lugar,
			),
			rodada: {
				...mesa.rodada,
				compras: compras && {
					...compras,
					escolhas: [...compras.escolhas, { id, compra }],
				},
			},
		},
	};
}

/**
 * Fecha a fase se ninguém mais é esperado: todos escolheram, só faltam
 * desconectados (INA-05) ou o prazo acabou (INA-01). Sem ninguém conectado,
 * ela espera o prazo. Vale depois de qualquer comando, também dos de presença.
 */
export function fecharComprasSePronto(estado: Estado, agora: number): Estado {
	if (estado.fase !== "COMPRAS" || !emRodada(estado)) {
		return estado;
	}
	const conectado = (id: IdJogador) => estado.conectados.includes(id);
	const faltam = faltamEscolher(estado);
	const pronto =
		faltam.length === 0 ||
		(!faltam.some(conectado) &&
			ativosDa(estado.mesa.rodada).some(({ id }) => conectado(id))) ||
		agora >= (estado.mesa.rodada.compras?.prazo ?? agora);
	return pronto ? fecharCompras(estado, agora) : estado;
}

/** O prazo acabou: quem não escolheu não compra (INA-01). */
export function esgotarCompras(
	estado: EstadoEmRodada,
	agora: number,
): Estado | CodigoErro {
	return agora >= (estado.mesa.rodada.compras?.prazo ?? agora)
		? fecharCompras(estado, agora)
		: "PRAZO_ABERTO";
}

/** As apostas começam, com o teto do saldo que sobrou das compras (APO-07). */
function fecharCompras(estado: EstadoEmRodada, agora: number): Estado {
	const { configuracao, mesa } = estado;
	const { compras } = mesa.rodada;
	return {
		...estado,
		fase: "APOSTAS",
		mesa: {
			...mesa,
			rodada: comApostasAbertas(
				{ ...mesa.rodada, compras: compras && { ...compras, prazo: null } },
				mesa.lugares,
				configuracao,
				agora,
			),
		},
	};
}

/** Quanto custou a compra do jogador nesta rodada; 0 se ele não comprou. */
export function gastoEmCompras(
	{ configuracao, mesa }: Estado,
	jogador: IdJogador,
): number {
	const compra = compraDe(mesa?.rodada ?? null, jogador);
	const aprimoramento = CATALOGO.find(({ id }) => id === compra?.aprimoramento);
	return aprimoramento === undefined
		? 0
		: precoDe(aprimoramento, configuracao.valorMinimo);
}

export function compraDe(
	rodada: Rodada | null,
	jogador: IdJogador | null,
): Compra | null {
	return (
		rodada?.compras?.escolhas.find(({ id }) => id === jogador)?.compra ?? null
	);
}

/** As compras da rodada, na ordem do catálogo e, nela, na de ação (APR-11). */
export function comprasDa({
	compras,
	participantes,
}: Rodada): CompraRevelada[] {
	const naOrdem = participantes.flatMap(({ id }) => {
		const compra = compras?.escolhas.find((escolha) => escolha.id === id);
		return compra?.compra ? [{ comprador: id, ...compra.compra }] : [];
	});
	return CATALOGO.flatMap(({ id }) =>
		naOrdem.filter(({ aprimoramento }) => aprimoramento === id),
	);
}
