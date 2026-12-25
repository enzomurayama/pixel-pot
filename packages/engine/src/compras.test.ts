import { describe, expect, it } from "vitest";
import { proximoPrazo } from "./alarme.ts";
import { aplicar } from "./aplicar.ts";
import { CATALOGO } from "./aprimoramentos.ts";
import type { Comando } from "./comandos.ts";
import type { Estado, IdJogador } from "./estado.ts";
import { poteDa } from "./mesa.ts";
import { previaDasCompras, previaEliminar } from "./previas.ts";
import {
	aceito,
	agindo,
	ateRodadaReal,
	comprando,
	comSaldos,
	mandar,
	mesaDe,
	ordemDe,
	partidaDe,
	rodadaDe,
	saldoDe,
	saldosDe,
	semComprar,
	vencendo,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const TODOS = CATALOGO.map(({ id }) => id);

/** Uma partida com o catálogo inteiro ligado, na fase de compras. */
const compras = (n: number, aprimoramentos = TODOS) =>
	partidaDe(n, { aprimoramentos });

/** Os jogadores pela ordem de ação: a é o primeiro. */
function assentos(estado: Estado) {
	const [a = "", b = "", c = "", d = ""] = ordemDe(estado);
	return { a, b, c, d };
}

const idDe = (estado: Estado) => rodadaDe(estado).compras?.id ?? -1;

const mesaPara = (estado: Estado, id: IdJogador) => {
	const { mesa } = visaoDoJogador(estado, id);
	if (mesa === null) {
		throw new Error(`${id} não vê a mesa`);
	}
	return mesa;
};

const visto = (estado: Estado, porQuem: IdJogador, id: IdJogador) =>
	mesaPara(estado, porQuem).lugares.find((lugar) => lugar.id === id)?.saldo;

/** Tenta comprar, sem exigir que a compra seja aceita. */
const tentarComprar = (
	estado: Estado,
	idJogador: IdJogador,
	aprimoramento: string,
	alvo: IdJogador | null = null,
	id = idDe(estado),
) =>
	mandar(estado, {
		tipo: "COMPRAR",
		idJogador,
		compras: id,
		aprimoramento,
		alvo,
	});

const recusado = (erro: string) => ({ ok: false, erro });

/** Neste horário, só estes conectados. */
const so = (agora: number, ...conectados: IdJogador[]) => ({
	agora,
	conectados,
	semente: 1,
});

const verificar = { tipo: "VERIFICAR_PRESENCA" } as const;

describe("APR-01 e APR-04 a fase de compras", () => {
	it("começa a rodada, depois do ante e antes das apostas, com o tempo de turno de prazo", () => {
		const estado = compras(3);

		expect(estado.fase).toBe("COMPRAS");
		expect(saldosDe(estado)).toEqual([490, 490, 490]);
		expect(poteDa(rodadaDe(estado))).toBe(30);
		expect(rodadaDe(estado)).toMatchObject({
			compras: { prazo: 61_000, escolhas: [] },
			vez: null,
			prazo: null,
		});
	});

	it("todos escolhem ao mesmo tempo, em qualquer ordem, e a última escolha abre as apostas", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);

		const dois = semComprar(comprando(inicio, c, "seguro"), a);
		expect(dois.fase).toBe("COMPRAS");
		const depois = comprando(dois, b, "cadeado", a);

		expect(depois.fase).toBe("APOSTAS");
		expect(rodadaDe(depois)).toMatchObject({ vez: a, prazo: 61_000 });
	});

	it("cada um escolhe uma vez só por rodada", () => {
		const inicio = compras(3);
		const { a, b } = assentos(inicio);
		const depois = semComprar(comprando(inicio, a, "seguro"), b);

		expect(tentarComprar(depois, a, "escudo")).toEqual(recusado("JA_ESCOLHEU"));
		expect(tentarComprar(depois, b, "escudo")).toEqual(recusado("JA_ESCOLHEU"));
	});

	it("quem não tem saldo para nada conta como já escolhido", () => {
		// O mais barato custa 1x: com o ante e os 10 que têm de sobrar, são 30.
		const estado = comSaldos(compras(3, ["cadeado"]), 29, 30, 500);
		const { a, b, c } = assentos(estado);

		expect(mesaPara(estado, b).compras?.escolheram).toEqual([a]);
		expect(
			mandar(estado, {
				tipo: "NAO_COMPRAR",
				idJogador: a,
				compras: idDe(estado),
			}),
		).toEqual(recusado("JA_ESCOLHEU"));
		expect(semComprar(estado, b, c).fase).toBe("APOSTAS");
	});

	it("se ninguém tem saldo para nada, as apostas já começam", () => {
		const inicio = agindo(
			semComprar(
				comSaldos(compras(3, ["cadeado"]), 39, 39, 500),
				...ordemDe(compras(3)),
			),
			"SAIR",
		);
		const { c } = assentos(inicio);
		const pobres = {
			...inicio,
			mesa: {
				...mesaDe(inicio),
				lugares: mesaDe(inicio).lugares.map((lugar) =>
					lugar.id === c ? { ...lugar, saldo: 15 } : { ...lugar, saldo: 25 },
				),
			},
		};
		// b sai, c leva o pote de 30, e a rodada 2 cobra o ante de cada um.
		const rodada2 = agindo({ ...pobres }, "SAIR");

		expect(rodadaDe(rodada2).numero).toBe(2);
		expect(saldoDe(rodada2, c)).toBe(35);
		expect(rodada2.fase).toBe("COMPRAS");
		expect(mesaPara(rodada2, c).compras?.escolheram).toHaveLength(2);

		const todosPobres = comSaldos(rodada2, 25, 25, 25);
		const depois = aceito(todosPobres, verificar);
		expect(depois.fase).toBe("APOSTAS");
		expect(depois.versao).toBe(todosPobres.versao + 1);
	});

	it("vale em toda rodada, cada fase com o seu identificador", () => {
		const inicio = compras(2);
		const { a, b } = assentos(inicio);
		const rodada2 = agindo(semComprar(inicio, a, b), "SAIR");

		expect(rodada2.fase).toBe("COMPRAS");
		expect(idDe(rodada2)).toBeGreaterThan(idDe(inicio));
		expect(rodadaDe(rodada2).compras?.escolhas).toEqual([]);
	});
});

