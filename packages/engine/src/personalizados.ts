import { z } from "zod";
import {
	ALVOS_DO_EFEITO,
	type Aprimoramento,
	CATALOGO,
	descricaoDoEfeito,
	ICONES_GENERICOS,
} from "./aprimoramentos.ts";
import { esquemaCorFicha } from "./cores.ts";
import { naTela, textoValido } from "./texto.ts";

/*
 * Os aprimoramentos que o líder cria, e valem só na sala (PERS-02), e os que
 * existem nela: os do catálogo e, depois deles, os personalizados.
 */

/** Os limites de um personalizado (PERS-09, seção 6.11). */
export const LIMITES_DO_PERSONALIZADO = {
	porSala: 20,
	/** Em caracteres. */
	nome: 30,
	descricao: 140,
	/** Em múltiplos do valor mínimo. */
	preco: { minimo: 0.5, maximo: 1_000, passo: 0.5, inicial: 1 },
	/** Em %. */
	percentual: {
		BONUS_VITORIA: { minimo: 10, maximo: 100 },
		SEGURO: { minimo: 10, maximo: 50 },
		passo: 5,
		inicial: 20,
	},
} as const;

const { preco, percentual } = LIMITES_DO_PERSONALIZADO;

/** Guardado em NFC, como o apelido. */
const texto = (maximo: number) =>
	z
		.string()
		.normalize("NFC")
		.refine((valor) => textoValido(valor, maximo));

const percentualDe = ({ minimo, maximo }: { minimo: number; maximo: number }) =>
	z.number().int().min(minimo).max(maximo).multipleOf(percentual.passo);

const comum = {
	/** Criado por quem o envia (`novoIdDePersonalizado`), e fixo depois. */
	id: z.string().regex(/^[a-z0-9-]{1,36}$/),
	nome: texto(LIMITES_DO_PERSONALIZADO.nome),
	precoMultiplo: z
		.number()
		.min(preco.minimo)
		.max(preco.maximo)
		.multipleOf(preco.passo),
	alvo: z.enum(["COMPRADOR", "UM_JOGADOR", "TODOS_OS_OUTROS", "TODOS"]),
	icone: z.enum(ICONES_GENERICOS),
	cor: esquemaCorFicha,
};

/**
 * Um personalizado como a sala o guarda (PERS-03): o físico tem a descrição que
 * o líder escreveu; a do financeiro sai do efeito, e não é guardada.
 */
export const esquemaPersonalizado = z
	.union([
		z.object({
			...comum,
			descricao: texto(LIMITES_DO_PERSONALIZADO.descricao),
			efeito: z.object({ tipo: z.literal("FISICO") }),
		}),
		z.object({
			...comum,
			// PERS-04: só os tipos que o engine sabe executar.
			efeito: z.discriminatedUnion("tipo", [
				z.object({
					tipo: z.literal("BONUS_VITORIA"),
					percentual: percentualDe(percentual.BONUS_VITORIA),
				}),
				z.object({
					tipo: z.literal("SEGURO"),
					percentual: percentualDe(percentual.SEGURO),
				}),
				z.object({ tipo: z.literal("BLOQUEAR_AUMENTO") }),
				z.object({ tipo: z.literal("ESCUDO") }),
				z.object({ tipo: z.literal("SABOTAGEM") }),
				z.object({ tipo: z.literal("REFLEXO") }),
				z.object({ tipo: z.literal("VOTO_DUPLO") }),
			]),
		}),
	])
	.refine(({ efeito, alvo }) => ALVOS_DO_EFEITO[efeito.tipo].includes(alvo), {
		path: ["alvo"],
	});

export type Personalizado = z.infer<typeof esquemaPersonalizado>;

/** O registro de um personalizado, como os do catálogo (ARQ-05). */
export function registroDoPersonalizado(
	personalizado: Personalizado,
): Aprimoramento {
	return {
		...personalizado,
		descricao:
			"descricao" in personalizado
				? personalizado.descricao
				: descricaoDoEfeito(personalizado.efeito, personalizado.alvo),
		origem: "personalizado",
	};
}

/** O que diz quais aprimoramentos a sala tem: um pedaço da configuração. */
export type ListaDaSala = { personalizados: readonly Personalizado[] };

/** O que diz quais deles estão ligados. */
type ListaComLigados = ListaDaSala & { aprimoramentos: readonly string[] };

/**
 * Todos os que existem na sala, ligados ou não (PERS-05): os do catálogo e
 * depois os personalizados, na ordem em que foram criados (APR-15).
 */
export function aprimoramentosDaSala({
	personalizados,
}: ListaDaSala): Aprimoramento[] {
	return [...CATALOGO, ...personalizados.map(registroDoPersonalizado)];
}

/** Um aprimoramento da sala, pelo id; undefined se ela não tem nenhum assim. */
export function aprimoramentoDaSala(
	sala: ListaDaSala,
	id: string,
): Aprimoramento | undefined {
	return aprimoramentosDaSala(sala).find(
		(aprimoramento) => aprimoramento.id === id,
	);
}

/** Os ligados na sala, na mesma ordem (PERS-01). */
export function aprimoramentosAtivos(
	configuracao: ListaComLigados,
): Aprimoramento[] {
	return aprimoramentosDaSala(configuracao).filter(({ id }) =>
		configuracao.aprimoramentos.includes(id),
	);
}

/** Se os ligados existem na sala, sem repetir nenhum. */
export function ligadosValidos(sala: ListaComLigados): boolean {
	const { aprimoramentos: ids } = sala;
	const existem = aprimoramentosDaSala(sala).map(({ id }) => id);
	return semRepetir(ids) && ids.every((id) => existem.includes(id));
}

/**
 * PERS-09: se nenhum personalizado tem o id ou o nome de outro aprimoramento da
 * sala, também dos oficiais desligados. Os nomes se comparam como os apelidos.
 */
export function personalizadosDistintos(
	personalizados: readonly Personalizado[],
): boolean {
	const todos = [...CATALOGO, ...personalizados];
	return (
		semRepetir(todos.map(({ id }) => id)) &&
		semRepetir(todos.map(({ nome }) => naTela(nome)))
	);
}

/**
 * Se o nome já é de outro aprimoramento da sala (PERS-09), para o formulário
 * dizer qual campo está errado. `id` é o do que está sendo editado.
 */
export function nomeDeAprimoramentoEmUso(
	sala: ListaDaSala,
	nome: string,
	id?: string,
): boolean {
	return aprimoramentosDaSala(sala).some(
		(outro) => outro.id !== id && naTela(outro.nome) === naTela(nome),
	);
}

/** Um id livre na sala, para um personalizado novo. */
export function novoIdDePersonalizado({ personalizados }: ListaDaSala): string {
	const numeros = personalizados.map(({ id }) =>
		Number(/^personalizado-(\d+)$/.exec(id)?.[1] ?? 0),
	);
	return `personalizado-${Math.max(0, ...numeros) + 1}`;
}

function semRepetir(valores: readonly string[]): boolean {
	return new Set(valores).size === valores.length;
}
