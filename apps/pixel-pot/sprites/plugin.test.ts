import {
	copyFileSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { corEm, gravarPng, lerPng } from "./imagem.ts";
import { gerar } from "./plugin.ts";
import { catalogoCom, desenho } from "./teste-exemplos.ts";

let raiz: string;

beforeEach(() => {
	raiz = mkdtempSync(join(tmpdir(), "sprites-"));
	mkdirSync(join(raiz, "arte"));
	writeFileSync(
		join(raiz, "tema.css"),
		"@theme static { --color-contorno: #141013; --color-ouro: #f9a31b; }",
	);
});

afterEach(() => rmSync(raiz, { recursive: true }));

const catalogo = catalogoCom({
	sprites: { moeda: {} },
	molduras: { mesa: { fatia: 2, aneis: 1 } },
});

const rodar = () =>
	gerar({
		tema: join(raiz, "tema.css"),
		arte: [{ pasta: join(raiz, "arte"), catalogo }],
		saida: join(raiz, "saida"),
	});

const gravar = (nome: string, arquivo: Uint8Array) =>
	writeFileSync(join(raiz, "arte", nome), arquivo);

/** Os nomes dos chunks de um PNG, em ordem. */
function chunks(arquivo: Buffer): string[] {
	const nomes: string[] = [];
	for (let i = 8; i < arquivo.length; i += arquivo.readUInt32BE(i) + 12) {
		nomes.push(arquivo.toString("latin1", i + 4, i + 8));
	}
	return nomes;
}

/** O mesmo PNG com um perfil de cor: um gAMA logo depois do cabeçalho. */
function comGama(arquivo: Uint8Array): Buffer {
	const png = Buffer.from(arquivo);
	const fimDoCabecalho = 8 + 25;
	// Tamanho 4, "gAMA", o valor 1,0 (100000) e o CRC dos dois.
	const gama = Buffer.from("0000000467414d41000186a031e8965f", "hex");
	return Buffer.concat([
		png.subarray(0, fimDoCabecalho),
		gama,
		png.subarray(fimDoCabecalho),
	]);
}

describe("VIS-04 gerador de sprites", () => {
	it("grava o atlas e as molduras, e publica o manifesto", () => {
		gravar("moeda.png", gravarPng(desenho(16, 16, [[3, 4, "#f9a31b"]])));
		gravar("moldura-mesa.png", gravarPng(desenho(6, 6, [[0, 1, "#141013"]])));

		const codigo = rodar();

		const atlas = lerPng(readFileSync(join(raiz, "saida/atlas.png")));
		expect(corEm(atlas, 2 + 3, 2 + 4)).toBe("#f9a31b");
		expect(codigo).toContain(
			'export const sprites = {"moeda":{"lado":16,"lugares":{"unica":[[2,2]]}}};',
		);
		// A moldura sai 8 vezes maior, com o corte na mesma escala.
		const mesa = lerPng(readFileSync(join(raiz, "saida/moldura-mesa.png")));
		expect([mesa.largura, mesa.altura]).toEqual([48, 48]);
		expect([corEm(mesa, 7, 8), corEm(mesa, 7, 15), corEm(mesa, 8, 8)]).toEqual([
			"#141013",
			"#141013",
			null,
		]);
		expect(codigo).toMatch(
			/"mesa": \{ url: \w+, corte: 16, fatia: 2, aneis: 1 \}/,
		);
	});

	it("ignora o perfil de cor do PNG, e não o grava na saída", () => {
		const moeda = comGama(gravarPng(desenho(16, 16, [[3, 4, "#f9a31b"]])));
		expect(chunks(moeda)).toContain("gAMA");
		gravar("moeda.png", moeda);
		gravar("moldura-mesa.png", gravarPng(desenho(6, 6)));

		rodar();

		const atlas = readFileSync(join(raiz, "saida/atlas.png"));
		expect(corEm(lerPng(atlas), 5, 6)).toBe("#f9a31b");
		expect(new Set(chunks(atlas))).toEqual(new Set(["IHDR", "IDAT", "IEND"]));
	});

	it("quebra o build com todas as falhas, cada uma com o arquivo", () => {
		gravar("moeda.png", gravarPng(desenho(16, 16, [[5, 9, "#ffffff"]])));
		copyFileSync(join(raiz, "arte/moeda.png"), join(raiz, "arte/sobra.png"));

		expect(rodar).toThrow(
			[
				"sobra.png: falta a entrada no catalogo.ts",
				"moldura-mesa.png: está no catalogo.ts, mas falta o arquivo",
				"moeda.png: pixel (5, 9): a cor #ffffff não está no tema.css",
			].join("\n"),
		);
	});
});
