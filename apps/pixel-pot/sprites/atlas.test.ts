import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CORES_FICHA } from "@pixel-pot/engine";
import { describe, expect, it } from "vitest";
import { catalogo } from "../src/client/arte/catalogo.ts";
import { montarAtlas } from "./atlas.ts";
import { CHAVES, lerTema } from "./cores.ts";
import { corEm, type Imagem, lerPng } from "./imagem.ts";
import { catalogoCom, desenho } from "./teste-exemplos.ts";

const cliente = fileURLToPath(new URL("../src/client/", import.meta.url));
const tema = lerTema(readFileSync(`${cliente}tema.css`, "utf8"));
const arte = new Map(
	readdirSync(`${cliente}arte`)
		.filter((nome) => nome.endsWith(".png"))
		.map((nome) => [nome, lerPng(readFileSync(`${cliente}arte/${nome}`))]),
);

/** As cores de um bloco do atlas, sem repetir. */
function coresDoBloco(atlas: Imagem, [x, y]: [number, number], lado: number) {
	const cores = new Set<string>();
	for (let j = 0; j < lado; j++) {
		for (let i = 0; i < lado; i++) {
			cores.add(corEm(atlas, x + i, y + j) ?? "transparente");
		}
	}
	return cores;
}

describe("VIS-07 cores do jogador nos sprites", () => {
	const ficha = desenho(16, 16, [
		[0, 0, CHAVES.profundo],
		[1, 0, CHAVES.sombra],
		[2, 0, CHAVES.base],
		[3, 0, CHAVES.claro],
		[4, 0, CHAVES.listra],
		[5, 0, CHAVES["listra-sombra"]],
		[6, 0, "#141013"],
	]);
	const { atlas, sprites } = montarAtlas(
		catalogoCom({ sprites: { ficha: { recolorido: "jogador" } } }),
		new Map([["ficha.png", ficha]]),
		tema,
	);
	const linha = (variacao: string) => {
		const [x, y] = sprites.ficha?.lugares[variacao]?.[0] ?? [0, 0];
		return Array.from({ length: 7 }, (_, i) => corEm(atlas, x + i, y));
	};
	const tons = (...nomes: string[]) => nomes.map((nome) => tema.get(nome));

	it("um só desenho dá as 10 cores e o cinza do eliminado", () => {
		expect(Object.keys(sprites.ficha?.lugares ?? {})).toEqual([
			...CORES_FICHA,
			"eliminado",
		]);
	});

	it.each(CORES_FICHA.filter((cor) => cor !== "branco"))(
		"a ficha %s tem a rampa dela e listras de marfim",
		(cor) => {
			expect(linha(cor)).toEqual(
				tons(
					`ficha-${cor}-profundo`,
					`ficha-${cor}-sombra`,
					`ficha-${cor}-base`,
					`ficha-${cor}-claro`,
					"marfim",
					"marfim-escuro",
					"contorno",
				),
			);
		},
	);

	it("a ficha branca tem listras vermelhas", () => {
		expect(linha("branco").slice(4, 6)).toEqual(
			tons("ficha-vermelho-base", "ficha-vermelho-sombra"),
		);
	});

	it("a do eliminado é cinza, sem listras", () => {
		expect(linha("eliminado")).toEqual(
			tons(
				"cinza-profundo",
				"cinza-sombra",
				"cinza",
				"cinza-claro",
				"cinza",
				"cinza-sombra",
				"contorno",
			),
		);
	});
});

describe("VIS-04 atlas da arte do jogo", () => {
	const { atlas, sprites } = montarAtlas(catalogo, arte, tema);
	const blocos = Object.values(sprites).flatMap(({ lado, lugares }) =>
		Object.values(lugares).flatMap((quadros) =>
			quadros.map((lugar) => ({ lado, lugar })),
		),
	);

	it("tem todos os quadros do catálogo, em todas as cores", () => {
		const { ficha, letras } = {
			ficha: sprites["ficha-lado"],
			letras: sprites.letras,
		};
		expect(Object.keys(sprites)).toEqual(Object.keys(catalogo.sprites));
		expect(ficha?.lugares.azul).toHaveLength(2);
		expect(letras?.lugares.normal).toHaveLength(49);
		expect(sprites.moeda?.lugares).toEqual({
			unica: [[expect.any(Number), expect.any(Number)]],
		});
	});

	it("VIS-07: toda inicial tem lado ímpar, no mesmo centro do bloco", () => {
		// O Medalhao soma o meio pixel que falta até o centro da ficha, que é par.
		for (const [x, y] of sprites.letras?.lugares.normal ?? []) {
			const colunas: number[] = [];
			const linhas: number[] = [];
			for (let j = 0; j < 16; j++) {
				for (let i = 0; i < 16; i++) {
					if (corEm(atlas, x + i, y + j) !== null) {
						colunas.push(i);
						linhas.push(j);
					}
				}
			}
			const meio = (n: number[]) => (Math.min(...n) + Math.max(...n)) / 2;
			expect(meio(colunas)).toBe(7);
			// Com acento, a altura é par: sobra meio pixel para cima.
			expect([6.5, 7]).toContain(meio(linhas));
		}
	});

	it("nenhuma cor-chave sobra", () => {
		const chaves = new Set<string>(Object.values(CHAVES));
		for (const { lado, lugar } of blocos) {
			const cores = [...coresDoBloco(atlas, lugar, lado)];
			expect(cores.filter((cor) => chaves.has(cor))).toEqual([]);
			expect(cores.length).toBeGreaterThan(1);
		}
	});

	it("deixa 2 pixels transparentes em volta de cada quadro", () => {
		const donos = new Map<number, number>();
		blocos.forEach(({ lado, lugar: [x, y] }, i) => {
			expect(Math.min(x, y)).toBeGreaterThanOrEqual(2);
			expect(x + lado + 2).toBeLessThanOrEqual(atlas.largura);
			expect(y + lado + 2).toBeLessThanOrEqual(atlas.altura);
			for (let j = y; j < y + lado; j++) {
				for (let k = x; k < x + lado; k++) {
					donos.set(j * atlas.largura + k, i);
				}
			}
		});
		blocos.forEach(({ lado, lugar: [x, y] }, i) => {
			for (let j = y - 2; j < y + lado + 2; j++) {
				for (let k = x - 2; k < x + lado + 2; k++) {
					const dono = donos.get(j * atlas.largura + k);
					if (dono === undefined) {
						expect(corEm(atlas, k, j)).toBeNull();
					} else {
						expect(dono).toBe(i);
					}
				}
			}
		});
	});
});
