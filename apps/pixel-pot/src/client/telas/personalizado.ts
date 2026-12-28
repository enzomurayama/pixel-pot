import {
	ALVOS_DO_EFEITO,
	type AlvoDoEfeito,
	type Aprimoramento,
	type Configuracao,
	type CorFicha,
	type Efeito,
	esquemaPersonalizado,
	type IconeGenerico,
	LIMITES_DO_PERSONALIZADO,
	nomeDeAprimoramentoEmUso,
	type Personalizado,
	precoDe,
	registroDoPersonalizado,
	textoValido,
} from "@pixel-pot/engine";
import { dinheiro, inteiroDigitado, multiploDigitado } from "../dinheiro.ts";
import { precoPorExtenso } from "../pecas/aprimoramentos.ts";

/*
 * O formulário de um personalizado, sem a tela (PERS-02, PERS-03, PERS-09): o
 * que o líder digitou, o que está errado em cada campo e o registro pronto.
 */

export type TipoFinanceiro = Exclude<Efeito["tipo"], "FISICO">;

/** Os tipos que o app executa (PERS-04), como o líder os vê. */
export const EFEITOS_FINANCEIROS = {
	BONUS_VITORIA: "Bônus de vitória",
	SEGURO: "Seguro",
	BLOQUEAR_AUMENTO: "Bloquear aumento",
	ESCUDO: "Escudo",
	SABOTAGEM: "Sabotagem",
	REFLEXO: "Reflexo",
	VOTO_DUPLO: "Voto duplo",
} as const satisfies Record<TipoFinanceiro, string>;

export const NOMES_DOS_ALVOS: Record<AlvoDoEfeito, string> = {
	COMPRADOR: "Quem compra",
	UM_JOGADOR: "Um jogador",
	TODOS_OS_OUTROS: "Todos os outros",
	TODOS: "Todos",
};

/**
 * O que está no formulário. Trocar o tipo não apaga o que só vale para o outro:
 * quem se arrepende encontra tudo como deixou.
 */
export type Campos = {
	fisico: boolean;
	nome: string;
	descricao: string;
	efeito: TipoFinanceiro;
	percentual: string;
	alvo: AlvoDoEfeito;
	preco: string;
	icone: IconeGenerico;
	cor: CorFicha;
};

const { preco, percentual } = LIMITES_DO_PERSONALIZADO;

/** Os campos de um novo (PERS-07: o preço começa em 1x) ou do que se edita. */
export function camposDe(personalizado?: Personalizado): Campos {
	const vazio: Campos = {
		fisico: true,
		nome: "",
		descricao: "",
		efeito: "BONUS_VITORIA",
		percentual: String(percentual.inicial),
		alvo: "COMPRADOR",
		preco: String(preco.inicial),
		icone: "pocao",
		cor: "ouro",
	};
	if (personalizado === undefined) {
		return vazio;
	}
	const { nome, alvo, efeito, precoMultiplo, icone, cor } = personalizado;
	return {
		...vazio,
		nome,
		alvo,
		icone,
		cor,
		preco: dinheiro(precoMultiplo),
		...("descricao" in personalizado && { descricao: personalizado.descricao }),
		...(efeito.tipo !== "FISICO" && { fisico: false, efeito: efeito.tipo }),
		...("percentual" in efeito && { percentual: String(efeito.percentual) }),
	};
}

/** Os alvos que o efeito escolhido permite (seção 6.11). */
export function alvosDe({
	fisico,
	efeito,
}: Pick<Campos, "fisico" | "efeito">): readonly AlvoDoEfeito[] {
	return ALVOS_DO_EFEITO[fisico ? "FISICO" : efeito];
}

/** O alvo escolhido, ou o primeiro que o efeito permite. */
export function alvoDe(campos: Campos): AlvoDoEfeito {
	const alvos = alvosDe(campos);
	return alvos.includes(campos.alvo) ? campos.alvo : (alvos[0] ?? "COMPRADOR");
}

/** A faixa do percentual do efeito escolhido; null se ele não tem um. */
export function faixaDoPercentual({
	fisico,
	efeito,
}: Pick<Campos, "fisico" | "efeito">) {
	return !fisico && (efeito === "BONUS_VITORIA" || efeito === "SEGURO")
		? { ...percentual[efeito], passo: percentual.passo }
		: null;
}

type Faixa = { minimo: number; maximo: number; passo: number };

const naFaixa = (valor: number | null, { minimo, maximo, passo }: Faixa) =>
	valor !== null &&
	valor >= minimo &&
	valor <= maximo &&
	Number.isInteger(valor / passo);

/** Um passo para cima ou para baixo, por escrito, sem sair da faixa. */
export function andar(
	valor: number | null,
	sentido: 1 | -1,
	{ minimo, maximo, passo }: Faixa,
): string {
	const atual = (valor ?? minimo) / passo;
	// Um valor fora dos passos vai para o próximo deles, naquele sentido.
	const novo =
		valor === null
			? atual
			: sentido === 1
				? Math.floor(atual) + 1
				: Math.ceil(atual) - 1;
	return dinheiro(Math.min(maximo, Math.max(minimo, novo * passo)));
}