describe("APR-05 o dinheiro gasto sai do jogo", () => {
	it("sai do saldo na hora, e não vai para o pote nem para ninguém", () => {
		const inicio = compras(2);
		const { a, b } = assentos(inicio);

		const estado = comprando(inicio, a, "pote-gordo");

		expect(saldosDe(estado)).toEqual([470, 490]);
		expect(poteDa(rodadaDe(estado))).toBe(20);
		expect(saldoDe(estado, b)).toBe(490);
	});

	it("não volta na rodada anulada nem para quem sai da rodada", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);
		const apostas = semComprar(comprando(inicio, a, "seguro"), b, c);
		const saiu = agindo(apostas, "SAIR");
		expect(saldoDe(saiu, a)).toBe(470);

		const anulada = aceito(ateRodadaReal(saiu), {
			tipo: "ANULAR_RODADA",
			idJogador: "j1",
		});

		// O ante volta, e a rodada 2 cobra outro.
		expect(saldoDe(anulada, a)).toBe(470);
	});

	it("não volta se a partida acaba durante a própria fase de compras", () => {
		const inicio = compras(2);
		const { a, b } = assentos(inicio);

		const fim = aceito(comprando(inicio, a, "seguro"), {
			tipo: "DECLARAR_VENCEDOR_PARTIDA",
			idJogador: "j1",
			jogador: b,
		});

		expect(fim.fase).toBe("FIM");
		expect([saldoDe(fim, a), saldoDe(fim, b)]).toEqual([480, 500]);
	});
});

