import {
	ALVOS_DO_EFEITO,
	CONFIGURACAO_PADRAO,
	type Configuracao,
	type Personalizado,
} from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import {
	ajudaDoPreco,
	alvoDe,
	andar,
	type Campos,
	camposDe,
	comPersonalizado,
	EFEITOS_FINANCEIROS,
	lerPersonalizado,
	semPersonalizado,
	type TipoFinanceiro,
} from "./personalizado.ts";

const FISICO: Personalizado = {
	id: "personalizado-1",
	nome: "Mão trocada",
	descricao: "Todos trocam uma carta.",
	precoMultiplo: 1.5,
	alvo: "TODOS",
	efeito: { tipo: "FISICO" },
	icone: "lixeira",
	cor: "azul",
};
const FINANCEIRO: Personalizado = {
	id: "personalizado-2",
	nome: "Meio a meio",
	precoMultiplo: 1_000,
	alvo: "COMPRADOR",
	efeito: { tipo: "SEGURO", percentual: 50 },
	icone: "trofeu",
	cor: "verde",
};

const ler = (
	mudancas: Partial<Campos>,
	configuracao: Configuracao = CONFIGURACAO_PADRAO,
) =>
	lerPersonalizado(
		{ ...camposDe(), nome: "Troca", descricao: "Troquem.", ...mudancas },
		"personalizado-1",
		configuracao,
	);

describe("PERS-02 e PERS-03 formulário do personalizado", () => {
	it("PERS-07: um novo começa físico, com o preço em 1x", () => {
		expect(ler({}).personalizado).toEqual({
			id: "personalizado-1",
			nome: "Troca",
			descricao: "Troquem.",
			precoMultiplo: 1,
			alvo: "COMPRADOR",
			efeito: { tipo: "FISICO" },
			icone: "pocao",
			cor: "ouro",
		});
	});

	it.each([FISICO, FINANCEIRO])("lê de volta o que se edita: $nome", (um) => {
		const sala = { ...CONFIGURACAO_PADRAO, personalizados: [um] };
		expect(lerPersonalizado(camposDe(um), um.id, sala).personalizado).toEqual(
			um,
		);
	});

	it("sem nome ou sem descrição, falta algo, mas nada está errado", () => {
		for (const mudancas of [{ nome: " " }, { descricao: "" }]) {
			const lida = ler(mudancas);
			expect(lida.personalizado).toBeNull();
			expect(lida.erros).toEqual({});
		}
	});

	it("PERS-03: o app escreve a descrição do financeiro", () => {
		const lida = ler({ fisico: false, efeito: "SEGURO", percentual: "35" });
		expect(lida.personalizado).not.toHaveProperty("descricao");
		expect(lida.previa.descricao).toContain("recupera 35%");
	});

	it.each(Object.keys(EFEITOS_FINANCEIROS) as TipoFinanceiro[])(
		"PERS-04: %s dá para salvar com qualquer alvo escolhido antes",
		(efeito) => {
			for (const alvo of ALVOS_DO_EFEITO.FISICO) {
				const lida = ler({ fisico: false, efeito, alvo });
				expect(ALVOS_DO_EFEITO[efeito]).toContain(lida.personalizado?.alvo);
			}
		},
	);

	it("o alvo que os dois tipos permitem não muda com a troca", () => {
		const campos = { ...camposDe(), alvo: "TODOS_OS_OUTROS" as const };
		expect(alvoDe({ ...campos, fisico: false })).toBe("COMPRADOR");
		expect(
			alvoDe({ ...campos, fisico: false, efeito: "BLOQUEAR_AUMENTO" }),
		).toBe("TODOS_OS_OUTROS");
	});
});

