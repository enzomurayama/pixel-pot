/*
 * Protótipo visual (E-06): dados falsos da mesa e do lobby. Nada aqui fala
 * com o servidor; a página existe só para escolher a paleta, a fonte e os
 * layouts por tamanho de tela.
 */

export const PALETAS = [
	{ id: "endesga-32", nome: "Endesga 32" },
	{ id: "resurrect-64", nome: "Resurrect 64" },
	{ id: "apollo", nome: "Apollo" },
] as const;

export const FONTES = [
	{ id: "pixelify-sans", nome: "Pixelify Sans" },
	{ id: "press-start-2p", nome: "Press Start 2P" },
	{ id: "vt323", nome: "VT323" },
] as const;

export const QUANTIDADES = [3, 6, 10] as const;

export type Paleta = (typeof PALETAS)[number]["id"];
export type Fonte = (typeof FONTES)[number]["id"];
export type Quantidade = (typeof QUANTIDADES)[number];
export type Tela = "mesa" | "lobby";
export type Layout = "auto" | "mesa" | "lista";

export type Assento = {
	apelido: string;
	saldo: number;
	aposta: number;
	situacao: "jogando" | "saiu" | "eliminado";
	lider: boolean;
	voce: boolean;
	vez: boolean;
};

const CURTOS = [
	"Bia",
	"Caio",
	"Duda",
	"Léo",
	"Malu",
	"Rafa",
	"Gabi",
	"Téo",
	"Lu",
	"Nina",
];

/** Apelidos de 16 caracteres, o máximo da SALA-02, com acentos. */
const LONGOS = [
	"Maria Eduarda Sá",
	"João Pedro Gomes",
	"Conceição Araújo",
	"Luís Otávio Brás",
	"Ana Beatriz Lins",
	"Gabriela Antunes",
	"Sebastião Fontes",
	"Heloísa Mendonça",
	"Vitória Assunção",
	"Íris Valentina M",
];

const SALDOS = [1250, 980, 2040, 610, 1500, 0, 870, 1320, 455, 1100];
const APOSTAS = [50, 50, 100, 0, 100, 0, 0, 100, 0, 50];

/** A mesa na ordem sorteada, começando por quem segura o celular. */
export function assentos(quantidade: Quantidade, longos: boolean): Assento[] {
	const nomes = longos ? LONGOS : CURTOS;
	return Array.from({ length: quantidade }, (_, i) => {
		const eliminado = quantidade >= 6 && i === 5;
		const saiu = quantidade === 10 && i === 8;
		return {
			apelido: nomes[i] ?? "",
			saldo: SALDOS[i] ?? 0,
			aposta: eliminado || saiu ? 0 : (APOSTAS[i] ?? 0),
			situacao: eliminado ? "eliminado" : saiu ? "saiu" : "jogando",
			lider: i === 1,
			voce: i === 0,
			vez: i === 0,
		};
	});
}

export function pote(lista: Assento[]): number {
	const ante = 10 * lista.filter((a) => a.situacao !== "eliminado").length;
	return lista.reduce((soma, assento) => soma + assento.aposta, 0) + ante;
}

const formato = new Intl.NumberFormat("pt-BR");

export function dinheiro(valor: number): string {
	return formato.format(valor);
}

/** Textos longos do catálogo (CAT-07, CAT-09), para medir a fonte. */
export const APRIMORAMENTOS = [
	{
		nome: "Espelho",
		preco: 25,
		descricao:
			"Aprimoramentos lançados só contra você voltam para quem os comprou; os lançados contra vários jogadores só deixam de atingir você.",
	},
	{
		nome: "Gira a mesa",
		preco: 30,
		descricao:
			"Todos os jogadores sem escudo nem espelho passam a mão inteira para o próximo, no sentido dos turnos.",
	},
];