describe("APR-18 e APR-08 o que se pode comprar", () => {
	it("Compra que deixaria o comprador quase sem saldo: o que sobra é pelo menos o valor mínimo", () => {
		// 2x = 20; depois do ante, sobram 30 e 29.
		const estado = comSaldos(compras(2, ["seguro", "voz-dupla"]), 40, 39);
		const { a, b } = assentos(estado);

		expect(saldoDe(comprando(estado, a, "seguro"), a)).toBe(10);
		expect(tentarComprar(estado, b, "seguro")).toEqual(
			recusado("SALDO_NAO_COBRE_COMPRA"),
		);
		expect(tentarComprar(estado, b, "voz-dupla").ok).toBe(true);
	});

	it("só os aprimoramentos ligados na sala", () => {
		const estado = compras(2, ["seguro"]);
		const { a } = assentos(estado);

		for (const id of ["escudo", "nada"]) {
			expect(tentarComprar(estado, a, id)).toEqual(
				recusado("APRIMORAMENTO_INDISPONIVEL"),
			);
		}
	});

	it("só quem está na partida", () => {
		const inicio = compras(3);
		const { a } = assentos(inicio);
		const estado = aceito(inicio, {
			tipo: "ELIMINAR_JOGADOR",
			idJogador: "j1",
			jogador: a,
		});

		for (const id of [a, "visitante"]) {
			expect(tentarComprar(estado, id, "seguro")).toEqual(
				recusado("JOGADOR_FORA_DA_PARTIDA"),
			);
		}
	});
});

describe("APR-16 e APR-02 o alvo na compra", () => {
	it("o de um jogador pede outro jogador não eliminado, nunca o comprador", () => {
		const inicio = compras(4);
		const { a, b, c } = assentos(inicio);
		const estado = aceito(inicio, {
			tipo: "ELIMINAR_JOGADOR",
			idJogador: "j1",
			jogador: b,
		});

		for (const alvo of [null, a, b, "visitante"]) {
			expect(tentarComprar(estado, a, "cadeado", alvo)).toEqual(
				recusado("ALVO_INVALIDO"),
			);
		}
		expect(tentarComprar(estado, a, "cadeado", c).ok).toBe(true);
	});

	it("os outros tipos de alvo não levam nenhum", () => {
		const estado = compras(3);
		const { a, b } = assentos(estado);

		for (const id of ["seguro", "cadeado-geral", "gira-a-mesa"]) {
			expect(tentarComprar(estado, a, id, b)).toEqual(
				recusado("ALVO_INVALIDO"),
			);
			expect(tentarComprar(estado, a, id).ok).toBe(true);
		}
	});
});

describe("CONF-04 as escolhas valem enquanto a fase delas estiver aberta", () => {
	it("várias compras feitas sobre a mesma versao valem todas", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);
		const { versao } = inicio;
		const contexto = so(2_000, a, b, c);
		const comum = { versao, compras: idDe(inicio) };
		const comandos: Comando[] = [
			{
				...comum,
				tipo: "COMPRAR",
				idJogador: a,
				aprimoramento: "seguro",
				alvo: null,
			},
			{
				...comum,
				tipo: "COMPRAR",
				idJogador: b,
				aprimoramento: "cadeado",
				alvo: c,
			},
			{ ...comum, tipo: "NAO_COMPRAR", idJogador: c },
		];

		const depois = comandos.reduce((estado, comando) => {
			const resultado = aplicar(estado, comando, contexto);
			if (!resultado.ok) {
				throw new Error(resultado.erro);
			}
			return resultado.estado;
		}, inicio);

		expect(depois).toMatchObject({ fase: "APOSTAS", versao: versao + 3 });
		expect(saldosDe(depois)).toEqual([470, 480, 490]);
	});

	it("uma compra de uma fase anterior é recusada", () => {
		const inicio = compras(2);
		const { a, b } = assentos(inicio);
		const apostas = semComprar(inicio, a, b);
		const rodada2 = agindo(apostas, "SAIR");

		for (const estado of [apostas, rodada2]) {
			expect(tentarComprar(estado, a, "seguro", null, idDe(inicio))).toEqual(
				recusado("COMPRAS_ENCERRADAS"),
			);
		}
		expect(tentarComprar(rodada2, a, "seguro").ok).toBe(true);
	});

	it("no lobby, não há fase de compras", () => {
		const fim = aceito(compras(2), {
			tipo: "DECLARAR_VENCEDOR_PARTIDA",
			idJogador: "j1",
			jogador: "j1",
		});

		expect(
			mandar(fim, { tipo: "NAO_COMPRAR", idJogador: "j1", compras: 0 }),
		).toEqual(recusado("COMPRAS_ENCERRADAS"));
	});
});

