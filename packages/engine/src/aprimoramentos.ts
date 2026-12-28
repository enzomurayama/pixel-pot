import { arredondar } from "./arredondamento.ts";
import type { CorFicha } from "./cores.ts";

/*
 * Os aprimoramentos são dados, não código (ARQ-05): o engine só sabe executar
 * os tipos de efeito, e o catálogo (seção 6.12) preenche os registros. O nome e
 * a descrição fazem parte do registro: são o único texto do engine.
 */

/** Quem o efeito atinge (APR-02). */
export type AlvoDoEfeito =
	| "COMPRADOR"
	| "UM_JOGADOR"
	| "TODOS_OS_OUTROS"
	/** Também o comprador e quem já saiu da rodada. */
	| "TODOS";

/**
 * O que o aprimoramento faz (APR-06): um dos tipos que o app executa (seção
 * 6.11), ou FISICO, que age nas cartas reais e o app só anuncia.
 */
export type Efeito =
	/** Do que levou do pote, em % (EFE-01). */
	| { tipo: "BONUS_VITORIA"; percentual: number }
	/** Do que pôs no pote, em % (EFE-02). */
	| { tipo: "SEGURO"; percentual: number }
	| { tipo: "BLOQUEAR_AUMENTO" }
	| { tipo: "ESCUDO" }
	| { tipo: "SABOTAGEM" }
	| { tipo: "REFLEXO" }
	| { tipo: "VOTO_DUPLO" }
	| { tipo: "FISICO" };

/**
 * De onde sai e para quem vai o dinheiro de cada tipo de efeito (APR-12); null
 * se ele não mexe em dinheiro. Só o bônus vem do banco: nenhum outro cria
 * dinheiro.
 */
export const DINHEIRO_DO_EFEITO = {
	BONUS_VITORIA: { origem: "BANCO", destino: "COMPRADOR" },
	SEGURO: { origem: "POTE", destino: "COMPRADOR" },
	BLOQUEAR_AUMENTO: null,
	ESCUDO: null,
	SABOTAGEM: null,
	REFLEXO: null,
	VOTO_DUPLO: null,
	FISICO: null,
} as const satisfies Record<
	Efeito["tipo"],
	{ origem: "POTE" | "BANCO"; destino: "COMPRADOR" } | null
>;

/**
 * Os alvos que cada tipo de efeito permite (seção 6.11); o físico age nas
 * cartas, e pode atingir qualquer um (APR-02).
 */
export const ALVOS_DO_EFEITO: Record<Efeito["tipo"], readonly AlvoDoEfeito[]> =
	{
		BONUS_VITORIA: ["COMPRADOR"],
		SEGURO: ["COMPRADOR"],
		BLOQUEAR_AUMENTO: ["UM_JOGADOR", "TODOS_OS_OUTROS"],
		ESCUDO: ["COMPRADOR"],
		SABOTAGEM: ["UM_JOGADOR"],
		REFLEXO: ["COMPRADOR"],
		VOTO_DUPLO: ["COMPRADOR"],
		FISICO: ["COMPRADOR", "UM_JOGADOR", "TODOS_OS_OUTROS", "TODOS"],
	};

/** Os ícones que o líder pode dar a um personalizado (PERS-11). */
export const ICONES_GENERICOS = [
	"pocao",
	"bola-de-cristal",
	"caveira",
	"aviao-de-papel",
	"relogio",
	"coracao",
	"trofeu",
	"lixeira",
	"estrela",
	"pato",
] as const;

export type IconeGenerico = (typeof ICONES_GENERICOS)[number];

export type Aprimoramento = {
	id: string;
	nome: string;
	descricao: string;
	/** Em múltiplos do valor mínimo, em passos de 0,5 (PERS-12, PERS-09). */
	precoMultiplo: number;
	alvo: AlvoDoEfeito;
	efeito: Efeito;
} & (
	| { origem: "padrao" }
	/** Criado pelo líder: o ícone e a cor dele são os que o líder escolheu. */
	| { origem: "personalizado"; icone: IconeGenerico; cor: CorFicha }
);

const descricaoDoBonus = (percentual: number) =>
	`Se você vencer a rodada, recebe ${percentual}% a mais do que levou do pote, pago pelo banco.`;
const descricaoDoSeguro = (percentual: number) =>
	`Se você perder a rodada, recupera ${percentual}% do que pôs no pote.`;

