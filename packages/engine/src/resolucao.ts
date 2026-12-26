import { type Aprimoramento, DINHEIRO_DO_EFEITO } from "./aprimoramentos.ts";
import type {
	Compra,
	CompraRevelada,
	IdJogador,
	Mesa,
	Rodada,
} from "./estado.ts";
import { ativosDa, type EstadoEmRodada } from "./mesa.ts";
import {
	aprimoramentoDaSala,
	aprimoramentosDaSala,
	type ListaDaSala,
} from "./personalizados.ts";

/*
 * A resolução das compras (EFE-08): o que aconteceu com cada uma, e quem ela
 * atinge. É feita uma vez, quando a fase de compras fecha, e guardada na
 * rodada. Depois, só muda o que ainda vai agir, quando alguém sai da rodada
 * (APR-16, APR-17).
 */

/** A compra que um jogador fez nesta rodada; null se nenhuma (ainda). */
export function compraDe(
	rodada: Rodada | null,
	jogador: IdJogador | null,
): Compra | null {
	return (
		rodada?.compras?.escolhas.find(({ id }) => id === jogador)?.compra ?? null
	);
}

type CompraFeita = {
	comprador: IdJogador;
	aprimoramento: Aprimoramento;
	alvo: IdJogador | null;
};

/**
 * As compras da rodada, na ordem dos aprimoramentos da sala e, nela, na de ação
 * (APR-11, APR-15).
 */
function comprasFeitas(
	configuracao: ListaDaSala,
	rodada: Rodada,
): CompraFeita[] {
	return aprimoramentosDaSala(configuracao).flatMap((aprimoramento) =>
		rodada.participantes.flatMap(({ id }) => {
			const compra = compraDe(rodada, id);
			return compra?.aprimoramento === aprimoramento.id
				? [{ comprador: id, aprimoramento, alvo: compra.alvo }]
				: [];
		}),
	);
}

/**
 * Resolve as compras, na ordem da EFE-08: os escudos e os reflexos valem
 * primeiro, as sabotagens anulam as compras-alvo, e o resto passa a valer, já
 * filtrado por eles.
 */
export function resolverCompras(
	configuracao: ListaDaSala,
	{ lugares, rodada }: Mesa & { rodada: Rodada },
): CompraRevelada[] {
	const feitas = comprasFeitas(configuracao, rodada);
	const naRodada = ativosDa(rodada).map(({ id }) => id);
	const naPartida = rodada.participantes
		.map(({ id }) => id)
		.filter((id) => lugares.some((l) => l.id === id && !l.eliminado));
	const donosDe = (tipo: "ESCUDO" | "REFLEXO") =>
		feitas
			.filter(({ aprimoramento }) => aprimoramento.efeito.tipo === tipo)
			.map(({ comprador }) => comprador);
	const escudos = donosDe("ESCUDO");
	const reflexos = donosDe("REFLEXO");

	/** A situação e os atingidos, sem contar as sabotagens. */
	const mirar = ({
		comprador,
		aprimoramento,
		alvo,
	}: CompraFeita): Pick<CompraRevelada, "situacao" | "atingidos"> => {
		const valendo = (atingidos: IdJogador[]) =>
			atingidos.length > 0
				? { situacao: "VALE" as const, atingidos }
				: { situacao: "SEM_EFEITO" as const, atingidos };
		switch (aprimoramento.alvo) {
			case "COMPRADOR":
				return valendo(naRodada.filter((id) => id === comprador));
			case "UM_JOGADOR": {
				if (alvo === null || !naRodada.includes(alvo)) {
					return valendo([]);
				}
				if (escudos.includes(alvo)) {
					return { situacao: "ANULADA", atingidos: [] };
				}
				return reflexos.includes(alvo)
					? {
							situacao: "REFLETIDA",
							// EFE-12: quem comprou um efeito ofensivo nunca tem proteção.
							atingidos: naRodada.filter((id) => id === comprador),
						}
					: valendo([alvo]);
			}
			case "TODOS_OS_OUTROS":
			case "TODOS": {
				const mirados =
					aprimoramento.alvo === "TODOS"
						? naPartida
						: naRodada.filter((id) => id !== comprador);
				const atingidos = mirados.filter(
					(id) => !escudos.includes(id) && !reflexos.includes(id),
				);
				return atingidos.length === 0 && mirados.length > 0
					? { situacao: "ANULADA", atingidos }
					: valendo(atingidos);
			}
		}
	};

	const miradas = feitas.map((feita) => ({ ...feita, ...mirar(feita) }));
	const sabotados = miradas
		.filter(
			({ aprimoramento, situacao }) =>
				aprimoramento.efeito.tipo === "SABOTAGEM" && situacao === "VALE",
		)
		.flatMap(({ atingidos }) => atingidos);
	return miradas.map(
		({ comprador, aprimoramento, alvo, situacao, atingidos }) => {
			const compra = { comprador, aprimoramento: aprimoramento.id, alvo };
			if (aprimoramento.efeito.tipo !== "SABOTAGEM") {
				return sabotados.includes(comprador)
					? { ...compra, situacao: "SABOTADA", atingidos: [] }
					: { ...compra, situacao, atingidos };
			}
			// EFE-09: refletida, contra outra sabotagem ou contra quem não comprou,
			// ela não faz nada.
			const anulou = miradas.some(
				(outra) =>
					outra.aprimoramento.efeito.tipo !== "SABOTAGEM" &&
					atingidos.includes(outra.comprador),
			);
			return situacao === "VALE" && !anulou
				? { ...compra, situacao: "SEM_EFEITO", atingidos: [] }
				: { ...compra, situacao, atingidos: anulou ? atingidos : [] };
		},
	);
}

