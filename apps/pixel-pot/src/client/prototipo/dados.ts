/*
 * Protótipo visual (E-06): dados falsos da mesa e do lobby. Nada aqui fala
 * com o servidor; a página existe só para validar o visual da mesa e do lobby.
 */
import type { CorFicha } from "./Sprites.tsx";

export const QUANTIDADES = [3, 6, 8, 10] as const;

export type Quantidade = (typeof QUANTIDADES)[number];
export type Tela = "mesa" | "lobby" | "cartas";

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

/**
 * Apelidos de até 12 caracteres, o novo máximo pedido pelo dono (a SALA-02
 * ainda diz 16 e muda quando a E-06 fechar), com acentos.
 */
const LONGOS = [
	"Maria Helena",
	"João Gabriel",
	"Conceição Sá",
	"Luís Otávio",
	"Ana Beatriz",
	"Gabriela Luz",
	"Sebastião M.",
	"Heloísa Melo",
	"Vitória Lins",
	"Íris Valente",
];

const SALDOS = [1250, 980, 2040, 610, 1500, 0, 870, 1320, 455, 1100];
const APOSTAS = [50, 100, 100, 0, 100, 0, 0, 100, 0, 50];
/**
 * A cor de cada assento, como se tivesse sido sorteada na entrada: cada
 * jogador recebe uma das 10 cores de ficha, sem repetir na sala.
 */
const CORES: CorFicha[] = [
	"vermelho",
	"ciano",
	"lima",
	"roxo",
	"ouro",
	"rosa",
	"azul",
	"marrom",
	"branco",
	"verde",
];

/**
 * A mesa na ordem sorteada, começando por quem segura o celular. Com
 * "suaVez", a vez é de quem segura o celular; senão, a do terceiro. Com
 * "voceLider", quem segura o celular é o líder; senão, o segundo.
 */
export function assentos(
	quantidade: Quantidade,
	longos: boolean,
	suaVez: boolean,
	voceLider: boolean,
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
			lider: voceLider ? i === 0 : i === 1,
			voce: i === 0,
			vez: suaVez ? i === 0 : i === 2,
			cor: CORES[i] ?? "vermelho",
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
		icone: "espelho",
		nome: "Espelho",
		preco: 25,
		descricao:
			"Aprimoramentos lançados só contra você voltam para quem os comprou; os lançados contra vários jogadores só deixam de atingir você.",
	},
	{
		icone: "gira",
		nome: "Gira a mesa",
		preco: 30,
		descricao:
			"Todos os jogadores sem escudo nem espelho passam a mão inteira para o próximo, no sentido dos turnos.",
	},
] as const;
