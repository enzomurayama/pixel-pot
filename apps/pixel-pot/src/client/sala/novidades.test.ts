import {
	CONFIGURACAO_PADRAO,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import {
	novidade,
	novidadeDaLideranca,
	novidadeDaVotacao,
} from "./novidades.ts";

const ana = {
	id: "ana",
	apelido: "Ana",
	cor: "rosa",
	conectado: true,
} as const;
const beto = {
	id: "beto",
	apelido: "Beto",
	cor: "lima",
	conectado: true,
} as const;

function visao(campos: Partial<VisaoJogador> = {}): VisaoJogador {
	return {
		idSala: "s",
		versao: 1,
		fase: "LOBBY",
		eu: "beto",
		idLider: "ana",
		podeAssumirLideranca: false,
		jogadores: [ana, beto],
		configuracao: CONFIGURACAO_PADRAO,
		mesa: null,
		...campos,
	};
}

function mesa(
	situacao: "ATIVO" | "ELIMINADO",
	eliminados: string[] = [],
	saldo = 0,
): VisaoMesa {
	return {
		partida: 1,
		rodada: 2,
		lugares: [{ id: "beto", saldo, aposta: 0, situacao }],
		ordem: [],
		pote: 0,
		compras: null,
		minhaCompra: null,
		comprasReveladas: null,
		efeitosACumprir: [],
		aumentoBloqueado: false,
		vez: null,
		prazo: null,
		votacao: null,
		votacaoFeita: false,
		ultimaVotacao: null,
		teto: 0,
		maiorAposta: 0,
		ultimaRodada: {
			numero: 1,
			tipo: "VITORIA",
			recebidos: [],
			seguros: [],
			bonus: [],
			eliminados,
			compras: [],
		},
		historico: [],
		vencedores: [],
		removidos: [],
	};
}

describe("o que o líder fez com quem olha", () => {
	it("nada a contar na primeira visão, nem numa mudança comum", () => {
		expect(novidade(null, visao(), true)).toBeNull();
		expect(novidade(visao(), visao({ versao: 2 }), true)).toBeNull();
		// Quem entra agora numa sala vazia já entra como líder.
		expect(
			novidade(visao({ eu: null }), visao({ idLider: "beto" }), true),
		).toBeNull();
	});

	it("INA-04: conta a quem foi removido", () => {
		expect(novidade(visao(), visao({ eu: null }), true)).toMatch(/tirou você/);
	});

	it("LID-01: conta a quem recebeu a liderança", () => {
		expect(novidade(visao(), visao({ idLider: "beto" }), true)).toMatch(
			/liderança/,
		);
	});

	it("ELI-06: conta a quem o líder eliminou, mas não a quem saiu por saldo", () => {
		const antes = visao({ mesa: mesa("ATIVO") });

		expect(novidade(antes, visao({ mesa: mesa("ELIMINADO") }), true)).toMatch(
			/eliminou você/,
		);
		expect(
			novidade(antes, visao({ mesa: mesa("ELIMINADO", ["beto"]) }), true),
		).toBeNull();
		expect(
			novidade(
				visao({ mesa: mesa("ELIMINADO") }),
				visao({ mesa: mesa("ELIMINADO") }),
				true,
			),
		).toBeNull();
	});

	it("ELI-06: depois de uma queda da conexão, só conta quando a causa é certa", () => {
		const antes = visao({ mesa: mesa("ATIVO") });

		// Pode ter perdido por saldo numa rodada que já não é a última.
		expect(
			novidade(antes, visao({ mesa: mesa("ELIMINADO") }), false),
		).toBeNull();
		// Com saldo para o ante, só o líder elimina.
		expect(
			novidade(antes, visao({ mesa: mesa("ELIMINADO", [], 490) }), false),
		).toMatch(/eliminou você/);
	});
});

describe("INA-02 o que houve com a votação", () => {
	const aberta = { id: 7, alvo: "ana", prazo: 1, eleitor: true, votou: false };
	const com = (campos: Partial<VisaoMesa>) =>
		visao({ mesa: { ...mesa("ATIVO"), ...campos } });
	const acabou = (resultado: "PASSOU" | "FALHOU" | "CANCELADA", alvo = "ana") =>
		com({ vez: alvo, ultimaVotacao: { id: 7, alvo, resultado } });

	it("conta que abriu, uma vez, e não a quem abriu", () => {
		const antes = com({});
		const depois = com({ votacao: aberta });

		expect(novidadeDaVotacao(antes, depois, true)).toEqual({
			texto: "Abriram uma votação para tirar Ana da rodada.",
			semFalta: false,
		});
		expect(novidadeDaVotacao(depois, depois, true)).toBeNull();
		expect(
			novidadeDaVotacao(
				antes,
				com({ votacao: { ...aberta, votou: true } }),
				true,
			),
		).toBeNull();
		expect(novidadeDaVotacao(null, depois, true)).toBeNull();
	});

	it.each([
		["PASSOU", "ana", /Ana saiu da rodada,/],
		["PASSOU", "beto", /você saiu da rodada,/],
		["FALHOU", "ana", /o turno ainda é de Ana/],
		["FALHOU", "beto", /o turno ainda é seu/],
		["CANCELADA", "ana", /foi cancelada/],
	] as const)("conta que acabou: %s contra %s", (resultado, alvo, texto) => {
		const depois = acabou(resultado, alvo);

		const recado = novidadeDaVotacao(com({ votacao: aberta }), depois, true);

		expect(recado?.texto).toMatch(texto);
		expect(recado?.semFalta).toBe(true);
		expect(novidadeDaVotacao(depois, depois, true)).toBeNull();
	});

	it("se a votação acabou a rodada, o recado diz qual foi (APO-09)", () => {
		const depois = visao({
			mesa: { ...(acabou("PASSOU").mesa as VisaoMesa), rodada: 3 },
		});
		const texto = (antes: VisaoJogador, seguidas: boolean) =>
			novidadeDaVotacao(antes, depois, seguidas)?.texto;

		expect(texto(com({ votacao: aberta }), true)).toMatch(/da rodada 2,/);
		expect(texto(com({ votacao: aberta }), false)).toMatch(/da rodada 2,/);
		// Não dá para saber em que rodada foi.
		expect(texto(com({}), false)).toMatch(/da rodada,/);
	});

	it("se a vez já passou enquanto a conexão caiu, não diz que o turno continua", () => {
		const depois = visao({
			mesa: { ...(acabou("FALHOU").mesa as VisaoMesa), vez: "beto" },
		});

		expect(
			novidadeDaVotacao(com({ votacao: aberta }), depois, false)?.texto,
		).toBe("A votação para tirar Ana falhou.");
	});
});

describe("LID-02 a liderança de quem está offline", () => {
	const livre = () => visao({ podeAssumirLideranca: true });

	it("avisa uma vez que dá para assumir, também a quem abre a página depois", () => {
		expect(novidadeDaLideranca(visao({}), livre(), true)).toEqual({
			texto: expect.stringMatching(/está offline há mais de 2 minutos/),
			semFalta: false,
		});
		expect(novidadeDaLideranca(null, livre(), true)).not.toBeNull();
		expect(novidadeDaLideranca(livre(), livre(), true)).toBeNull();
		expect(novidadeDaLideranca(livre(), visao({}), true)).toBeNull();
	});

	it("diz ao líder que volta que a liderança passou a outro", () => {
		const antes = visao({ eu: "ana", idLider: "ana" });
		const depois = visao({ eu: "ana", idLider: "beto" });

		expect(novidadeDaLideranca(antes, depois, false)?.texto).toBe(
			"Enquanto você estava offline, a liderança passou para Beto.",
		);
		// A página estava escondida, com a conexão ainda aberta.
		const escondida = {
			...antes,
			jogadores: [{ ...ana, conectado: false }, beto],
		};
		expect(novidadeDaLideranca(escondida, depois, true)).toEqual({
			texto: "Enquanto você estava offline, a liderança passou para Beto.",
			semFalta: true,
		});
		// Foi ele quem passou: não é novidade.
		expect(novidadeDaLideranca(antes, depois, true)).toBeNull();
		expect(novidadeDaLideranca(antes, antes, false)).toBeNull();
	});
});