/**
 * As compras da rodada como estão agora. O que já agiu quando a fase de compras
 * fechou não muda mais; o que ainda vai agir deixa de valer para quem saiu da
 * rodada (APR-16, APR-17). Os efeitos físicos agem antes da rodada real: depois
 * que ela começa, também não mudam (APR-15).
 */
export function comprasDaRodada({
	fase,
	mesa,
	configuracao,
}: Pick<EstadoEmRodada, "fase" | "mesa" | "configuracao">): CompraRevelada[] {
	const { compras } = mesa.rodada;
	if (compras === null) {
		return [];
	}
	const naRodada = ativosDa(mesa.rodada).map(({ id }) => id);
	const resolvidas = compras.resolvidas ?? resolverCompras(configuracao, mesa);
	return resolvidas.map((compra) => {
		const { efeito, alvo } = registroDe(configuracao, compra);
		const jaAgiu =
			efeito.tipo === "FISICO"
				? fase === "RODADA_REAL"
				: JA_AGIU.has(efeito.tipo);
		if (jaAgiu || compra.atingidos.length === 0) {
			return compra;
		}
		// APR-16: "todos" inclui quem saiu da rodada, mas não da partida.
		const atingidos = compra.atingidos.filter((id) =>
			alvo === "TODOS"
				? mesa.lugares.some((lugar) => lugar.id === id && !lugar.eliminado)
				: naRodada.includes(id),
		);
		return atingidos.length > 0
			? { ...compra, atingidos }
			: { ...compra, situacao: "SEM_EFEITO", atingidos };
	});
}

/** O que age quando a fase de compras fecha (EFE-08, APR-10, APR-17). */
const JA_AGIU: ReadonlySet<Aprimoramento["efeito"]["tipo"]> = new Set([
	"BLOQUEAR_AUMENTO",
	"ESCUDO",
	"SABOTAGEM",
	"REFLEXO",
]);

/**
 * As compras no resultado de uma rodada que acabou: sem a rodada real, os
 * efeitos físicos não chegaram a ser cumpridos; na anulada, os que mexem em
 * dinheiro não se aplicam (VEN-06).
 */
export function comprasNoResultado(
	estado: EstadoEmRodada,
	anulada: boolean,
): CompraRevelada[] {
	return comprasDaRodada(estado).map((compra) => {
		const { tipo } = registroDe(estado.configuracao, compra).efeito;
		const naoAgiu =
			(tipo === "FISICO" && estado.fase !== "RODADA_REAL") ||
			(DINHEIRO_DO_EFEITO[tipo] !== null && anulada);
		return naoAgiu && compra.atingidos.length > 0
			? { ...compra, situacao: "SEM_EFEITO", atingidos: [] }
			: compra;
	});
}

/**
 * O registro do que foi comprado. Sempre existe: a lista da sala só muda no
 * lobby, sem nenhuma compra guardada (PERS-06).
 */
export function registroDe(
	configuracao: ListaDaSala,
	{ aprimoramento }: CompraRevelada,
): Aprimoramento {
	return aprimoramentoDaSala(configuracao, aprimoramento) as Aprimoramento;
}

/** Quem um tipo de efeito atinge agora, sem repetir (APR-14). */
function atingidosPor(
	estado: EstadoEmRodada,
	tipo: Aprimoramento["efeito"]["tipo"],
): Set<IdJogador> {
	return new Set(
		comprasDaRodada(estado)
			.filter(
				(compra) =>
					registroDe(estado.configuracao, compra).efeito.tipo === tipo,
			)
			.flatMap(({ atingidos }) => atingidos),
	);
}

/** EFE-03: só passa, cobre ou sai nesta rodada. */
export function aumentoBloqueado(
	estado: EstadoEmRodada,
	jogador: IdJogador,
): boolean {
	return atingidosPor(estado, "BLOQUEAR_AUMENTO").has(jogador);
}

/** EFE-07: quanto vale o voto do jogador nas votações desta rodada. */
export function pesoDoVoto(estado: EstadoEmRodada, jogador: IdJogador): 1 | 2 {
	return atingidosPor(estado, "VOTO_DUPLO").has(jogador) ? 2 : 1;
}

/** Um efeito físico a cumprir antes da rodada real (APR-15). */
export type EfeitoACumprir = {
	aprimoramento: string;
	/** Mais de um, se compraram o mesmo contra o mesmo alvo (APR-14). */
	compradores: IdJogador[];
	/** O alvo de um jogador; se foi refletido, quem o comprou (EFE-06). */
	alvo: IdJogador | null;
	/** Quem o cumpre, na ordem de ação, já sem quem tem escudo ou espelho. */
	participantes: IdJogador[];
};

/** Os efeitos físicos que valem, uma vez cada um contra cada alvo (APR-14). */
export function efeitosACumprir(
	configuracao: ListaDaSala,
	compras: readonly CompraRevelada[],
): EfeitoACumprir[] {
	const efeitos: EfeitoACumprir[] = [];
	for (const compra of compras) {
		const { aprimoramento, comprador, atingidos } = compra;
		const { efeito, alvo } = registroDe(configuracao, compra);
		if (efeito.tipo !== "FISICO" || atingidos.length === 0) {
			continue;
		}
		const repetido = efeitos.find(
			(outro) =>
				outro.aprimoramento === aprimoramento &&
				outro.participantes.join() === atingidos.join(),
		);
		if (repetido) {
			repetido.compradores.push(comprador);
		} else {
			efeitos.push({
				aprimoramento,
				compradores: [comprador],
				alvo: alvo === "UM_JOGADOR" ? (atingidos[0] ?? null) : null,
				participantes: atingidos,
			});
		}
	}
	return efeitos;
}
