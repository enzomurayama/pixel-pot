import { describe, expect, it } from "vitest";
import type { CodigoErro } from "../erros.ts";
import { salaCom } from "../teste-util.ts";
import { visaoDoJogador } from "../visao.ts";
import {
	CODIGO_FECHAMENTO,
	esquemaMensagemCliente,
	esquemaMensagemServidor,
	VERSAO_PROTOCOLO,
} from "./index.ts";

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

		const mensagem = { tipo: "VISAO", agora: 1_000, visao };
		expect(esquemaMensagemServidor.parse(mensagem)).toEqual(mensagem);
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

	it("SALA-08 e SALA-09: o RECONECTAR leva o token, o link, ou os dois", () => {
		const link = { codigo: "def", token: "x".repeat(36) };
		for (const credencial of [
			{ token: "abc" },
			{ link },
			{ token: "abc", link },
		]) {
			const mensagem = { tipo: "RECONECTAR", ...credencial };
			expect(esquemaMensagemCliente.parse(mensagem)).toEqual(mensagem);
		}
		expect(
			esquemaMensagemCliente.safeParse({ tipo: "RECONECTAR", token: "" })
				.success,
		).toBe(false);
		expect(
			esquemaMensagemCliente.safeParse({
				tipo: "RECONECTAR",
				token: "x".repeat(65),
			}).success,
		).toBe(false);
		// Um token curto daria para adivinhar.
		expect(
			esquemaMensagemCliente.safeParse({
				tipo: "RECONECTAR",
				link: { ...link, token: "x".repeat(31) },
			}).success,
		).toBe(false);
	});

	it("SALA-08 e ARQ-10: o servidor manda a sessão e a versão incompatível", () => {
		const sessao = { tipo: "SESSAO", token: "abc" };
		const versao = {
			tipo: "VERSAO_INCOMPATIVEL",
			versaoServidor: VERSAO_PROTOCOLO,
		};

		expect(esquemaMensagemServidor.parse(sessao)).toEqual(sessao);
		expect(esquemaMensagemServidor.parse(versao)).toEqual(versao);
	});

	it("ARQ-10: os códigos de fechamento são próprios e distintos", () => {
		const codigos = Object.values(CODIGO_FECHAMENTO);

		expect(new Set(codigos).size).toBe(codigos.length);
		for (const codigo of codigos) {
			expect(codigo).toBeGreaterThanOrEqual(4000);
			expect(codigo).toBeLessThan(5000);
		}
	});
});