describe("INA-01 o prazo da fase de compras", () => {
	it("Jogador não escolhe na fase de compras: o prazo acaba e ele não compra", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);
		const estado = comprando(inicio, b, "seguro");
		const esgotado = { tipo: "TEMPO_ESGOTADO" } as const;

		expect(
			proximoPrazo(aceito(estado, verificar, so(50_000, a, b, c))),
		).toEqual({ tipo: "TEMPO_ESGOTADO", horario: 61_000 });
		expect(mandar(estado, esgotado, so(60_999, a, b, c))).toEqual(
			recusado("PRAZO_ABERTO"),
		);
		const depois = aceito(estado, esgotado, so(61_000, a, b, c));

		expect(depois.fase).toBe("APOSTAS");
		expect(saldosDe(depois)).toEqual([490, 470, 490]);
		// O primeiro turno começa a contar quando a fase fecha.
		expect(rodadaDe(depois)).toMatchObject({ vez: a, prazo: 121_000 });
	});

	it("uma escolha depois do prazo é recusada, mesmo sem o alarme", () => {
		const estado = compras(2);
		const { a, b } = assentos(estado);
		const escolha = {
			tipo: "NAO_COMPRAR",
			idJogador: a,
			compras: idDe(estado),
		} as const;

		expect(mandar(estado, escolha, so(61_000, a, b))).toEqual(
			recusado("COMPRAS_ENCERRADAS"),
		);
	});

	it("com o alarme atrasado, qualquer comando depois do prazo fecha a fase", () => {
		const estado = compras(3);
		const { a, b, c } = assentos(estado);

		const depois = aceito(
			estado,
			{ tipo: "PASSAR_LIDERANCA", idJogador: "j1", jogador: "j2" },
			so(70_000, a, b, c),
		);

		expect(depois).toMatchObject({ fase: "APOSTAS", idLider: "j2" });
		expect(rodadaDe(depois).prazo).toBe(130_000);
	});
});

describe("INA-05 as compras e os desconectados", () => {
	it("a fase fecha assim que todos os conectados escolheram", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);
		const escolha = { tipo: "NAO_COMPRAR", compras: idDe(inicio) } as const;
		const um = aceito(inicio, { ...escolha, idJogador: b }, so(2_000, b, c));
		expect(um.fase).toBe("COMPRAS");

		const depois = aceito(um, { ...escolha, idJogador: c }, so(3_000, b, c));

		// E quem está desconectado tem 10 s no primeiro turno.
		expect(depois.fase).toBe("APOSTAS");
		expect(rodadaDe(depois)).toMatchObject({ vez: a, prazo: 13_000 });
	});

	it("a queda de quem faltava escolher fecha a fase, e a versao sobe", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);
		const estado = semComprar(inicio, a, b);

		const resultado = mandar(estado, verificar, so(5_000, a, b));

		expect(resultado).toMatchObject({
			ok: true,
			mudou: true,
			estado: { fase: "APOSTAS", versao: estado.versao + 1 },
		});
		// Uma queda que não fecha a fase não sobe a versao.
		expect(mandar(inicio, verificar, so(5_000, a, c))).toMatchObject({
			ok: true,
			mudou: true,
			estado: { fase: "COMPRAS", versao: inicio.versao },
		});
	});

	it("sem ninguém conectado, ela espera o prazo", () => {
		const inicio = compras(3);
		const { a } = assentos(inicio);
		const estado = aceito(semComprar(inicio, a), verificar, so(5_000));

		expect(estado.fase).toBe("COMPRAS");
		expect(proximoPrazo(estado)).toEqual({
			tipo: "TEMPO_ESGOTADO",
			horario: 61_000,
		});
		expect(aceito(estado, { tipo: "TEMPO_ESGOTADO" }, so(61_000)).fase).toBe(
			"APOSTAS",
		);
	});

	it("quem sai da sala, é removido ou é eliminado deixa de ser esperado", () => {
		const inicio = compras(4);
		const naoLider = ordemDe(inicio).filter((id) => id !== "j1");
		const [quemSai = "", b = "", c = ""] = naoLider;
		const estado = semComprar(inicio, "j1", b, c);
		const lider = { idJogador: "j1", jogador: quemSai } as const;

		for (const comando of [
			{ tipo: "SAIR_DA_SALA", idJogador: quemSai } as const,
			{ tipo: "REMOVER_JOGADOR", ...lider } as const,
			{ tipo: "ELIMINAR_JOGADOR", ...lider } as const,
		]) {
			const depois = aceito(estado, comando);
			expect(depois.fase).toBe("APOSTAS");
			expect(rodadaDe(depois).vez).not.toBe(quemSai);
		}
	});
});

