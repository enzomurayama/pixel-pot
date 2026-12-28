import { describe, expect, it } from "vitest";
import type { Catalogo } from "../src/client/arte/catalogo.ts";
import { validarArquivos, validarArte } from "./contrato.ts";
import { CHAVES } from "./cores.ts";
import type { Imagem } from "./imagem.ts";
import { catalogoCom, desenho } from "./teste-exemplos.ts";

const tom = (i: number) => `#0000${String(i).padStart(2, "0")}`;

const tema = new Map([
	["contorno", "#141013"],
	["ouro", "#f9a31b"],
	...Array.from({ length: 17 }, (_, i): [string, string] => [
		`tom-${i}`,
		tom(i),
	]),
]);

const validar = (catalogo: Partial<Catalogo>, arquivo: string, img: Imagem) =>
	validarArte(catalogoCom(catalogo), new Map([[arquivo, img]]), tema);

describe("VIS-04 contrato do PNG", () => {
	it("aceita um sprite na paleta, com transparência e contorno", () => {
		const moeda = desenho(16, 16, [
			[3, 3, "#141013"],
			[4, 3, "#f9a31b"],
		]);
		expect(validar({ sprites: { moeda: {} } }, "moeda.png", moeda)).toEqual([]);
	});

	it("recusa uma cor fora da paleta, dizendo o arquivo e o pixel", () => {
		const moeda = desenho(16, 16, [
			[4, 3, "#f9a31b"],
			[5, 9, "#f9a31c"],
		]);
		expect(validar({ sprites: { moeda: {} } }, "moeda.png", moeda)).toEqual([
			"moeda.png: pixel (5, 9): a cor #f9a31c não está no tema.css",
		]);
	});

	it("recusa a semitransparência, dizendo o arquivo e o pixel", () => {
		const moeda = desenho(16, 16, [[7, 2, "#f9a31b", 128]]);
		expect(validar({ sprites: { moeda: {} } }, "moeda.png", moeda)).toEqual([
			"moeda.png: pixel (7, 2): transparência de 128/255; só vale 0 ou 255",
		]);
	});

	it.each([
		[10, 10, 1],
		[16, 32, 1],
		[48, 48, 1],
		[16, 16, 2],
	])(
		"recusa o tamanho fora da grade: %i×%i com %i quadro(s)",
		(largura, altura, quadros) => {
			const [falha] = validar(
				{ sprites: { moeda: { quadros } } },
				"moeda.png",
				desenho(largura, altura),
			);
			expect(falha).toMatch(`moeda.png: tem ${largura}×${altura}`);
		},
	);

	it.each([
		[16, 16, 1],
		[32, 32, 1],
		[48, 16, 3],
		[64, 32, 2],
	])(
		"aceita o bloco da grade e a tira: %i×%i com %i quadro(s)",
		(largura, altura, quadros) => {
			expect(
				validar(
					{ sprites: { moeda: { quadros } } },
					"moeda.png",
					desenho(largura, altura),
				),
			).toEqual([]);
		},
	);

	it("recusa uma cor-chave num sprite que não é recolorido", () => {
		const ficha = desenho(16, 16, [[8, 8, CHAVES.base]]);
		expect(validar({ sprites: { ficha: {} } }, "ficha.png", ficha)).toEqual([
			'ficha.png: pixel (8, 8): cor-chave #990099 num desenho sem "recolorido" no catalogo.ts',
		]);
		expect(
			validar(
				{ molduras: { mesa: { fatia: 2, aneis: 2 } } },
				"moldura-mesa.png",
				desenho(6, 6, [[1, 1, CHAVES.listra]]),
			),
		).toHaveLength(1);
	});

	it("recusa um recolorido sem nenhuma cor-chave, e aceita com ela", () => {
		const recolorido = {
			sprites: { ficha: { recolorido: "jogador" } },
		} as const;
		expect(
			validar(recolorido, "ficha.png", desenho(16, 16, [[1, 1, "#f9a31b"]])),
		).toEqual([
			'ficha.png: está como "recolorido" no catalogo.ts, mas não tem nenhuma cor-chave',
		]);
		expect(
			validar(recolorido, "ficha.png", desenho(16, 16, [[1, 1, CHAVES.base]])),
		).toEqual([]);
	});

	it("recusa uma cor-chave que o jeito de recolorir não troca", () => {
		const letras = desenho(16, 16, [
			[1, 1, CHAVES.listra],
			[2, 1, CHAVES.base],
		]);
		expect(
			validar(
				{ sprites: { letras: { recolorido: "letra" } } },
				"letras.png",
				letras,
			),
		).toEqual([
			'letras.png: pixel (2, 1): a cor-chave #990099 não é trocada num "letra"',
		]);
	});

	it.each([
		["um sprite", 16, { sprites: { moeda: {} } }, "moeda.png"],
		[
			"uma moldura",
			8,
			{ molduras: { mesa: { fatia: 2, aneis: 2 } } },
			"moldura-mesa.png",
		],
		["um ladrilho", 8, { ladrilhos: { tapete: {} } }, "ladrilho-tapete.png"],
	])(
		"aceita %s com %i cores mais o contorno, e recusa uma a mais",
		(_, maximo, catalogo, arquivo) => {
			const cores = (quantas: number) =>
				desenho(16, 16, [
					[0, 0, "#141013"],
					...Array.from(
						{ length: quantas },
						(_, i): [number, number, string] => [
							i % 2,
							1 + Math.floor(i / 2),
							tom(i),
						],
					),
				]);
			const deCores = (quantas: number) =>
				validar(catalogo, arquivo, cores(quantas)).filter((falha) =>
					falha.includes("cores"),
				);
			expect(deCores(maximo)).toEqual([]);
			expect(deCores(maximo + 1)).toEqual([
				`${arquivo}: tem ${maximo + 1} cores sem o contorno, e o máximo é ${maximo}`,
			]);
		},
	);

	it("recusa uma moldura sem miolo entre as fatias", () => {
		const mesa = { molduras: { mesa: { fatia: 3, aneis: 3 } } };
		expect(validar(mesa, "moldura-mesa.png", desenho(8, 8))).toEqual([]);
		expect(validar(mesa, "moldura-mesa.png", desenho(6, 6))).toHaveLength(1);
	});

	it("confere a paleta também nos ladrilhos", () => {
		expect(
			validar(
				{ ladrilhos: { tapete: {} } },
				"ladrilho-tapete.png",
				desenho(24, 24, [[0, 0, "#ffffff"]]),
			),
		).toHaveLength(1);
	});
});

describe("VIS-04 arquivos e catálogo", () => {
	const catalogo = catalogoCom({
		sprites: { moeda: {} },
		molduras: { mesa: { fatia: 2, aneis: 2 } },
		ladrilhos: { tapete: {} },
	});
	const certos = ["moeda.png", "moldura-mesa.png", "ladrilho-tapete.png"];

	it("aceita um arquivo por entrada", () => {
		expect(validarArquivos(catalogo, certos)).toEqual([]);
	});

	it("acusa o arquivo sem entrada, a entrada sem arquivo e o nome errado", () => {
		expect(
			validarArquivos(catalogo, [...certos.slice(1), "Bolsa_Saldo.png"]),
		).toEqual([
			"Bolsa_Saldo.png: o nome precisa ser em kebab-case",
			"Bolsa_Saldo.png: falta a entrada no catalogo.ts",
			"moeda.png: está no catalogo.ts, mas falta o arquivo",
		]);
	});
});