describe("PERS-09 os limites, campo a campo", () => {
	it("o nome tem até 30 caracteres, e a descrição, até 140", () => {
		expect(ler({ nome: "a".repeat(30) }).erros).toEqual({});
		expect(ler({ nome: "a".repeat(31) }).erros.nome).toContain("até 30");
		expect(ler({ descricao: "a".repeat(140) }).erros).toEqual({});
		expect(ler({ descricao: "a".repeat(141) }).erros.descricao).toContain(
			"até 140",
		);
		expect(ler({ nome: "a\u200bb" }).erros.nome).toContain("invisível");
	});

	it("o nome não repete o de outro da sala, a não ser o dele mesmo", () => {
		const sala = {
			...CONFIGURACAO_PADRAO,
			personalizados: [FISICO, FINANCEIRO],
		};
		expect(ler({ nome: "seguro" }, sala).erros.nome).toContain("Já existe");
		expect(ler({ nome: "MEIO a meio" }, sala).erros.nome).toContain(
			"Já existe",
		);
		expect(ler({ nome: "mão trocada" }, sala).erros).toEqual({});
	});

	it.each([
		["0,5", 0.5],
		["2.5", 2.5],
		["1.000", 1_000],
		["0", null],
		["0,7", null],
		["1.000,5", null],
		["dois", null],
		["", null],
	])("o preço %j vale %s", (preco, multiplo) => {
		const lida = ler({ preco });
		expect(lida.personalizado?.precoMultiplo ?? null).toBe(multiplo);
		expect(lida.erros.preco === undefined).toBe(multiplo !== null);
	});

	it.each([
		["BONUS_VITORIA", "100", true],
		["BONUS_VITORIA", "105", false],
		["SEGURO", "50", true],
		["SEGURO", "55", false],
		["SEGURO", "12", false],
		["SEGURO", "", false],
	] as const)("%s com %s%%: %s", (efeito, percentual, vale) => {
		const lida = ler({ fisico: false, efeito, percentual });
		expect(lida.personalizado !== null).toBe(vale);
		expect(lida.erros.percentual === undefined).toBe(vale);
	});

	it("um percentual errado não impede um efeito que não tem percentual", () => {
		expect(
			ler({ fisico: false, efeito: "ESCUDO", percentual: "" }).personalizado,
		).not.toBeNull();
	});

	it("avisa quando o preço passa do saldo inicial, e aceita", () => {
		expect(ler({ preco: "50" }).caro).toBe(false);
		expect(ler({ preco: "50,5" }).caro).toBe(true);
		expect(ler({ preco: "50,5" }).personalizado).not.toBeNull();
	});

	it("PERS-12: a ajuda do preço diz o múltiplo e o valor", () => {
		const ajuda = (preco: string) =>
			ajudaDoPreco(ler({ preco }), CONFIGURACAO_PADRAO);
		const faixa = "De 0,5 a 1.000 vezes o valor mínimo, de 0,5 em 0,5";
		expect(ajuda("2,5")).toBe(`${faixa} (2,5x\u00a0=\u00a025)`);
		expect(ajuda("")).toBe(faixa);
	});

	it("as teclas andam um passo, sem sair da faixa", () => {
		const faixa = { minimo: 0.5, maximo: 1_000, passo: 0.5 };
		expect(andar(1, 1, faixa)).toBe("1,5");
		expect(andar(1, -1, faixa)).toBe("0,5");
		expect(andar(0.5, -1, faixa)).toBe("0,5");
		expect(andar(1_000, 1, faixa)).toBe("1.000");
		expect(andar(0.7, 1, faixa)).toBe("1");
		expect(andar(0.7, -1, faixa)).toBe("0,5");
		expect(andar(null, 1, faixa)).toBe("0,5");
	});
});

describe("a sala com o personalizado, e sem ele", () => {
	it("PERS-05: um novo entra no fim e ligado", () => {
		const sala = comPersonalizado(
			comPersonalizado(CONFIGURACAO_PADRAO, FISICO),
			FINANCEIRO,
		);
		expect(sala.personalizados).toEqual([FISICO, FINANCEIRO]);
		expect(sala.aprimoramentos.slice(-2)).toEqual([FISICO.id, FINANCEIRO.id]);
	});

	it("PERS-02: o editado fica no lugar dele, ligado ou não", () => {
		const sala = {
			...CONFIGURACAO_PADRAO,
			aprimoramentos: [FINANCEIRO.id],
			personalizados: [FISICO, FINANCEIRO],
		};
		const editado = { ...FISICO, nome: "Outro" };
		expect(comPersonalizado(sala, editado)).toEqual({
			...sala,
			personalizados: [editado, FINANCEIRO],
		});
	});

	it("PERS-02: o excluído sai da lista e dos ligados", () => {
		const sala = {
			...CONFIGURACAO_PADRAO,
			aprimoramentos: ["seguro", FISICO.id, FINANCEIRO.id],
			personalizados: [FISICO, FINANCEIRO],
		};
		expect(semPersonalizado(sala, FISICO.id)).toEqual({
			...sala,
			aprimoramentos: ["seguro", FINANCEIRO.id],
			personalizados: [FINANCEIRO],
		});
	});
});
