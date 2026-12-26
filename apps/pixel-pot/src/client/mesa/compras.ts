import {
	type Aprimoramento,
	aprimoramentoDaSala,
	aprimoramentosAtivos,
	type CompraRevelada,
	type EfeitoACumprir,
	type IdJogador,
	impedimentoDaCompra,
	type Pagamentos,
	type VisaoCompras,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { dinheiro } from "../dinheiro.ts";
import { frase, nomes } from "./resultado.ts";

/*
 * O que a tela diz das compras (APR-04, APR-09, APR-11), sem a tela. Quem lê é
 * "você"; os outros, pelo apelido.
 */

type Quem = Pick<VisaoJogador, "jogadores" | "eu">;
/** Os aprimoramentos são os da sala: os oficiais e os personalizados. */
type Sala = Pick<VisaoJogador, "configuracao">;

/** O registro de um aprimoramento da sala; undefined para um id que ela não tem. */
export function aprimoramentoDe(
	{ configuracao }: Sala,
	id: string,
): Aprimoramento | undefined {
	return aprimoramentoDaSala(configuracao, id);
}

export function nomeDoAprimoramento(sala: Sala, id: string): string {
	return aprimoramentoDe(sala, id)?.nome ?? "Aprimoramento";
}

/**
 * As compras seguidas do mesmo aprimoramento, juntas: a descrição dele aparece
 * uma vez só. Elas chegam na ordem da sala, e as iguais, lado a lado.
 */
export function porAprimoramento<T extends { aprimoramento: string }>(
	compras: readonly T[],
): [T, ...T[]][] {
	const grupos: [T, ...T[]][] = [];
	for (const compra of compras) {
		const ultimo = grupos.at(-1);
		if (ultimo?.[0].aprimoramento === compra.aprimoramento) {
			ultimo.push(compra);
		} else {
			grupos.push([compra]);
		}
	}
	return grupos;
}

/** "Ana", "Ana e você" ou "Ana contra Beto". */
export function quemContraQuem(
	visao: Quem,
	mesa: Pick<VisaoMesa, "removidos">,
	compradores: readonly IdJogador[],
	alvo: IdJogador | null,
): string {
	// EFE-06: um efeito refletido volta para quem o comprou. Se outros também
	// miraram a mesma pessoa, "contra" é só deles.
	const diretos = compradores.filter((id) => id !== alvo);
	if (alvo === null || diretos.length === 0) {
		return frase(nomes(visao, mesa, compradores));
	}
	return `${frase(nomes(visao, mesa, diretos))} contra ${nomes(visao, mesa, [alvo])}`;
}

/** O que houve com uma compra que não valeu; null se valeu (EFE-05, APR-15). */
const NAO_VALEU: Record<CompraRevelada["situacao"], string | null> = {
	VALE: null,
	ANULADA: "anulada",
	REFLETIDA: "refletida",
	SABOTADA: "sabotada",
	SEM_EFEITO: "sem efeito",
};

export function naoValeu(situacao: CompraRevelada["situacao"]): string | null {
	return NAO_VALEU[situacao];
}

/**
 * O que quem lê pode saber da própria compra: antes da revelação, só que a fez,
 * e não que ela está valendo (EFE-09).
 */
export function situacaoDaMinhaCompra(
	{ eu }: Pick<VisaoJogador, "eu">,
	{ comprasReveladas }: Pick<VisaoMesa, "comprasReveladas">,
): string {
	if (comprasReveladas === null) {
		return "Ninguém sabe o que você comprou até as apostas fecharem.";
	}
	const minha = comprasReveladas.find(({ comprador }) => comprador === eu);
	const problema = minha ? naoValeu(minha.situacao) : null;
	if (problema === null) {
		return "Valeu nesta rodada.";
	}
	return `Ela ${minha?.situacao === "SEM_EFEITO" ? "ficou" : "foi"} ${problema}.`;
}

/**
 * Quem cumpre um efeito físico, já sem quem tem escudo ou espelho (APR-15):
 * "" quando "quem comprou contra quem" já diz.
 */
export function quemCumpre(
	visao: Quem & Sala,
	{ removidos }: Pick<VisaoMesa, "removidos">,
	{ aprimoramento, compradores, alvo, participantes }: EfeitoACumprir,
	/** Quem estava na partida quando o efeito foi cumprido. */
	naPartida: readonly IdJogador[],
): string {
	const miraEm = aprimoramentoDe(visao, aprimoramento)?.alvo;
	if (miraEm === "TODOS" || miraEm === "TODOS_OS_OUTROS") {
		const [todos, chamados] =
			miraEm === "TODOS"
				? ["Todos", naPartida]
				: [
						"Todos os outros",
						naPartida.filter((id) => !compradores.includes(id)),
					];
		const fora = chamados.filter((id) => !participantes.includes(id));
		return fora.length === 0
			? `${todos} participam.`
			: `${todos} participam, menos ${nomes(visao, { removidos }, fora)}.`;
	}
	if (alvo === null || !compradores.includes(alvo)) {
		return "";
	}
	// EFE-06: o efeito refletido, sozinho ou junto com o de quem mirou a pessoa.
	const quem = nomes(visao, { removidos }, [alvo]);
	return compradores.length === 1
		? `Refletida: quem cumpre é ${quem}.`
		: `${frase(quem)} também comprou, e o efeito voltou refletido.`;
}

/** Quem ainda está na partida. */
export function quemEstaNaPartida({
	lugares,
}: Pick<VisaoMesa, "lugares">): IdJogador[] {
	return lugares
		.filter(({ situacao }) => situacao !== "ELIMINADO")
		.map(({ id }) => id);
}

/** Se quem lê comprou um aprimoramento deste tipo nesta rodada. */
export function compreiUm(
	sala: Sala,
	{ minhaCompra }: Pick<VisaoMesa, "minhaCompra">,
	tipo: Aprimoramento["efeito"]["tipo"],
): boolean {
	return (
		aprimoramentoDe(sala, minhaCompra?.aprimoramento ?? "")?.efeito.tipo ===
		tipo
	);
}

/** Os seguros e os bônus de uma rodada (EFE-01, EFE-02), uma frase cada um. */
export function pagosPelosEfeitos(
	visao: Quem,
	mesa: Pick<VisaoMesa, "removidos">,
	{ seguros, bonus }: Pick<Pagamentos, "seguros" | "bonus">,
	/** Num modal que ainda não foi confirmado. */
	previsto = false,
): string[] {
	const quem = (id: IdJogador) => nomes(visao, mesa, [id]);
	return [
		...seguros.map(
			({ id, valor }) =>
				`Seguro: ${quem(id)} ${previsto ? "recupera" : "recuperou"} ${dinheiro(valor)} do pote.`,
		),
		...bonus.map(
			({ id, valor }) =>
				`Bônus de vitória: ${quem(id)} ${previsto ? "recebe" : "recebeu"} mais ${dinheiro(valor)} do banco.`,
		),
	];
}

/** "Você comprou Carta aberta contra Ana."; "" se nada. */
export function oQueComprei(
	visao: Quem & Sala,
	{ minhaCompra, removidos }: Pick<VisaoMesa, "minhaCompra" | "removidos">,
): string {
	if (minhaCompra === null) {
		return "";
	}
	const { aprimoramento, alvo } = minhaCompra;
	const contra =
		alvo === null ? "" : ` contra ${nomes(visao, { removidos }, [alvo])}`;
	return `Você comprou ${nomeDoAprimoramento(visao, aprimoramento)}${contra}.`;
}

/** O que quem lê escolheu nesta fase; "" para quem não está na rodada. */
export function minhaEscolha(
	{ eu, jogadores, configuracao }: Quem & Sala,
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
		return oQueComprei(
			{ eu, jogadores, configuracao },
			{ minhaCompra, removidos },
		);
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
	sala: Sala,
	compras: readonly CompraRevelada[],
): CompraRevelada[] {
	return compras.filter(
		({ aprimoramento, atingidos }) =>
			atingidos.length === 0 ||
			aprimoramentoDe(sala, aprimoramento)?.efeito.tipo !== "FISICO",
	);
}