export type CampoComErro = "nome" | "descricao" | "percentual" | "preco";

export type Leitura = {
	/** Pronto para salvar; null se falta algo ou algo está errado. */
	personalizado: Personalizado | null;
	/** O que dizer em cada campo errado; um texto vazio só falta. */
	erros: Partial<Record<CampoComErro, string>>;
	/** Como a carta dele vai ficar, com o que já dá para mostrar. */
	previa: Aprimoramento;
	/** PERS-09: vale, mas ninguém compra na primeira rodada. */
	caro: boolean;
};

/** Como o texto é guardado (SALA-02): sem espaços nas pontas e em NFC. */
const pronto = (texto: string) => texto.trim().normalize("NFC");

function erroDoTexto(texto: string, maximo: number): string | undefined {
	if (texto === "" || textoValido(texto, maximo)) {
		return undefined;
	}
	return Array.from(texto).length > maximo
		? `Longo demais: use até ${maximo} caracteres.`
		: "Tem um caractere invisível: apague tudo e digite de novo.";
}

/** `id` é o do que se edita, ou o que um novo vai ter. */
export function lerPersonalizado(
	campos: Campos,
	id: string,
	configuracao: Configuracao,
): Leitura {
	const nome = pronto(campos.nome);
	const descricao = pronto(campos.descricao);
	const multiplo = multiploDigitado(campos.preco);
	const faixa = faixaDoPercentual(campos);
	const porCento = inteiroDigitado(campos.percentual);

	const erros: Leitura["erros"] = {};
	const erroDoNome =
		erroDoTexto(nome, LIMITES_DO_PERSONALIZADO.nome) ??
		(nome !== "" && nomeDeAprimoramentoEmUso(configuracao, nome, id)
			? "Já existe um aprimoramento com este nome."
			: undefined);
	const erroDaDescricao = campos.fisico
		? erroDoTexto(descricao, LIMITES_DO_PERSONALIZADO.descricao)
		: undefined;
	if (erroDoNome) {
		erros.nome = erroDoNome;
	}
	if (erroDaDescricao) {
		erros.descricao = erroDaDescricao;
	}
	if (faixa && !naFaixa(porCento, faixa)) {
		erros.percentual = "Fora da faixa.";
	}
	if (!naFaixa(multiplo, preco)) {
		erros.preco = "Fora da faixa.";
	}

	const rascunho = {
		id,
		nome,
		alvo: alvoDe(campos),
		precoMultiplo: erros.preco ? preco.inicial : (multiplo ?? preco.inicial),
		icone: campos.icone,
		cor: campos.cor,
		...(campos.fisico
			? { descricao, efeito: { tipo: "FISICO" as const } }
			: { efeito: efeitoDe(campos.efeito, porCento) }),
	} as Personalizado;
	const lido = esquemaPersonalizado.safeParse(rascunho);
	const certo = lido.success && Object.keys(erros).length === 0;
	return {
		personalizado: certo ? lido.data : null,
		erros,
		previa: registroDoPersonalizado({
			...rascunho,
			nome: nome || "Sem nome",
			...(campos.fisico && { descricao: descricao || "Sem descrição." }),
		} as Personalizado),
		caro:
			!erros.preco &&
			precoDe(rascunho, configuracao.valorMinimo) > configuracao.saldoInicial,
	};
}

function efeitoDe(tipo: TipoFinanceiro, porCento: number | null): Efeito {
	return tipo === "BONUS_VITORIA" || tipo === "SEGURO"
		? { tipo, percentual: porCento ?? percentual.inicial }
		: { tipo };
}

/** "De 0,5 a 1.000 vezes o valor mínimo, de 0,5 em 0,5 (2x = 20)". */
export function ajudaDoPreco(
	{ previa, erros }: Leitura,
	{ valorMinimo }: Configuracao,
): string {
	const { minimo, maximo, passo } = preco;
	const faixa = `De ${dinheiro(minimo)} a ${dinheiro(maximo)} vezes o valor mínimo, de ${dinheiro(passo)} em ${dinheiro(passo)}`;
	return erros.preco
		? faixa
		: `${faixa} (${precoPorExtenso(previa, valorMinimo).replaceAll(" ", "\u00a0")})`;
}

/** A sala com ele: um novo entra no fim da lista e ligado (PERS-05). */
export function comPersonalizado(
	configuracao: Configuracao,
	personalizado: Personalizado,
): Configuracao {
	const { personalizados, aprimoramentos } = configuracao;
	const { id } = personalizado;
	return personalizados.some((outro) => outro.id === id)
		? {
				...configuracao,
				personalizados: personalizados.map((outro) =>
					outro.id === id ? personalizado : outro,
				),
			}
		: {
				...configuracao,
				personalizados: [...personalizados, personalizado],
				aprimoramentos: [...aprimoramentos, id],
			};
}

/** A sala sem ele (PERS-02). */
export function semPersonalizado(
	configuracao: Configuracao,
	id: string,
): Configuracao {
	return {
		...configuracao,
		personalizados: configuracao.personalizados.filter(
			(outro) => outro.id !== id,
		),
		aprimoramentos: configuracao.aprimoramentos.filter((outro) => outro !== id),
	};
}
