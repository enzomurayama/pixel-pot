import { describe, expect, it } from "vitest";
import { type Estado, RODADAS_NO_HISTORICO } from "./estado.ts";
import {
	aceito,
	agindo,
	ateRodadaReal,
	comprando,
	mesaDe,
	ordemDe,
	partidaDe,
	semComprar,
	vencendo,
} from "./teste-util.ts";
import { visaoDoJogador } from "./visao.ts";

const historicoPara = (estado: Estado, id: string) =>
	visaoDoJogador(estado, id).mesa?.historico;

/** Os ids na ordem de ação, com nomes curtos. */
const assentos = (estado: Estado) => {
	const [a = "", b = "", c = ""] = ordemDe(estado);
	return { a, b, c };
};

/** Quem abre a rodada sai, e a rodada de dois jogadores acaba. */
const desistindo = (estado: Estado) => agindo(estado, "SAIR");

describe("ARQ-04 o histórico da partida", () => {
	it("começa vazio, e a rodada em andamento não está nele", () => {
		const estado = agindo(partidaDe(3), 100);

		expect(mesaDe(estado).historico).toEqual([]);
		expect(historicoPara(estado, "j2")).toEqual([]);
	});

	it("guarda as apostas, quem saiu, o resultado e os vencedores de cada rodada", () => {
		const estado = agindo(partidaDe(3), 100, "SAIR", "COBRIR");
		const { a, b, c } = assentos(estado);

		const depois = vencendo(ateRodadaReal(estado), c);

		expect(mesaDe(depois).historico).toEqual([
			{
				numero: 1,
				tipo: "VITORIA",
				recebidos: [{ id: c, valor: 230 }],
				seguros: [],
				bonus: [],
				eliminados: [],
				compras: [],
				apostas: [
					{ id: a, ante: 10, aposta: 100, saiu: false },
					{ id: b, ante: 10, aposta: 0, saiu: true },
					{ id: c, ante: 10, aposta: 100, saiu: false },
				],
				eliminadosPeloLider: [],
				removidos: [],
			},
		]);
	});

	it("ARQ-04: a 21ª rodada tira a mais antiga", () => {
		let estado = partidaDe(2);
		for (let rodada = 1; rodada <= RODADAS_NO_HISTORICO; rodada++) {
			estado = desistindo(estado);
		}
		const numeros = () => mesaDe(estado).historico.map(({ numero }) => numero);
		expect(RODADAS_NO_HISTORICO).toBe(20);
		expect(numeros()).toHaveLength(20);
		expect(numeros()[0]).toBe(1);

		estado = desistindo(estado);

		expect(numeros()).toHaveLength(20);
		expect(numeros()[0]).toBe(2);
		expect(numeros().at(-1)).toBe(21);
	});

	it("ELI-01, ELI-06 e INA-04: separa quem ficou sem saldo, quem o líder eliminou e quem saiu da sala", () => {
		const estado = partidaDe(5);
		const [x = "", y = ""] = ordemDe(estado).filter((id) => id !== "j1");
		const comando = { idJogador: "j1" } as const;

		const semDois = aceito(
			aceito(estado, { ...comando, tipo: "ELIMINAR_JOGADOR", jogador: x }),
			{ ...comando, tipo: "REMOVER_JOGADOR", jogador: y },
		);
		// Os três que ficam apostam o máximo, e quem abre leva tudo.
		const [quemAbre = "", ...outros] = ordemDe(semDois).filter(
			(id) => id !== x && id !== y,
		);
		const real = ateRodadaReal(agindo(semDois, "MAXIMO", "COBRIR", "COBRIR"));
		const depois = vencendo(real, quemAbre);

		const [rodada] = mesaDe(depois).historico;
		expect(rodada?.eliminadosPeloLider).toEqual([x]);
		expect(rodada?.removidos).toEqual([y]);
		expect(new Set(rodada?.eliminados)).toEqual(new Set(outros));
	});

	it("ELI-06: a rodada em que o líder tira o último adversário também entra, no FIM", () => {
		const estado = partidaDe(2);
		const outro = ordemDe(estado).find((id) => id !== "j1") ?? "";

		const fim = aceito(estado, {
			tipo: "ELIMINAR_JOGADOR",
			idJogador: "j1",
			jogador: outro,
		});

		expect(fim.fase).toBe("FIM");
		expect(historicoPara(fim, outro)).toMatchObject([
			{ numero: 1, eliminadosPeloLider: [outro] },
		]);
	});

	it("SALA-14: uma nova partida começa com o histórico vazio", () => {
		const fim = aceito(desistindo(partidaDe(2)), {
			tipo: "DECLARAR_VENCEDOR_PARTIDA",
			idJogador: "j1",
			jogador: "j1",
		});
		expect(mesaDe(fim).historico).toHaveLength(2);

		const lobby = aceito(fim, { tipo: "NOVA_PARTIDA", idJogador: "j1" });
		const outra = aceito(lobby, { tipo: "COMECAR_JOGO", idJogador: "j1" });

		expect(mesaDe(outra).historico).toEqual([]);
	});
});

describe("APR-09 e ARQ-07 as compras no histórico", () => {
	const comCompras = () => {
		const estado = partidaDe(3, { aprimoramentos: ["seguro", "carta-aberta"] });
		const { a, b, c } = assentos(estado);
		return {
			a,
			b,
			c,
			compradas: semComprar(
				comprando(comprando(estado, a, "carta-aberta", b), b, "seguro"),
				c,
			),
		};
	};

	it("só entram quando a rodada acaba, iguais para todos", () => {
		const { a, b, c, compradas } = comCompras();
		const real = ateRodadaReal(compradas);
		for (const estado of [compradas, real]) {
			expect(historicoPara(estado, c)).toEqual([]);
		}

		const depois = vencendo(real, a);

		for (const id of [a, b, c]) {
			expect(historicoPara(depois, id)).toMatchObject([
				{
					compras: [
						{ comprador: b, aprimoramento: "seguro", situacao: "VALE" },
						{
							comprador: a,
							aprimoramento: "carta-aberta",
							alvo: b,
							situacao: "VALE",
							atingidos: [b],
						},
					],
				},
			]);
		}
	});

	it("SALA-07: quem não tem assento não recebe o histórico", () => {
		const { a, compradas } = comCompras();
		const depois = vencendo(ateRodadaReal(compradas), a);

		expect(visaoDoJogador(depois, null).mesa).toBeNull();
	});
});
