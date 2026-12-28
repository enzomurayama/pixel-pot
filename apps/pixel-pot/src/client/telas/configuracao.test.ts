import { CONFIGURACAO_PADRAO, type Personalizado } from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import {
	type Campos,
	faixaDo,
	formularioDe,
	lerCampos as lerCamposCom,
	mesmaConfiguracao,
	mudarCampo,
} from "./configuracao.ts";

const TROCA: Personalizado = {
	id: "personalizado-1",
	nome: "Troca",
	descricao: "Todos trocam uma carta.",
	precoMultiplo: 1,
	alvo: "TODOS",
	efeito: { tipo: "FISICO" },
	icone: "lixeira",
	cor: "azul",
};

const inicial = formularioDe(CONFIGURACAO_PADRAO);
const padrao = inicial.campos;
const lerCampos = (campos: Campos) => lerCamposCom(campos, CONFIGURACAO_PADRAO);

describe("SALA-15 formulário da configuração", () => {
	it("começa com a configuração da sala, e a lê de volta", () => {
		expect(lerCampos(padrao)).toEqual({
			configuracao: CONFIGURACAO_PADRAO,
			comErro: new Set(),
			saldoCurto: false,
		});
	});

	it("SALA-10: a ajuda do custo da votação diz o múltiplo e o valor", () => {
		expect(faixaDo("custoVotacao", padrao)).toBe(
			"De 1 a 20 vezes o valor mínimo (5x = 50)",
		);
		expect(faixaDo("custoVotacao", { ...padrao, custoVotacao: "" })).toBe(
			"De 1 a 20 vezes o valor mínimo",
		);
	});

	it("aceita os pontos de milhar", () => {
		const { configuracao } = lerCampos({ ...padrao, saldoInicial: "10.000" });
		expect(configuracao?.saldoInicial).toBe(10_000);
	});

	it.each([
		["valorMinimo", "0"],
		["valorMinimo", "1001"],
		["valorMinimo", ""],
		["valorMinimo", "dez"],
		["valorMinimo", "2.5"],
		["valorMinimo", "1.50"],
		["saldoInicial", "10 0"],
		["saldoInicial", "-5"],
		["saldoInicial", "1.000.001"],
		["tempoTurno", "14"],
		["tempoTurno", "181"],
		["tempoTurno", "60,5"],
		["custoVotacao", "0"],
		["custoVotacao", "21"],
	] as const)("acusa %s fora da faixa: %j", (campo, texto) => {
		const lida = lerCampos({ ...padrao, [campo]: texto });
		expect(lida.configuracao).toBeNull();
		expect(lida.comErro).toContain(campo);
	});

	it("SALA-05: o saldo inicial precisa ser maior que o valor mínimo", () => {
		const campos = { ...padrao, saldoInicial: "10" };
		expect(lerCampos(campos).comErro).toEqual(new Set(["saldoInicial"]));
		expect(faixaDo("saldoInicial", campos)).toBe("De 11 a 1.000.000");
	});

	it("SALA-05: avisa abaixo de 10 vezes o valor mínimo, e aceita", () => {
		const em = (saldoInicial: string) => lerCampos({ ...padrao, saldoInicial });
		expect(em("99").saldoCurto).toBe(true);
		expect(em("99").configuracao?.saldoInicial).toBe(99);
		expect(em("100").saldoCurto).toBe(false);
	});

	it("o saldo inicial acompanha o valor mínimo enquanto é o padrão", () => {
		// Apagar para digitar outro valor não perde o padrão.
		const vazio = mudarCampo(inicial, "valorMinimo", "");
		expect(vazio.campos.saldoInicial).toBe("500");
		expect(mudarCampo(vazio, "valorMinimo", "20").campos.saldoInicial).toBe(
			"1000",
		);
	});

	it("o saldo inicial que o líder escolheu fica", () => {
		const escolhido = mudarCampo(inicial, "saldoInicial", "300");
		expect(mudarCampo(escolhido, "valorMinimo", "20").campos.saldoInicial).toBe(
			"300",
		);
		const daSala = formularioDe({ ...CONFIGURACAO_PADRAO, saldoInicial: 700 });
		expect(mudarCampo(daSala, "valorMinimo", "20").campos.saldoInicial).toBe(
			"700",
		);
	});

	it("mantém os aprimoramentos da sala: os ligados e os personalizados", () => {
		const daSala = {
			aprimoramentos: ["seguro", TROCA.id],
			personalizados: [TROCA],
		};
		expect(lerCamposCom(padrao, daSala).configuracao).toMatchObject(daSala);
	});

	it("não é a mesma configuração se um personalizado mudou", () => {
		const com = (...personalizados: Personalizado[]) => ({
			...CONFIGURACAO_PADRAO,
			personalizados,
		});
		const outra = { ...TROCA, id: "personalizado-2", nome: "Outra" };
		expect(mesmaConfiguracao(com(TROCA), com({ ...TROCA }))).toBe(true);
		for (const mudancas of [
			{ nome: "Troca dupla" },
			{ descricao: "Outra coisa." },
			{ precoMultiplo: 2 },
			{ icone: "pocao" as const },
		]) {
			expect(
				mesmaConfiguracao(
					com(TROCA),
					com({ ...TROCA, ...mudancas } as Personalizado),
				),
			).toBe(false);
		}
		expect(mesmaConfiguracao(com(TROCA), com())).toBe(false);
		expect(mesmaConfiguracao(com(TROCA, outra), com(outra, TROCA))).toBe(false);
	});

	it("a mesma configuração, com os aprimoramentos em outra ordem", () => {
		const com = (...aprimoramentos: string[]) => ({
			...CONFIGURACAO_PADRAO,
			aprimoramentos,
		});
		expect(
			mesmaConfiguracao(com("seguro", "escudo"), com("escudo", "seguro")),
		).toBe(true);
		expect(mesmaConfiguracao(com("seguro"), com("escudo"))).toBe(false);
		expect(mesmaConfiguracao(com("seguro"), com())).toBe(false);
	});
});
