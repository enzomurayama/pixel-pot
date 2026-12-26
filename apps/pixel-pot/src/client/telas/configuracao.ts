import {
	type Configuracao,
	esquemaConfiguracao,
	FAIXAS_CONFIGURACAO,
	type Personalizado,
	saldoInicialCurto,
	saldoInicialPadrao,
} from "@pixel-pot/engine";
import { dinheiro, inteiroDigitado } from "../dinheiro.ts";

/*
 * O formulário da configuração da sala, sem a tela: os campos são o texto que
 * o líder digitou, e a validação é a do engine (SALA-15). Os aprimoramentos
 * não são deste formulário, que os mantém como estão na sala.
 */

type Aprimoramentos = Pick<Configuracao, "aprimoramentos" | "personalizados">;

export type Campo = Exclude<keyof Configuracao, keyof Aprimoramentos>;
export type Campos = Record<Campo, string>;

export type Formulario = {
	campos: Campos;
	/** O líder escolheu o saldo inicial, e ele não segue mais o valor mínimo. */
	saldoEscolhido: boolean;
};

export function formularioDe(configuracao: Configuracao): Formulario {
	const { valorMinimo, saldoInicial, tempoTurno, custoVotacao } = configuracao;
	return {
		campos: {
			valorMinimo: String(valorMinimo),
			saldoInicial: String(saldoInicial),
			tempoTurno: String(tempoTurno),
			custoVotacao: String(custoVotacao),
		},
		saldoEscolhido: saldoInicial !== saldoInicialPadrao(valorMinimo),
	};
}

/**
 * Muda um campo. O saldo inicial acompanha o valor mínimo no padrão, 50 vezes
 * ele (SALA-15), até o líder escolher um.
 */
export function mudarCampo(
	{ campos, saldoEscolhido }: Formulario,
	campo: Campo,
	texto: string,
): Formulario {
	const novos = { ...campos, [campo]: texto };
	const minimo = inteiroDigitado(texto);
	if (campo === "valorMinimo" && !saldoEscolhido && minimo !== null) {
		novos.saldoInicial = String(saldoInicialPadrao(minimo));
	}
	return {
		campos: novos,
		saldoEscolhido: saldoEscolhido || campo === "saldoInicial",
	};
}

const { valorMinimo, saldoInicial, tempoTurno, custoVotacao } =
	FAIXAS_CONFIGURACAO;

/** A faixa de cada campo, em palavras: a ajuda, e o erro de quem sai dela. */
export function faixaDo(campo: Campo, campos: Campos): string {
	switch (campo) {
		case "valorMinimo":
			return `De ${valorMinimo.minimo} a ${dinheiro(valorMinimo.maximo)}`;
		case "saldoInicial":
			return `De ${dinheiro((inteiroDigitado(campos.valorMinimo) ?? 0) + 1)} a ${dinheiro(saldoInicial.maximo)}`;
		case "tempoTurno":
			return `De ${tempoTurno.minimo} a ${tempoTurno.maximo} segundos`;
		case "custoVotacao":
			return `De ${custoVotacao.minimo} a ${custoVotacao.maximo} vezes o valor mínimo${emDinheiro(campos)}`;
	}
}

/** O múltiplo e o valor, como em todo preço (PERS-12): " (5x = 50)". */
function emDinheiro(campos: Campos): string {
	const vezes = inteiroDigitado(campos.custoVotacao);
	const minimo = inteiroDigitado(campos.valorMinimo);
	return vezes === null || minimo === null
		? ""
		: ` (${vezes}x = ${dinheiro(vezes * minimo)})`;
}

export function mesmaConfiguracao(a: Configuracao, b: Configuracao): boolean {
	return (
		a.valorMinimo === b.valorMinimo &&
		a.saldoInicial === b.saldoInicial &&
		a.tempoTurno === b.tempoTurno &&
		a.custoVotacao === b.custoVotacao &&
		a.aprimoramentos.length === b.aprimoramentos.length &&
		a.aprimoramentos.every((id) => b.aprimoramentos.includes(id)) &&
		mesmosPersonalizados(a.personalizados, b.personalizados)
	);
}

/** Os mesmos registros, na mesma ordem, que é a das listas (APR-15). */
function mesmosPersonalizados(
	a: readonly Personalizado[],
	b: readonly Personalizado[],
): boolean {
	return (
		a.length === b.length &&
		a.every((um, i) => {
			const outro = b[i];
			return outro !== undefined && mesmoPersonalizado(um, outro);
		})
	);
}

export function mesmoPersonalizado(a: Personalizado, b: Personalizado) {
	return textoDe(a) === textoDe(b);
}

/** O registro por escrito, sempre com os campos na mesma ordem. */
function textoDe(personalizado: Personalizado): string {
	const { id, nome, precoMultiplo, alvo, efeito, icone, cor } = personalizado;
	return JSON.stringify([
		id,
		nome,
		precoMultiplo,
		alvo,
		efeito.tipo,
		"percentual" in efeito ? efeito.percentual : null,
		icone,
		cor,
		"descricao" in personalizado ? personalizado.descricao : null,
	]);
}

export type Leitura = {
	/** Pronta para enviar; null se algum campo está fora da faixa. */
	configuracao: Configuracao | null;
	comErro: ReadonlySet<Campo>;
	/** SALA-05: vale, mas a partida acaba rápido demais. */
	saldoCurto: boolean;
};

export function lerCampos(
	campos: Campos,
	{ aprimoramentos, personalizados }: Aprimoramentos,
): Leitura {
	const lida = esquemaConfiguracao.safeParse({
		valorMinimo: inteiroDigitado(campos.valorMinimo),
		saldoInicial: inteiroDigitado(campos.saldoInicial),
		tempoTurno: inteiroDigitado(campos.tempoTurno),
		custoVotacao: inteiroDigitado(campos.custoVotacao),
		aprimoramentos,
		personalizados,
	});
	return lida.success
		? {
				configuracao: lida.data,
				comErro: new Set(),
				saldoCurto: saldoInicialCurto(lida.data),
			}
		: {
				configuracao: null,
				comErro: new Set(lida.error.issues.map(({ path }) => path[0] as Campo)),
				saldoCurto: false,
			};
}
