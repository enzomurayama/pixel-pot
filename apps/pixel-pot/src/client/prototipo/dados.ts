/*
 * Protótipo visual (E-06): dados falsos da mesa e do lobby. Nada aqui fala
 * com o servidor; a página existe só para escolher a versão da tela, a
 * paleta e as fontes.
 */
import type { CorFicha } from "./Sprites.tsx";

export const VERSOES = [
	{ id: "placar", nome: "Placar" },
	{ id: "taverna", nome: "Taverna" },
	{ id: "feltro", nome: "Feltro" },
] as const;

export const PALETAS = [
	{ id: "lospec500", nome: "Lospec500" },
	{ id: "aap-64", nome: "AAP-64" },
	{ id: "fantasy-24", nome: "Fantasy 24" },
	{ id: "endesga-64", nome: "Endesga 64" },
] as const;

export const FONTES = [
	{ id: "placar", nome: "Jersey 10" },
	{ id: "taverna", nome: "Jacquard 12 + Tiny5" },
	{ id: "compacta", nome: "Micro 5" },
] as const;

export const QUANTIDADES = [3, 6, 10] as const;

export type Versao = (typeof VERSOES)[number]["id"];
export type Paleta = (typeof PALETAS)[number]["id"];
export type Fonte = (typeof FONTES)[number]["id"];
export type Quantidade = (typeof QUANTIDADES)[number];
export type Tela = "mesa" | "lobby";

export type Assento = {
	apelido: string;
	saldo: number;
	aposta: number;
	situacao: "jogando" | "saiu" | "eliminado";
	lider: boolean;
	voce: boolean;
	vez: boolean;
	cor: CorFicha;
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
const APOSTAS = [50, 100, 100, 0, 100, 0, 0, 100, 0, 50];
const CORES: CorFicha[] = ["vermelho", "azul", "verde", "ouro", "neutro"];

/**
 * A mesa na ordem sorteada, começando por quem segura o celular. Com
 * "suaVez", a vez é de quem segura o celular; senão, a do terceiro.
 */
export function assentos(
	quantidade: Quantidade,
	longos: boolean,
	suaVez: boolean,
): Assento[] {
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
			vez: suaVez ? i === 0 : i === 2,
			cor: CORES[i % CORES.length] ?? "neutro",
		};
	});
}

export function pote(lista: Assento[]): number {
	const ante = 10 * lista.filter((a) => a.situacao !== "eliminado").length;
	return lista.reduce((soma, assento) => soma + assento.aposta, 0) + ante;
}

export function maiorAposta(lista: Assento[]): number {
	return Math.max(...lista.map((a) => a.aposta));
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