describe("APO-07 o teto depois das compras", () => {
	it("é a menor pilha que sobrou, também se quem a tinha já saiu", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);
		const estado = comprando(
			semComprar(comprando(inicio, a, "gira-a-mesa"), b),
			c,
			"seguro",
		);

		expect(rodadaDe(estado).teto).toBe(460);
		expect(rodadaDe(agindo(estado, "SAIR")).teto).toBe(460);
	});
});

describe("APR-09 o sigilo das compras", () => {
	it("cada um vê o próprio saldo e a própria compra, e o dos outros como antes das compras", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);
		const estado = comprando(comprando(inicio, a, "seguro"), b, "cadeado", c);
		const apostas = agindo(semComprar(estado, c), 50);

		expect([visto(estado, a, a), visto(estado, a, b)]).toEqual([470, 490]);
		expect(mesaPara(estado, a).minhaCompra).toEqual({
			aprimoramento: "seguro",
			alvo: null,
		});
		// Nas apostas, o que cada um põe no pote é público.
		expect([visto(apostas, a, a), visto(apostas, b, a)]).toEqual([420, 440]);
		expect(visto(apostas, a, b)).toBe(490);
		expect(mesaPara(apostas, c)).toMatchObject({
			minhaCompra: null,
			comprasReveladas: null,
			efeitosACumprir: [],
			compras: null,
		});
	});

	it("todos veem quem já escolheu, mas não se comprou", () => {
		const inicio = compras(4);
		const { a, b, c, d } = assentos(inicio);
		const estado = semComprar(comprando(inicio, c, "seguro"), a);

		for (const id of [a, b, c, d]) {
			expect(mesaPara(estado, id).compras).toEqual({
				id: idDe(inicio),
				prazo: 61_000,
				escolheram: [a, c],
			});
		}
	});

	it("o líder eliminado vê o mesmo que os outros", () => {
		const inicio = compras(4);
		const outros = ordemDe(inicio).filter((id) => id !== "j1");
		const [b = "", c = ""] = outros;
		const estado = comprando(
			aceito(inicio, {
				tipo: "ELIMINAR_JOGADOR",
				idJogador: "j1",
				jogador: "j1",
			}),
			b,
			"seguro",
		);

		expect(visto(estado, "j1", b)).toBe(490);
		expect(mesaPara(estado, "j1").minhaCompra).toBeNull();
		expect(mesaPara(estado, "j1").lugares).toEqual(mesaPara(estado, c).lugares);
		// O saldo de quem foi eliminado saiu do jogo, sem dizer que ele comprou.
		const semB = aceito(estado, {
			tipo: "ELIMINAR_JOGADOR",
			idJogador: "j1",
			jogador: b,
		});
		expect(visto(semB, c, b)).toBe(0);
	});
});

describe("APR-11 a revelação", () => {
	it("quando as apostas fecham, todos veem o comprador, o aprimoramento e o alvo, e o saldo real", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);
		const apostas = semComprar(
			comprando(comprando(inicio, c, "carta-aberta", a), b, "seguro"),
			a,
		);
		const revelada = agindo(apostas, "PASSAR", "PASSAR", "PASSAR");

		for (const estado of [revelada, ateRodadaReal(revelada)]) {
			for (const id of [a, b, c]) {
				expect(mesaPara(estado, id).comprasReveladas).toEqual([
					{
						comprador: b,
						aprimoramento: "seguro",
						alvo: null,
						situacao: "VALE",
						atingidos: [b],
					},
					{
						comprador: c,
						aprimoramento: "carta-aberta",
						alvo: a,
						situacao: "VALE",
						atingidos: [a],
					},
				]);
				expect(visto(estado, id, b)).toBe(470);
			}
		}
	});

	it("na vitória automática e no fim da partida, elas vêm com o resultado da rodada", () => {
		const inicio = compras(2);
		const { a, b } = assentos(inicio);
		const comprou = comprando(inicio, a, "seguro");
		const compra = { comprador: a, aprimoramento: "seguro", alvo: null };

		// Durante a própria fase de compras.
		const fim = aceito(comprou, {
			tipo: "DECLARAR_VENCEDOR_PARTIDA",
			idJogador: "j1",
			jogador: b,
		});
		// Nas apostas, sem ter havido revelação.
		const sozinho = agindo(semComprar(comprou, b), "SAIR");
		// E depois dela.
		const declarada = vencendo(ateRodadaReal(semComprar(comprou, b)), b);

		for (const estado of [fim, sozinho, declarada]) {
			expect(mesaPara(estado, b).ultimaRodada?.compras).toMatchObject([compra]);
		}
		expect(mesaPara(sozinho, b).comprasReveladas).toBeNull();
	});

	it("a compra de quem saiu da sala continua na revelação", () => {
		const inicio = compras(4);
		const naoLider = ordemDe(inicio).filter((id) => id !== "j1");
		const [b = "", c = "", d = ""] = naoLider;
		const estado = semComprar(
			aceito(comprando(inicio, b, "seguro"), {
				tipo: "SAIR_DA_SALA",
				idJogador: b,
			}),
			"j1",
			c,
			d,
		);

		const revelada = agindo(estado, "PASSAR", "PASSAR", "PASSAR");

		expect(mesaPara(revelada, c).comprasReveladas).toMatchObject([
			{ comprador: b, aprimoramento: "seguro", situacao: "SEM_EFEITO" },
		]);
	});
});