const DE_FABRICA: Omit<Aprimoramento, "origem">[] = [
	// CAT-01
	{
		id: "pote-gordo",
		nome: "Pote gordo",
		descricao: descricaoDoBonus(20),
		precoMultiplo: 2,
		alvo: "COMPRADOR",
		efeito: { tipo: "BONUS_VITORIA", percentual: 20 },
	},
	// CAT-02
	{
		id: "seguro",
		nome: "Seguro",
		descricao: descricaoDoSeguro(20),
		precoMultiplo: 2,
		alvo: "COMPRADOR",
		efeito: { tipo: "SEGURO", percentual: 20 },
	},
	// CAT-03
	{
		id: "cadeado",
		nome: "Cadeado",
		descricao:
			"O jogador escolhido só pode passar, cobrir ou sair nesta rodada; ele pode cobrir qualquer aposta, até o máximo, mas não aumentar.",
		precoMultiplo: 1,
		alvo: "UM_JOGADOR",
		efeito: { tipo: "BLOQUEAR_AUMENTO" },
	},
	// CAT-04
	{
		id: "cadeado-geral",
		nome: "Cadeado geral",
		descricao:
			"Todos os outros jogadores só podem passar, cobrir ou sair nesta rodada; podem cobrir qualquer aposta, mas não aumentar.",
		precoMultiplo: 3,
		alvo: "TODOS_OS_OUTROS",
		efeito: { tipo: "BLOQUEAR_AUMENTO" },
	},
	// CAT-05
	{
		id: "escudo",
		nome: "Escudo",
		descricao: "Anula qualquer aprimoramento que atinja você nesta rodada.",
		precoMultiplo: 1.5,
		alvo: "COMPRADOR",
		efeito: { tipo: "ESCUDO" },
	},
	// CAT-06
	{
		id: "sabotagem",
		nome: "Sabotagem",
		descricao:
			"Anula o aprimoramento que o jogador escolhido comprou nesta rodada, sem devolver o dinheiro dele.",
		precoMultiplo: 2,
		alvo: "UM_JOGADOR",
		efeito: { tipo: "SABOTAGEM" },
	},
	// CAT-07
	{
		id: "espelho",
		nome: "Espelho",
		descricao:
			"Aprimoramentos lançados só contra você voltam para quem os comprou; os lançados contra vários jogadores só deixam de atingir você.",
		precoMultiplo: 2.5,
		alvo: "COMPRADOR",
		efeito: { tipo: "REFLEXO" },
	},
	// CAT-08
	{
		id: "voz-dupla",
		nome: "Voz dupla",
		descricao: "Seu voto vale 2 nas votações desta rodada.",
		precoMultiplo: 0.5,
		alvo: "COMPRADOR",
		efeito: { tipo: "VOTO_DUPLO" },
	},
	// CAT-09
	{
		id: "gira-a-mesa",
		nome: "Gira a mesa",
		descricao:
			"Todos os jogadores sem escudo nem espelho passam a mão inteira para o próximo, no sentido dos turnos.",
		precoMultiplo: 3,
		alvo: "TODOS",
		efeito: { tipo: "FISICO" },
	},
	// CAT-10
	{
		id: "rodada-de-compra",
		nome: "Rodada de compra",
		descricao:
			"Todos os jogadores sem escudo nem espelho compram 2 cartas, um de cada vez, na ordem dos turnos.",
		precoMultiplo: 1,
		alvo: "TODOS",
		efeito: { tipo: "FISICO" },
	},
	// CAT-11
	{
		id: "carta-aberta",
		nome: "Carta aberta",
		descricao:
			"O jogador escolhido joga a rodada real com uma carta da mão, à escolha dele, virada para cima.",
		precoMultiplo: 1.5,
		alvo: "UM_JOGADOR",
		efeito: { tipo: "FISICO" },
	},
	// CAT-12
	{
		id: "passa-uma",
		nome: "Passa uma",
		descricao:
			"Todos os jogadores sem escudo nem espelho passam uma carta, à escolha, para o próximo, no sentido dos turnos.",
		precoMultiplo: 1,
		alvo: "TODOS",
		efeito: { tipo: "FISICO" },
	},
	// CAT-13
	{
		id: "descarte-e-compra",
		nome: "Descarte e compra",
		descricao: "Você descarta até 2 cartas da mão e compra o mesmo número.",
		precoMultiplo: 1.5,
		alvo: "COMPRADOR",
		efeito: { tipo: "FISICO" },
	},
];

/** O catálogo de fábrica (CAT-01 a CAT-13), na ordem da especificação. */
export const CATALOGO: readonly Aprimoramento[] = DE_FABRICA.map(
	(aprimoramento) => ({ ...aprimoramento, origem: "padrao" }),
);

/**
 * O que faz um efeito que o app executa, para o texto nunca dizer outra coisa
 * (PERS-03): a descrição do oficial com o mesmo tipo e o mesmo alvo, com o
 * percentual pedido.
 */
export function descricaoDoEfeito(efeito: Efeito, alvo: AlvoDoEfeito): string {
	switch (efeito.tipo) {
		case "BONUS_VITORIA":
			return descricaoDoBonus(efeito.percentual);
		case "SEGURO":
			return descricaoDoSeguro(efeito.percentual);
		default:
			return (
				DE_FABRICA.find(
					(oficial) =>
						oficial.efeito.tipo === efeito.tipo && oficial.alvo === alvo,
				)?.descricao ?? ""
			);
	}
}

/**
 * O preço em dinheiro (PERS-12, VEN-07): o múltiplo do valor mínimo, ao inteiro
 * mais próximo, com ,5 para cima, e nunca abaixo de 1. A conta é em meios, para
 * só passar por inteiros.
 */
export function precoDe(
	{ precoMultiplo }: Pick<Aprimoramento, "precoMultiplo">,
	valorMinimo: number,
): number {
	return Math.max(
		1,
		arredondar(precoMultiplo * 2 * valorMinimo, 2, "MAIS_PROXIMO"),
	);
}
