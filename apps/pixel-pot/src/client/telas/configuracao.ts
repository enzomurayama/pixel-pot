import {
	type Configuracao,
	esquemaConfiguracao,
	FAIXAS_CONFIGURACAO,
	saldoInicialCurto,
	saldoInicialPadrao,
} from "@pixel-pot/engine";
import { dinheiro } from "../dinheiro.ts";

/*
 * O formulário da configuração da sala, sem a tela: os campos são o texto que
 * o líder digitou, e a validação é a do engine (SALA-15).
 */

export type Campo = keyof Configuracao;
export type Campos = Record<Campo, string>;

export type Formulario = {
	campos: Campos;
	/** O líder escolheu o saldo inicial, e ele não segue mais o valor mínimo. */
	saldoEscolhido: boolean;
};

export function formularioDe(configuracao: Configuracao): Formulario {
	const { valorMinimo, saldoInicial, tempoTurno } = configuracao;
	return {
		campos: {
			valorMinimo: String(valorMinimo),
			saldoInicial: String(saldoInicial),
			tempoTurno: String(tempoTurno),
		},
		saldoEscolhido: saldoInicial !== saldoInicialPadrao(valorMinimo),
	};
}

/**
 * Um inteiro digitado, com ou sem os pontos de milhar; null se não for um.
 * O ponto só vale separando milhares: "2.5" não é 25.
 */
function inteiro(texto: string): number | null {
	const limpo = texto.trim();
	return /^(\d+|\d{1,3}(\.\d{3})+)$/.test(limpo)
		? Number(limpo.replaceAll(".", ""))
		: null;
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
	const minimo = inteiro(texto);
	if (campo === "valorMinimo" && !saldoEscolhido && minimo !== null) {
		novos.saldoInicial = String(saldoInicialPadrao(minimo));
	}
	return {
		campos: novos,
		saldoEscolhido: saldoEscolhido || campo === "saldoInicial",
	};
}

const { valorMinimo, saldoInicial, tempoTurno } = FAIXAS_CONFIGURACAO;

/** A faixa de cada campo, em palavras: a ajuda, e o erro de quem sai dela. */
export function faixaDo(campo: Campo, campos: Campos): string {
	switch (campo) {
		case "valorMinimo":
			return `De ${valorMinimo.minimo} a ${dinheiro(valorMinimo.maximo)}`;
		case "saldoInicial":
			return `De ${dinheiro((inteiro(campos.valorMinimo) ?? 0) + 1)} a ${dinheiro(saldoInicial.maximo)}`;
		case "tempoTurno":
			return `De ${tempoTurno.minimo} a ${tempoTurno.maximo} segundos`;
	}
}

export function mesmaConfiguracao(a: Configuracao, b: Configuracao): boolean {
	return (
		a.valorMinimo === b.valorMinimo &&
		a.saldoInicial === b.saldoInicial &&
		a.tempoTurno === b.tempoTurno
	);
}

export type Leitura = {
	/** Pronta para enviar; null se algum campo está fora da faixa. */
	configuracao: Configuracao | null;
	comErro: ReadonlySet<Campo>;
	/** SALA-05: vale, mas a partida acaba rápido demais. */
	saldoCurto: boolean;
};

export function lerCampos(campos: Campos): Leitura {
	const lida = esquemaConfiguracao.safeParse({
		valorMinimo: inteiro(campos.valorMinimo),
		saldoInicial: inteiro(campos.saldoInicial),
		tempoTurno: inteiro(campos.tempoTurno),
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
