import {
	type Aprimoramento,
	aprimoramentosAtivos,
	CATALOGO,
	type CompraRevelada,
	type IdJogador,
	impedimentoDaCompra,
	type VisaoCompras,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { frase, nomes } from "./resultado.ts";

/*
 * O que a tela diz das compras (APR-04, APR-09, APR-11), sem a tela. Quem lê é
 * "você"; os outros, pelo apelido.
 */

type Quem = Pick<VisaoJogador, "jogadores" | "eu">;

/** O registro do catálogo; undefined só se a sala tiver um que ele não conhece. */
export function aprimoramentoDe(id: string): Aprimoramento | undefined {
	return CATALOGO.find((aprimoramento) => aprimoramento.id === id);
}

export function nomeDoAprimoramento(id: string): string {
	return aprimoramentoDe(id)?.nome ?? "Aprimoramento";
}

/** "Ana", "Ana e você" ou "Ana contra Beto". */
export function quemContraQuem(
	visao: Quem,
	mesa: Pick<VisaoMesa, "removidos">,
	compradores: readonly IdJogador[],
	alvo: IdJogador | null,
): string {
	// EFE-06: um efeito refletido volta para quem o comprou.
	const contra =
		alvo === null || compradores.includes(alvo)
			? ""
			: ` contra ${nomes(visao, mesa, [alvo])}`;
	return `${frase(nomes(visao, mesa, compradores))}${contra}`;
}

/** O que quem lê escolheu nesta fase; "" para quem não está na rodada. */
export function minhaEscolha(
	{ eu, jogadores, configuracao }: Quem & Pick<VisaoJogador, "configuracao">,
	{
		lugares,
		minhaCompra,
		removidos,
	}: Pick<VisaoMesa, "lugares" | "minhaCompra" | "removidos">,
	{ escolheram }: Pick<VisaoCompras, "escolheram">,
): string {
	if (eu === null || !escolheram.includes(eu)) {
		return "";
	}
	if (minhaCompra !== null) {
		const { aprimoramento, alvo } = minhaCompra;
		const contra =
			alvo === null
				? ""
				: ` contra ${nomes({ eu, jogadores }, { removidos }, [alvo])}`;
		return `Você comprou ${nomeDoAprimoramento(aprimoramento)}${contra}.`;
	}
	const saldo = lugares.find(({ id }) => id === eu)?.saldo ?? 0;
	const semSaldo = aprimoramentosAtivos(configuracao).every(
		(aprimoramento) =>
			impedimentoDaCompra(saldo, aprimoramento, configuracao.valorMinimo) !==
			null,
	);
	return semSaldo
		? "Seu saldo não dá para nenhum aprimoramento."
		: "Você não comprou nada.";
}

/** Mais nomes que isto não cabem no rodapé. */
const MAXIMO_DE_NOMES = 2;

/** Quem a fase ainda espera (APR-09): todos veem, e podem cobrar. */
export function quemFalta(
	visao: Quem,
	{ lugares, removidos }: Pick<VisaoMesa, "lugares" | "removidos">,
	{ escolheram }: Pick<VisaoCompras, "escolheram">,
): string {
	const faltam = lugares
		.filter(
			({ id, situacao }) => situacao === "ATIVO" && !escolheram.includes(id),
		)
		.map(({ id }) => id);
	if (faltam.length === 0) {
		return "";
	}
	return faltam.length > MAXIMO_DE_NOMES
		? `Faltam ${faltam.length} jogadores.`
		: `${faltam.length > 1 ? "Faltam" : "Falta"} ${nomes(visao, { removidos }, faltam)}.`;
}

/**
 * Se os saldos dos outros, na tela de quem lê, ainda não contam as compras
 * desta rodada (APR-09): os modais que os mostram avisam (CONF-03).
 */
export function comprasSecretas({
	fase,
	configuracao,
}: Pick<VisaoJogador, "fase" | "configuracao">): boolean {
	return (
		(fase === "COMPRAS" || fase === "APOSTAS") &&
		configuracao.aprimoramentos.length > 0
	);
}

/**
 * As compras fora da lista a cumprir: as que o app executa e os efeitos físicos
 * que não valem, porque foram anulados ou alguém saiu da rodada (APR-15).
 */
export function foraDaLista(
	compras: readonly CompraRevelada[],
): CompraRevelada[] {
	return compras.filter(
		({ aprimoramento, atingidos }) =>
			atingidos.length === 0 ||
			aprimoramentoDe(aprimoramento)?.efeito.tipo !== "FISICO",
	);
}