describe("APR-15 os efeitos a cumprir", () => {
	it("só os físicos, na ordem do catálogo, e o repetido contra o mesmo alvo uma vez só", () => {
		const inicio = compras(4);
		const { a, b, c, d } = assentos(inicio);
		const estado = [
			{ quem: a, id: "carta-aberta", alvo: d },
			{ quem: b, id: "gira-a-mesa", alvo: null },
			{ quem: c, id: "carta-aberta", alvo: d },
			{ quem: d, id: "seguro", alvo: null },
		].reduce(
			(atual, { quem, id, alvo }) => comprando(atual, quem, id, alvo),
			inicio,
		);

		const revelada = agindo(estado, "PASSAR", "PASSAR", "PASSAR", "PASSAR");

		expect(mesaPara(revelada, a).efeitosACumprir).toEqual([
			{
				aprimoramento: "gira-a-mesa",
				compradores: [b],
				alvo: null,
				participantes: [a, b, c, d],
			},
			{
				aprimoramento: "carta-aberta",
				compradores: [a, c],
				alvo: d,
				participantes: [d],
			},
		]);
	});
});

describe("CONF-03 a pré-visualização das compras", () => {
	it("dá o preço, o saldo depois e o motivo de não poder, na ordem do catálogo", () => {
		const estado = comSaldos(compras(2, ["escudo", "seguro"]), 35, 500);
		const { a, b } = assentos(estado);

		const previa = previaDasCompras(visaoDoJogador(estado, a));

		expect(
			previa?.opcoes.map(({ aprimoramento, ...resto }) => ({
				id: aprimoramento.id,
				...resto,
			})),
		).toEqual([
			{
				id: "seguro",
				preco: 20,
				saldo: 5,
				impedimento: "SALDO_NAO_COBRE_COMPRA",
			},
			{ id: "escudo", preco: 15, saldo: 10, impedimento: null },
		]);
		expect(previa?.alvos).toEqual([b]);
	});

	it("não há o que escolher para quem já escolheu, foi eliminado, ou fora da fase", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);
		const previa = (estado: Estado, id: IdJogador) =>
			previaDasCompras(visaoDoJogador(estado, id));

		expect(previa(semComprar(inicio, a), a)).toBeNull();
		expect(previa(semComprar(inicio, a, b, c), a)).toBeNull();
		expect(previa(inicio, "visitante")).toBeNull();
		const semB = aceito(inicio, {
			tipo: "ELIMINAR_JOGADOR",
			idJogador: "j1",
			jogador: b,
		});
		expect(previa(semB, b)).toBeNull();
		expect(previa(semB, a)?.alvos).toEqual([c]);
	});

	it("antes da revelação, a prévia mostra o saldo dos outros que quem vê conhece", () => {
		const inicio = compras(3);
		const { a, b, c } = assentos(inicio);
		const estado = comprando(comprando(inicio, a, "seguro"), b, "seguro");

		const saldos = previaEliminar(visaoDoJogador(estado, a), c).saldos;

		expect(saldos.find(({ id }) => id === a)?.saldo).toBe(470);
		expect(saldos.find(({ id }) => id === b)?.saldo).toBe(490);
	});
});
