import { describe, expect, it } from "vitest";
import { aplicar } from "./aplicar.ts";
import type { Comando } from "./comandos.ts";
import { type Estado, MAXIMO_JOGADORES } from "./estado.ts";
import { contexto, salaCom } from "./teste-util.ts";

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

		expect(estado.jogadores).toEqual([
			{ id: "j1", apelido: "Enzo" },
			{ id: "j2", apelido: "Ana" },
		]);
	});

	it("aceita apelidos de 1 e de 16 caracteres", () => {
		const estado = salaCom("A", "B".repeat(16));

		expect(estado.jogadores).toHaveLength(2);
	});

	it("conta os caracteres acentuados como um só", () => {
		const resultado = entrar(salaCom(), "j1", "ã".repeat(16));

		expect(resultado.ok).toBe(true);
	});

	it.each([
		["vazio", ""],
		["com 17 caracteres", "B".repeat(17)],
		["com espaço no começo", " Enzo"],
		["com espaço no fim", "Enzo "],
		["só com espaços", "   "],
	])("recusa o apelido %s", (_caso, apelido) => {
		const resultado = entrar(salaCom(), "j1", apelido);

		expect(resultado).toEqual({ ok: false, erro: "APELIDO_INVALIDO" });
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
		const resultado = entrar(salaCom(), "j1", "a\u0303".repeat(16));

		expect(resultado.ok && resultado.estado.jogadores[0]?.apelido).toBe(
			"\u00e3".repeat(16),
		);
	});

	it("recusa um segundo ENTRAR de quem já está sentado", () => {
		const resultado = entrar(salaCom("Enzo"), "j1", "Outro");

		expect(resultado).toEqual({ ok: false, erro: "JOGADOR_JA_SENTADO" });
	});

	it("troca o apelido no lobby", () => {
		const resultado = trocarApelido(salaCom("Enzo", "Ana"), "j2", "Aninha");

		expect(resultado.ok && resultado.estado.jogadores[1]).toEqual({
			id: "j2",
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
