import { describe, expect, it } from "vitest";
import type { CodigoErro } from "../erros.ts";
import { salaCom } from "../teste-util.ts";
import { visaoDoJogador } from "../visao.ts";
import { esquemaMensagemCliente, esquemaMensagemServidor } from "./index.ts";

const idComando = "3f2b8c1e-9d4a-4b6e-8f0a-1c2d3e4f5a6b";

describe("protocolo", () => {
	it("aceita um comando do cliente com idComando e versão", () => {
		const mensagem = {
			tipo: "COMANDO",
			idComando,
			versao: 0,
			comando: { tipo: "ENTRAR", apelido: "Enzo" },
		};

		expect(esquemaMensagemCliente.parse(mensagem)).toEqual(mensagem);
	});

	it.each([
		["sem idComando", { versao: 0 }],
		["com idComando que não é UUID", { idComando: "abc", versao: 0 }],
		["com versão negativa", { idComando, versao: -1 }],
	])("recusa a mensagem %s", (_caso, campos) => {
		const mensagem = {
			tipo: "COMANDO",
			comando: { tipo: "ENTRAR", apelido: "Enzo" },
			...campos,
		};

		expect(esquemaMensagemCliente.safeParse(mensagem).success).toBe(false);
	});

	it("recusa um comando que o protocolo não conhece", () => {
		const mensagem = {
			tipo: "COMANDO",
			idComando,
			versao: 0,
			comando: { tipo: "TROCAR_SALDO", valor: 10 },
		};

		expect(esquemaMensagemCliente.safeParse(mensagem).success).toBe(false);
	});

	it("a visão do engine passa no esquema da mensagem do servidor", () => {
		const visao = visaoDoJogador(salaCom("Enzo"), "j1");

		expect(esquemaMensagemServidor.parse({ tipo: "VISAO", visao })).toEqual({
			tipo: "VISAO",
			visao,
		});
	});

	it("o erro leva um código conhecido", () => {
		const erro: CodigoErro = "APELIDO_EM_USO";

		expect(
			esquemaMensagemServidor.safeParse({ tipo: "ERRO", idComando, erro })
				.success,
		).toBe(true);
		expect(
			esquemaMensagemServidor.safeParse({
				tipo: "ERRO",
				idComando,
				erro: "OUTRO",
			}).success,
		).toBe(false);
	});
});
