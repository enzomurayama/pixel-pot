import { describe, expect, it } from "vitest";
import { aplicar } from "./aplicar.ts";
import type { Comando } from "./comandos.ts";
import { CORES_FICHA } from "./cores.ts";
import { type Estado, MAXIMO_JOGADORES } from "./estado.ts";
import { aceito, contexto, salaCom } from "./teste-util.ts";

function entrar(estado: Estado, idJogador: string, apelido: string) {
	const comando: Comando = {
		tipo: "ENTRAR",
		idJogador,
		apelido,
		versao: estado.versao,
	};
	return aplicar(estado, comando, contexto);
}

function trocarApelido(estado: Estado, idJogador: string, apelido: string) {
	const comando: Comando = {
		tipo: "TROCAR_APELIDO",
		idJogador,
		apelido,
		versao: estado.versao,
	};
	return aplicar(estado, comando, contexto);
}

describe("SALA-01 quem cria a sala vira o líder", () => {
	it("o primeiro a entrar vira o líder", () => {
		const estado = salaCom("Enzo");

		expect(estado.idLider).toBe("j1");
	});

	it("quem entra depois não tira a liderança do primeiro", () => {
		const estado = salaCom("Enzo", "Ana", "Bia");

		expect(estado.idLider).toBe("j1");
	});
});

describe("SALA-02 entrar só com um apelido", () => {
	it("entra com o apelido e fica sentado na sala", () => {
		const estado = salaCom("Enzo", "Ana");

		expect(estado.jogadores).toMatchObject([
			{ id: "j1", apelido: "Enzo" },
			{ id: "j2", apelido: "Ana" },
		]);
	});

	it("aceita apelidos de 1 e de 12 caracteres", () => {
		const estado = salaCom("A", "B".repeat(12));

		expect(estado.jogadores).toHaveLength(2);
	});

	it("conta os caracteres acentuados como um só", () => {
		const resultado = entrar(salaCom(), "j1", "ã".repeat(12));

		expect(resultado.ok).toBe(true);
	});

	it.each([
		["vazio", ""],
		["com 13 caracteres", "B".repeat(13)],
		["com espaço no começo", " Enzo"],
		["com espaço no fim", "Enzo "],
		["só com espaços", "   "],
	])("recusa o apelido %s", (_caso, apelido) => {
		const resultado = entrar(salaCom(), "j1", apelido);

		expect(resultado).toEqual({ ok: false, erro: "APELIDO_INVALIDO" });
	});

	it.each([
		["só com um caractere invisível", "\u200b"],
		["com um invisível no fim", "Enzo\u200b"],
		["com um invisível no meio", "En\u00adzo"],
		["que inverte o texto", "\u202eoznE"],
		["com quebra de linha", "En\nzo"],
		["com o espaço vazio do braille", "\u2800"],
		["com o espaço vazio do coreano", "\u3164"],
		["com meio par de um emoji", "\ud83d"],
		["com uma variação depois de uma letra", "Enzo\ufe0f"],
		["com texto escondido numa bandeira", "\u{1f3f4}\u{e0061}\u{e007f}"],
	])("recusa o apelido %s", (_caso, apelido) => {
		const resultado = entrar(salaCom(), "j1", apelido);

		expect(resultado).toEqual({ ok: false, erro: "APELIDO_INVALIDO" });
	});

	it.each([
		["com variação de cor", "Ana \u2764\ufe0f"],
		["com tom de pele", "Ana \u{1f44d}\u{1f3fd}"],
		["composto", "\u{1f468}\u200d\u{1f469}\u200d\u{1f467}"],
		["de tecla", "Ana 1\ufe0f\u20e3"],
		["em forma de texto", "Ana \u2764\ufe0e"],
		[
			"de bandeira do Reino Unido",
			"\u{1f3f4}\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}",
		],
	])("aceita um emoji %s", (_caso, apelido) => {
		const resultado = entrar(salaCom(), "j1", apelido);

		expect(resultado.ok && resultado.estado.jogadores[0]?.apelido).toBe(
			apelido,
		);
	});

	it.each([
		["um emoji com e sem variação de cor", "Ana \u2764", "Ana \u2764\ufe0f"],
		["um espaço e dois", "Ana Lu", "Ana  Lu"],
		["um espaço comum e um que não quebra", "Ana Lu", "Ana\u00a0Lu"],
	])("recusa apelidos iguais na tela: %s", (_caso, primeiro, segundo) => {
		const resultado = entrar(salaCom(primeiro), "j2", segundo);

		expect(resultado).toEqual({ ok: false, erro: "APELIDO_EM_USO" });
	});

	it("aceita espaços no meio do apelido", () => {
		const resultado = entrar(salaCom(), "j1", "Ana Lu");

		expect(resultado.ok).toBe(true);
	});

	it("recusa o apelido em uso sem diferenciar maiúsculas de minúsculas", () => {
		const resultado = entrar(salaCom("Enzo"), "j2", "enzo");

		expect(resultado).toEqual({ ok: false, erro: "APELIDO_EM_USO" });
	});

	it("dois jogadores com o mesmo apelido: o segundo é recusado ao entrar", () => {
		const estado = salaCom("Enzo");

		const resultado = entrar(estado, "j2", "Enzo");

		expect(resultado).toEqual({ ok: false, erro: "APELIDO_EM_USO" });
		expect(estado.jogadores).toHaveLength(1);
	});

	it("recusa o mesmo apelido escrito com outra forma Unicode", () => {
		const nfc = "Jos\u00e9";
		const nfd = "Jose\u0301";

		const resultado = entrar(salaCom(nfc), "j2", nfd);

		expect(resultado).toEqual({ ok: false, erro: "APELIDO_EM_USO" });
	});

	it("guarda o apelido na forma NFC e conta o acento junto da letra", () => {
		const resultado = entrar(salaCom(), "j1", "a\u0303".repeat(12));

		expect(resultado.ok && resultado.estado.jogadores[0]?.apelido).toBe(
			"\u00e3".repeat(12),
		);
	});

	it("recusa um segundo ENTRAR de quem já está sentado", () => {
		const resultado = entrar(salaCom("Enzo"), "j1", "Outro");

		expect(resultado).toEqual({ ok: false, erro: "JOGADOR_JA_SENTADO" });
	});

	it("troca o apelido no lobby", () => {
		const antes = salaCom("Enzo", "Ana");
		const resultado = trocarApelido(antes, "j2", "Aninha");

		// A cor de ficha não muda com o apelido (VIS-07).
		expect(resultado.ok && resultado.estado.jogadores[1]).toEqual({
			...antes.jogadores[1],
			apelido: "Aninha",
		});
	});

	it("deixa trocar só as maiúsculas do próprio apelido", () => {
		const resultado = trocarApelido(salaCom("Enzo"), "j1", "ENZO");

		expect(resultado.ok && resultado.estado.jogadores[0]?.apelido).toBe("ENZO");
	});

	it("recusa trocar para o apelido de outro jogador", () => {
		const resultado = trocarApelido(salaCom("Enzo", "Ana"), "j2", "ENZO");

		expect(resultado).toEqual({ ok: false, erro: "APELIDO_EM_USO" });
	});

	it("recusa trocar para um apelido inválido", () => {
		const resultado = trocarApelido(salaCom("Enzo"), "j1", "Enzo ");

		expect(resultado).toEqual({ ok: false, erro: "APELIDO_INVALIDO" });
	});

	it("recusa a troca de apelido de quem não está sentado", () => {
		const resultado = trocarApelido(salaCom("Enzo"), "j9", "Zé");

		expect(resultado).toEqual({ ok: false, erro: "JOGADOR_INEXISTENTE" });
	});
});

