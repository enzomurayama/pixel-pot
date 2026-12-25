import { afterEach, describe, expect, it, vi } from "vitest";
import {
	apagarToken,
	esquecerTokenDoLink,
	guardarToken,
	lerToken,
	tokenDoLink,
} from "./sessao.ts";

const ID_SALA = "AAAAAAAAAAAAAAAAAAAAAA";

function armazenamento(): Storage {
	const dados = new Map<string, string>();
	return {
		getItem: (chave) => dados.get(chave) ?? null,
		setItem: (chave, valor) => dados.set(chave, valor),
		removeItem: (chave) => dados.delete(chave),
		clear: () => dados.clear(),
		key: () => null,
		get length() {
			return dados.size;
		},
	} as Storage;
}

afterEach(() => {
	apagarToken(ID_SALA, lerToken(ID_SALA));
	vi.unstubAllGlobals();
});

describe("SALA-08 token no aparelho", () => {
	it("guarda o token por sala e o apaga", () => {
		vi.stubGlobal("localStorage", armazenamento());

		guardarToken(ID_SALA, "t1");

		expect(lerToken(ID_SALA)).toBe("t1");
		expect(localStorage.getItem(`pixel-pot:sessao:${ID_SALA}`)).toBe("t1");
		expect(lerToken("BBBBBBBBBBBBBBBBBBBBBB")).toBeNull();
		apagarToken(ID_SALA, "t1");
		expect(lerToken(ID_SALA)).toBeNull();
	});

	it("SALA-09: não apaga o token que outra aba acabou de guardar", () => {
		vi.stubGlobal("localStorage", armazenamento());
		guardarToken(ID_SALA, "novo");

		apagarToken(ID_SALA, "antigo");

		expect(lerToken(ID_SALA)).toBe("novo");
	});

	it("SALA-09: o pedido repetido de um link leva o mesmo token, e outro link leva outro", () => {
		vi.stubGlobal("localStorage", armazenamento());

		const primeiro = tokenDoLink(ID_SALA, "c1");

		expect(tokenDoLink(ID_SALA, "c1")).toBe(primeiro);
		expect(tokenDoLink(ID_SALA, "c2")).not.toBe(primeiro);
		const segundo = tokenDoLink(ID_SALA, "c2");
		esquecerTokenDoLink(ID_SALA);
		expect(tokenDoLink(ID_SALA, "c2")).not.toBe(segundo);
	});

	it("sem localStorage, o token dura na memória da aba", () => {
		vi.stubGlobal("localStorage", {
			getItem: () => {
				throw new Error("bloqueado");
			},
			setItem: () => {
				throw new Error("cheio");
			},
			removeItem: () => {
				throw new Error("bloqueado");
			},
		});

		guardarToken(ID_SALA, "t1");

		expect(lerToken(ID_SALA)).toBe("t1");
		apagarToken(ID_SALA, "t1");
		expect(lerToken(ID_SALA)).toBeNull();
	});
});
