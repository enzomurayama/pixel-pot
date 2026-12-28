import type { Catalogo, Recolorido } from "../src/client/arte/catalogo.ts";
import { CHAVES, type Tema, VARIACOES } from "./cores.ts";
import { corEm, type Imagem } from "./imagem.ts";

/*
 * O contrato do PNG (E-47 do roteiro): o que um editor de pixel art entrega
 * e o build aceita. Toda falha diz o arquivo e, quando há um, o pixel.
 */

/** Os blocos da grade: 16×16 ou 2×2 deles (guia visual, seção 4). */
const LADOS = [16, 32];

/** As cores de um desenho, sem contar o contorno (guia visual, seção 6). */
const MAXIMO_DE_CORES = { sprite: 16, moldura: 8, ladrilho: 8 };

const chaves = new Set<string>(Object.values(CHAVES));

/** O nome do arquivo de cada entrada do catálogo. */
export function arquivosDo({ sprites, molduras, ladrilhos }: Catalogo) {
	return [
		...Object.keys(sprites).map((nome) => `${nome}.png`),
		...Object.keys(molduras).map((nome) => `moldura-${nome}.png`),
		...Object.keys(ladrilhos).map((nome) => `ladrilho-${nome}.png`),
	];
}

/** Confere os nomes, e se cada arquivo tem entrada e cada entrada, arquivo. */
export function validarArquivos(
	catalogo: Catalogo,
	arquivos: readonly string[],
): string[] {
	const esperados = arquivosDo(catalogo);
	return [
		...arquivos
			.filter((arquivo) => !/^[a-z0-9]+(-[a-z0-9]+)*\.png$/.test(arquivo))
			.map((arquivo) => `${arquivo}: o nome precisa ser em kebab-case`),
		...arquivos
			.filter((arquivo) => !esperados.includes(arquivo))
			.map((arquivo) => `${arquivo}: falta a entrada no catalogo.ts`),
		...esperados
			.filter((arquivo) => !arquivos.includes(arquivo))
			.map((arquivo) => `${arquivo}: está no catalogo.ts, mas falta o arquivo`),
	];
}

/** Confere cada arquivo do catálogo que existe. */
export function validarArte(
	{ sprites, molduras, ladrilhos }: Catalogo,
	arte: ReadonlyMap<string, Imagem>,
	tema: Tema,
): string[] {
	const falhas: string[] = [];
	const conferir = (arquivo: string, regras: (imagem: Imagem) => string[]) => {
		const imagem = arte.get(arquivo);
		if (imagem !== undefined) {
			falhas.push(...regras(imagem).map((falha) => `${arquivo}: ${falha}`));
		}
	};
	for (const [nome, entrada] of Object.entries(sprites)) {
		conferir(`${nome}.png`, (imagem) => [
			...tamanhoDoSprite(imagem, entrada.quadros ?? 1),
			...pixels(imagem, tema, entrada.recolorido),
			...quantasCores(imagem, tema, MAXIMO_DE_CORES.sprite),
		]);
	}
	for (const [nome, { fatia }] of Object.entries(molduras)) {
		conferir(`moldura-${nome}.png`, (imagem) => [
			...tamanhoDaMoldura(imagem, fatia),
			...pixels(imagem, tema),
			...quantasCores(imagem, tema, MAXIMO_DE_CORES.moldura),
		]);
	}
	for (const nome of Object.keys(ladrilhos)) {
		conferir(`ladrilho-${nome}.png`, (imagem) => [
			...pixels(imagem, tema),
			...quantasCores(imagem, tema, MAXIMO_DE_CORES.ladrilho),
		]);
	}
	return falhas;
}

function tamanhoDoSprite(
	{ largura, altura }: Imagem,
	quadros: number,
): string[] {
	return LADOS.includes(altura) && largura === altura * quadros
		? []
		: [
				`tem ${largura}×${altura}, e o tamanho com ${quadros} quadro(s) é ${LADOS.map(
					(lado) => `${lado * quadros}×${lado}`,
				).join(" ou ")}`,
			];
}

function tamanhoDaMoldura(
	{ largura, altura }: Imagem,
	fatia: number,
): string[] {
	return Math.min(largura, altura) > fatia * 2
		? []
		: [
				`tem ${largura}×${altura}, e não sobra miolo entre as fatias de ${fatia}`,
			];
}

/** As cores-chave que todas as variações de um jeito de recolorir trocam. */
function chavesTrocadas(recolorido?: Recolorido): Set<string> {
	const trocas = recolorido ? Object.values(VARIACOES[recolorido]) : [];
	return new Set(
		Object.entries(CHAVES)
			.filter(([chave]) => trocas.every((troca) => chave in troca))
			.map(([, cor]) => cor),
	);
}

/** A transparência, a paleta e as cores-chave; só o primeiro pixel errado. */
function pixels(imagem: Imagem, tema: Tema, recolorido?: Recolorido): string[] {
	const paleta = new Set(tema.values());
	const trocadas = chavesTrocadas(recolorido);
	let temChave = false;
	for (let y = 0; y < imagem.altura; y++) {
		for (let x = 0; x < imagem.largura; x++) {
			const pixel = `pixel (${x}, ${y})`;
			const alfa = imagem.dados[(y * imagem.largura + x) * 4 + 3];
			if (alfa !== 0 && alfa !== 255) {
				return [`${pixel}: transparência de ${alfa}/255; só vale 0 ou 255`];
			}
			const cor = corEm(imagem, x, y);
			if (cor !== null && chaves.has(cor)) {
				temChave = true;
				if (recolorido === undefined) {
					return [
						`${pixel}: cor-chave ${cor} num desenho sem "recolorido" no catalogo.ts`,
					];
				}
				if (!trocadas.has(cor)) {
					return [
						`${pixel}: a cor-chave ${cor} não é trocada num "${recolorido}"`,
					];
				}
			} else if (cor !== null && !paleta.has(cor)) {
				return [`${pixel}: a cor ${cor} não está no tema.css`];
			}
		}
	}
	return recolorido !== undefined && !temChave
		? ['está como "recolorido" no catalogo.ts, mas não tem nenhuma cor-chave']
		: [];
}

function quantasCores(imagem: Imagem, tema: Tema, maximo: number): string[] {
	const cores = new Set<string>();
	for (let y = 0; y < imagem.altura; y++) {
		for (let x = 0; x < imagem.largura; x++) {
			const cor = corEm(imagem, x, y);
			if (cor !== null && cor !== tema.get("contorno")) {
				cores.add(cor);
			}
		}
	}
	return cores.size > maximo
		? [`tem ${cores.size} cores sem o contorno, e o máximo é ${maximo}`]
		: [];
}