describe("SALA-03 a sala aceita até 10 jogadores", () => {
	const dez = Array.from({ length: MAXIMO_JOGADORES }, (_, i) => `P${i + 1}`);

	it("aceita o décimo jogador", () => {
		const estado = salaCom(...dez);

		expect(estado.jogadores).toHaveLength(10);
	});

	it("recusa o décimo primeiro jogador", () => {
		const resultado = entrar(salaCom(...dez), "j11", "P11");

		expect(resultado).toEqual({ ok: false, erro: "SALA_CHEIA" });
	});
});

describe("VIS-07 cor de ficha sorteada ao entrar", () => {
	/** Uma sala com n jogadores, cada um sentado com uma semente própria. */
	function salaSorteada(n: number, semente: number): Estado {
		return Array.from({ length: n }).reduce<Estado>(
			(estado, _, i) =>
				aceito(
					estado,
					{
						tipo: "ENTRAR",
						idJogador: `j${i + 1}`,
						apelido: `P${i + 1}`,
					},
					{ ...contexto, semente: semente + i * 7_919 },
				),
			salaCom(),
		);
	}
	const cores = (estado: Estado) => estado.jogadores.map(({ cor }) => cor);

	it("numa sala cheia, cada jogador tem uma das 10 cores, sem repetir", () => {
		for (let semente = 0; semente < 200; semente++) {
			expect(cores(salaSorteada(MAXIMO_JOGADORES, semente)).sort()).toEqual(
				[...CORES_FICHA].sort(),
			);
		}
	});

	it("a mesma semente dá a mesma cor", () => {
		expect(cores(salaSorteada(5, 42))).toEqual(cores(salaSorteada(5, 42)));
	});

	it("a cor muda com a semente: todas as 10 podem sair para o primeiro", () => {
		const primeiras = new Set(
			Array.from({ length: 200 }, (_, i) => cores(salaSorteada(1, i))[0]),
		);

		expect(primeiras.size).toBe(CORES_FICHA.length);
	});

	it("a entrada de outro jogador não muda a cor de quem já está na sala", () => {
		const antes = salaSorteada(3, 7);
		const depois = aceito(
			antes,
			{ tipo: "ENTRAR", idJogador: "j9", apelido: "Zé" },
			{ ...contexto, semente: 99 },
		);

		expect(cores(depois).slice(0, 3)).toEqual(cores(antes));
	});
});
