import { describe, expect, it } from "vitest";
import {
	ALVOS_DO_EFEITO,
	CATALOGO,
	type Efeito,
	ICONES_GENERICOS,
	precoDe,
} from "./aprimoramentos.ts";
import { type Configuracao, esquemaConfiguracao } from "./configuracao.ts";
import type { Estado } from "./estado.ts";
import {
	aprimoramentoDaSala,
	aprimoramentosAtivos,
	aprimoramentosDaSala,
	esquemaPersonalizado,
	LIMITES_DO_PERSONALIZADO,
	nomeDeAprimoramentoEmUso,
	novoIdDePersonalizado,
	type Personalizado,
	registroDoPersonalizado,
} from "./personalizados.ts";
import { previaDasCompras } from "./previas.ts";
import {
	aceito,
	agindo,
	ateRodadaReal,
	comprando,
	configuracao,
	FINANCEIRO,
	FISICO,
	mandar,
	mesaDe,
	ordemDe,
	partidaDe,
	salaDe,
	saldoDe,
	semComprar,
	vencendo,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const configurar = (
	estado: Estado,
	mudancas: Partial<Configuracao>,
	idJogador = "j1",
) =>
	({
		tipo: "CONFIGURAR_SALA",
		idJogador,
		configuracao: { ...estado.configuracao, ...mudancas },
	}) as const;

const DOIS = {
	aprimoramentos: [FISICO.id, FINANCEIRO.id],
	personalizados: [FISICO, FINANCEIRO],
};

/** Um financeiro com este efeito, contra este alvo. */
const financeiro = (efeito: unknown, alvo: string) => ({
	...FINANCEIRO,
	efeito,
	alvo,
});

const vale = (personalizado: unknown) =>
	esquemaPersonalizado.safeParse(personalizado).success;

/** Se a sala aceita esta lista de personalizados. */
const salaAceita = (...personalizados: Personalizado[]) =>
	esquemaConfiguracao.safeParse({ ...configuracao, personalizados }).success;

describe("PERS-02 o líder cria, edita e exclui personalizados no lobby", () => {
	it("criar, editar e excluir mudam a lista da sala, e todos a veem", () => {
		const sala = salaDe(2);
		const criou = aceito(sala, configurar(sala, DOIS));
		for (const id of ["j1", "j2", null]) {
			expect(visaoDoJogador(criou, id).configuracao).toMatchObject(DOIS);
		}

		const editado = { ...FISICO, nome: "Mão girada" };
		const editou = aceito(
			criou,
			configurar(criou, { personalizados: [editado, FINANCEIRO] }),
		);
		expect(aprimoramentoDaSala(editou.configuracao, FISICO.id)?.nome).toBe(
			"Mão girada",
		);

		const excluiu = aceito(
			editou,
			configurar(editou, {
				aprimoramentos: [FINANCEIRO.id],
				personalizados: [FINANCEIRO],
			}),
		);
		expect(excluiu.configuracao.personalizados).toEqual([FINANCEIRO]);
	});

	it("valem só naquela sala: uma sala nova começa sem nenhum", () => {
		aceito(salaDe(2), configurar(salaDe(2), DOIS));

		expect(salaDe(2).configuracao.personalizados).toEqual([]);
	});

	it("só o líder", () => {
		const sala = salaDe(2);
		expect(mandar(sala, configurar(sala, DOIS, "j2"))).toEqual({
			ok: false,
			erro: "SO_O_LIDER",
		});
	});

	it("excluir um ligado sem desligá-lo é recusado", () => {
		const sala = salaDe(2, DOIS);
		expect(mandar(sala, configurar(sala, { personalizados: [] }))).toEqual({
			ok: false,
			erro: "CONFIGURACAO_INVALIDA",
		});
	});

	it("o id novo não repete nenhum dos que a sala tem", () => {
		expect(novoIdDePersonalizado({ personalizados: [] })).toBe(
			"personalizado-1",
		);
		expect(novoIdDePersonalizado({ personalizados: [FINANCEIRO] })).toBe(
			"personalizado-3",
		);
		expect(
			novoIdDePersonalizado({
				personalizados: [{ ...FISICO, id: "de-outro-jeito" }],
			}),
		).toBe("personalizado-1");
	});
});

describe("PERS-03 e PERS-04 físicos e financeiros", () => {
	it("o físico leva a descrição do líder, e pode ter qualquer alvo", () => {
		for (const alvo of [
			"COMPRADOR",
			"UM_JOGADOR",
			"TODOS_OS_OUTROS",
			"TODOS",
		] as const) {
			expect(vale({ ...FISICO, alvo })).toBe(true);
		}
		expect(registroDoPersonalizado(FISICO).descricao).toBe(
			"Todos trocam uma carta com quem está à esquerda.",
		);
		const { descricao: _, ...semDescricao } = FISICO as Personalizado & {
			descricao: string;
		};
		expect(vale(semDescricao)).toBe(false);
	});

	it("o alvo do financeiro segue o que o tipo permite", () => {
		const alvos = ["COMPRADOR", "UM_JOGADOR", "TODOS_OS_OUTROS", "TODOS"];
		const aceitos = (tipo: Efeito["tipo"]) => {
			const efeito =
				tipo === "SEGURO" || tipo === "BONUS_VITORIA"
					? { tipo, percentual: 20 }
					: { tipo };
			return alvos.filter((alvo) => vale(financeiro(efeito, alvo)));
		};
		expect(aceitos("BONUS_VITORIA")).toEqual(["COMPRADOR"]);
		expect(aceitos("SEGURO")).toEqual(["COMPRADOR"]);
		expect(aceitos("BLOQUEAR_AUMENTO")).toEqual([
			"UM_JOGADOR",
			"TODOS_OS_OUTROS",
		]);
		expect(aceitos("ESCUDO")).toEqual(["COMPRADOR"]);
		expect(aceitos("SABOTAGEM")).toEqual(["UM_JOGADOR"]);
		expect(aceitos("REFLEXO")).toEqual(["COMPRADOR"]);
		expect(aceitos("VOTO_DUPLO")).toEqual(["COMPRADOR"]);
	});

	it("um efeito que o app não conhece é recusado", () => {
		expect(vale(financeiro({ tipo: "ROUBAR_SALDO" }, "UM_JOGADOR"))).toBe(
			false,
		);
	});
});

describe("PERS-03 e APR-19 o app descreve o financeiro", () => {
	const descricaoDe = (efeito: Efeito, alvo: Personalizado["alvo"]) =>
		registroDoPersonalizado(
			esquemaPersonalizado.parse(financeiro(efeito, alvo)),
		).descricao;

	it("com o texto do oficial do mesmo tipo e alvo", () => {
		for (const { efeito, alvo, descricao } of CATALOGO) {
			if (efeito.tipo !== "FISICO") {
				expect(descricaoDe(efeito, alvo)).toBe(descricao);
			}
		}
	});

	it("com o percentual escolhido", () => {
		expect(
			descricaoDe({ tipo: "BONUS_VITORIA", percentual: 75 }, "COMPRADOR"),
		).toBe(
			"Se você vencer a rodada, recebe 75% a mais do que levou do pote, pago pelo banco.",
		);
		expect(descricaoDe({ tipo: "SEGURO", percentual: 35 }, "COMPRADOR")).toBe(
			"Se você perder a rodada, recupera 35% do que pôs no pote.",
		);
	});

	it("todo tipo e alvo que dá para criar tem uma descrição de até 140 caracteres", () => {
		for (const [tipo, alvos] of Object.entries(ALVOS_DO_EFEITO)) {
			for (const alvo of tipo === "FISICO" ? [] : alvos) {
				const texto = descricaoDe({ tipo, percentual: 50 } as Efeito, alvo);
				expect(texto).not.toBe("");
				expect(texto.length).toBeLessThanOrEqual(140);
			}
		}
	});

	it("uma descrição enviada com o financeiro é ignorada", () => {
		const lido = esquemaPersonalizado.parse({
			...FINANCEIRO,
			descricao: "Ganha o pote inteiro.",
		});
		expect(lido).toEqual(FINANCEIRO);
	});
});

describe("PERS-05 e APR-15 na mesma lista dos oficiais", () => {
	it("vêm depois do catálogo, na ordem em que foram criados, também desligados", () => {
		const personalizados = [FINANCEIRO, FISICO];
		expect(
			aprimoramentosDaSala({ personalizados }).map(({ id }) => id),
		).toEqual([...CATALOGO.map(({ id }) => id), FINANCEIRO.id, FISICO.id]);
		expect(
			aprimoramentosAtivos({
				personalizados,
				aprimoramentos: [FISICO.id, "seguro", FINANCEIRO.id],
			}).map(({ id }) => id),
		).toEqual(["seguro", FINANCEIRO.id, FISICO.id]);
	});

	it("um desligado não entra na fase de compras", () => {
		const estado = partidaDe(2, { ...DOIS, aprimoramentos: [FISICO.id] });
		const { opcoes } = previaDasCompras(visaoDoJogador(estado, "j1")) ?? {};

		expect(opcoes?.map(({ aprimoramento }) => aprimoramento.id)).toEqual([
			FISICO.id,
		]);
	});
});

describe("PERS-06 os personalizados congelam durante a partida", () => {
	it("ninguém cria, edita nem exclui até o lobby de uma nova partida", () => {
		const partida = partidaDe(2, DOIS);
		const sem = { aprimoramentos: [], personalizados: [] };
		expect(mandar(partida, configurar(partida, sem))).toEqual({
			ok: false,
			erro: "FORA_DA_FASE",
		});

		const fim = aceito(partida, {
			tipo: "DECLARAR_VENCEDOR_PARTIDA",
			idJogador: "j1",
			jogador: "j1",
		});
		const lobby = aceito(fim, { tipo: "NOVA_PARTIDA", idJogador: "j1" });
		expect(lobby.configuracao.personalizados).toEqual(DOIS.personalizados);
		expect(mandar(lobby, configurar(lobby, sem)).ok).toBe(true);
	});
});

describe("PERS-07 e PERS-12 o preço", () => {
	it("começa em 1x, sem preço sugerido", () => {
		expect(LIMITES_DO_PERSONALIZADO.preco.inicial).toBe(1);
	});

	it("acompanha o valor mínimo da sala", () => {
		expect(precoDe(registroDoPersonalizado(FISICO), 10)).toBe(15);
		expect(precoDe(registroDoPersonalizado(FISICO), 25)).toBe(38);
	});
});

describe("PERS-09 os limites", () => {
	const com = (mudancas: object) => vale({ ...FISICO, ...mudancas });

	it.each([
		[0.5, true],
		[2.5, true],
		[1_000, true],
		[0, false],
		[0.25, false],
		[1.2, false],
		[1_000.5, false],
		[Number.NaN, false],
	])("o preço de %dx: %s", (precoMultiplo, esperado) => {
		expect(com({ precoMultiplo })).toBe(esperado);
	});

	it.each([
		["BONUS_VITORIA", 10, true],
		["BONUS_VITORIA", 100, true],
		["BONUS_VITORIA", 5, false],
		["BONUS_VITORIA", 105, false],
		["BONUS_VITORIA", 22, false],
		["SEGURO", 10, true],
		["SEGURO", 50, true],
		["SEGURO", 5, false],
		["SEGURO", 55, false],
		["SEGURO", 12.5, false],
	])("%s de %d%%: %s", (tipo, percentual, esperado) => {
		expect(vale(financeiro({ tipo, percentual }, "COMPRADOR"))).toBe(esperado);
	});

	it("o percentual começa em 20", () => {
		expect(LIMITES_DO_PERSONALIZADO.percentual.inicial).toBe(20);
	});

	it.each<[string, string, number]>([
		["o nome", "nome", 30],
		["a descrição do físico", "descricao", 140],
	])("%s é obrigatório e tem limite", (_caso, campo, maximo) => {
		expect(com({ [campo]: "a".repeat(maximo) })).toBe(true);
		expect(com({ [campo]: "👑".repeat(maximo) })).toBe(true);
		expect(com({ [campo]: "a".repeat(maximo + 1) })).toBe(false);
		expect(com({ [campo]: "" })).toBe(false);
		expect(com({ [campo]: " " })).toBe(false);
	});

	it("a limpeza do texto é a do apelido (SALA-02)", () => {
		for (const campo of ["nome", "descricao"]) {
			expect(com({ [campo]: " Troca" })).toBe(false);
			expect(com({ [campo]: "Troca\u200b" })).toBe(false);
			expect(com({ [campo]: "Troca\nde mão" })).toBe(false);
			expect(com({ [campo]: "Troca 👨‍👩‍👧" })).toBe(true);
		}
		// O mesmo texto, com o acento à parte.
		expect(
			esquemaPersonalizado.parse({ ...FISICO, nome: "Ma\u0303o" }).nome,
		).toBe("Mão");
	});

	it("um texto com HTML é só um texto", () => {
		const nome = "<b>Troca</b>";
		expect(esquemaPersonalizado.parse({ ...FISICO, nome }).nome).toBe(nome);
	});

	it("o nome é único na sala, sem diferenciar maiúsculas de minúsculas", () => {
		expect(salaAceita(FISICO, FINANCEIRO)).toBe(true);
		expect(salaAceita(FISICO, { ...FINANCEIRO, nome: "MÃO  trocada" })).toBe(
			false,
		);
	});

	it("o nome não repete o de um oficial, mesmo desligado", () => {
		expect(configuracao.aprimoramentos).toEqual([]);
		expect(salaAceita({ ...FISICO, nome: "gira a MESA" })).toBe(false);
	});

	it("o formulário sabe se o nome está em uso, sem contar o próprio", () => {
		const sala = { personalizados: [FISICO, FINANCEIRO] };
		expect(nomeDeAprimoramentoEmUso(sala, "mão trocada")).toBe(true);
		expect(nomeDeAprimoramentoEmUso(sala, "Seguro")).toBe(true);
		expect(nomeDeAprimoramentoEmUso(sala, "mão trocada", FISICO.id)).toBe(
			false,
		);
		expect(nomeDeAprimoramentoEmUso(sala, "Outra")).toBe(false);
	});

	it("no máximo 20 por sala, cada um com o seu id", () => {
		const varios = (quantos: number) =>
			Array.from({ length: quantos }, (_, i) => ({
				...FISICO,
				id: `personalizado-${i}`,
				nome: `Troca ${i}`,
			}));
		expect(salaAceita(...varios(20))).toBe(true);
		expect(salaAceita(...varios(21))).toBe(false);
		expect(salaAceita(FISICO, { ...FINANCEIRO, id: FISICO.id })).toBe(false);
		expect(salaAceita({ ...FISICO, id: "seguro" })).toBe(false);
	});
});

describe("PERS-10 e PERS-11 o visual", () => {
	it("o registro diz que é personalizado, com o ícone e a cor do líder", () => {
		expect(registroDoPersonalizado(FINANCEIRO)).toMatchObject({
			origem: "personalizado",
			icone: "trofeu",
			cor: "verde",
		});
		expect(CATALOGO.every(({ origem }) => origem === "padrao")).toBe(true);
	});

	it("o ícone é um dos 10 genéricos, e a cor, uma das de ficha", () => {
		expect(ICONES_GENERICOS).toHaveLength(10);
		for (const icone of ICONES_GENERICOS) {
			expect(vale({ ...FISICO, icone })).toBe(true);
		}
		expect(vale({ ...FISICO, icone: "chave" })).toBe(false);
		expect(vale({ ...FISICO, cor: "cinza" })).toBe(false);
	});
});

describe("uma rodada com um físico e um financeiro personalizados", () => {
	it("da compra ao histórico, com o preço, a ordem e o percentual deles", () => {
		const inicio = partidaDe(3, {
			aprimoramentos: ["carta-aberta", ...DOIS.aprimoramentos],
			// O financeiro foi criado antes.
			personalizados: [FINANCEIRO, FISICO],
		});
		const [a, b, c] = ordemDe(inicio) as [string, string, string];
		const comprou = [
			[a, FISICO.id],
			[b, FINANCEIRO.id],
		].reduce(
			(estado, [quem = "", id = ""]) => comprando(estado, quem, id),
			inicio,
		);
		// 1,5x e 3x o mínimo, depois do ante.
		expect(saldoDe(comprou, a)).toBe(500 - 10 - 15);
		expect(saldoDe(comprou, b)).toBe(500 - 10 - 30);
		// APR-09: até a revelação, os outros veem o saldo de antes.
		expect(
			visaoDoJogador(comprou, c).mesa?.lugares.find(({ id }) => id === b)
				?.saldo,
		).toBe(490);
		const apostou = agindo(
			comprando(comprou, c, "carta-aberta", a),
			40,
			"COBRIR",
			"COBRIR",
		);

		const { mesa } = visaoDoJogador(apostou, c);
		expect(
			mesa?.comprasReveladas?.map(({ aprimoramento }) => aprimoramento),
		).toEqual(["carta-aberta", FINANCEIRO.id, FISICO.id]);
		// APR-15: o oficial primeiro, e o personalizado depois.
		expect(mesa?.efeitosACumprir).toEqual([
			{
				aprimoramento: "carta-aberta",
				compradores: [c],
				alvo: a,
				participantes: [a],
			},
			{
				aprimoramento: FISICO.id,
				compradores: [a],
				alvo: null,
				participantes: [a, b, c],
			},
		]);

		const depois = vencendo(ateRodadaReal(apostou), a);
		// O seguro de 50% sobre os 50 que o perdedor pôs no pote.
		expect(mesaDe(depois).historico).toMatchObject([
			{
				seguros: [{ id: b, valor: 25 }],
				recebidos: [{ id: a, valor: 125 }],
				compras: [
					{ aprimoramento: "carta-aberta", situacao: "VALE" },
					{ aprimoramento: FINANCEIRO.id, situacao: "VALE" },
					{ aprimoramento: FISICO.id, situacao: "VALE" },
				],
			},
		]);
	});

	it("APR-15: o físico contra todos os outros diz quem participa, sem quem tem escudo", () => {
		const contraOsOutros: Personalizado = {
			...FISICO,
			alvo: "TODOS_OS_OUTROS",
		};
		const inicio = partidaDe(3, {
			aprimoramentos: [FISICO.id, "escudo"],
			personalizados: [contraOsOutros],
		});
		const [a, b, c] = ordemDe(inicio) as [string, string, string];
		const comprou = semComprar(
			comprando(comprando(inicio, a, FISICO.id), b, "escudo"),
			c,
		);
		const revelada = agindo(comprou, "PASSAR", "PASSAR", "PASSAR");

		expect(visaoDoJogador(revelada, b).mesa?.efeitosACumprir).toEqual([
			{
				aprimoramento: FISICO.id,
				compradores: [a],
				alvo: null,
				participantes: [c],
			},
		]);
	});

	it("os que protegem e bloqueiam agem como os oficiais do mesmo tipo", () => {
		const personalizados = [
			financeiro({ tipo: "ESCUDO" }, "COMPRADOR"),
			{
				...financeiro({ tipo: "BLOQUEAR_AUMENTO" }, "TODOS_OS_OUTROS"),
				id: "personalizado-9",
				nome: "Trava",
			},
		] as Personalizado[];
		const inicio = partidaDe(3, {
			aprimoramentos: personalizados.map(({ id }) => id),
			personalizados,
		});
		const [a, b, c] = ordemDe(inicio) as [string, string, string];
		const estado = semComprar(
			comprando(comprando(inicio, a, "personalizado-9"), b, FINANCEIRO.id),
			c,
		);

		const bloqueados = [a, b, c].filter(
			(id) => visaoDoJogador(estado, id).mesa?.aumentoBloqueado,
		);
		expect(bloqueados).toEqual([c]);
	});
});
