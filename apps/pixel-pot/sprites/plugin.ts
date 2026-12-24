import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import type { Plugin } from "vite";
import type { Catalogo, EntradaMoldura } from "../src/client/arte/catalogo.ts";
import { montarAtlas } from "./atlas.ts";
import { validarArquivos, validarArte } from "./contrato.ts";
import { lerTema } from "./cores.ts";
import { ampliar, gravarPng, type Imagem, lerPng } from "./imagem.ts";

/** Uma pasta de PNGs com o catálogo dela. */
export type Arte = { pasta: string; catalogo: Catalogo };

/**
 * Quanto as molduras são ampliadas no build. O WebKit arredonda o corte do
 * `border-image` para pixels do aparelho: numa densidade quebrada, um corte de
 * 4 pixels pegaria 4,19. Com 8 vezes, ele é inteiro em todo múltiplo de 1/8,
 * como 1,25, 2,625 e 2,75.
 */
const AMPLIACAO_DA_MOLDURA = 8;

const MODULO = "virtual:sprites";
const RESOLVIDO = `\0${MODULO}`;

/**
 * O gerador de sprites (E-47, ADR-0001): lê os PNGs, confere o contrato,
 * troca as cores-chave pelas do tema e publica o atlas e o manifesto em
 * `virtual:sprites`. Roda no dev e no build; um PNG fora do contrato quebra
 * os dois. As imagens geradas ficam em node_modules, fora do git, e o Vite as
 * serve e publica como qualquer outra.
 */
export function sprites({
	tema,
	arte,
}: {
	/** O caminho do tema.css. */
	tema: string;
	arte: readonly Arte[];
}): Plugin {
	let saida = "";
	let noDev = false;
	let codigo: string | null = null;
	const eDaArte = (arquivo: string) =>
		resolve(arquivo) === resolve(tema) ||
		(arquivo.endsWith(".png") &&
			arte.some(({ pasta }) => dirname(arquivo) === resolve(pasta)));
	const gerarUmaVez = () => {
		codigo ??= gerar({ tema, arte, saida });
		return codigo;
	};
	return {
		name: "pixel-pot:sprites",
		configResolved({ root, command, mode }) {
			// Uma pasta por modo: o dev e os dois builds podem rodar juntos.
			saida = join(root, "node_modules/.sprites", `${command}-${mode}`);
			noDev = command === "serve";
		},
		buildStart() {
			// No dev, o erro espera a página pedir a arte: aparece na tela, e
			// consertar o PNG basta. Aqui, ele derrubaria o servidor.
			if (!noDev) {
				gerarUmaVez();
			}
		},
		resolveId(id) {
			return id === MODULO ? RESOLVIDO : null;
		},
		load(id) {
			return id === RESOLVIDO ? gerarUmaVez() : null;
		},
		// Salvar um PNG no editor, ou uma cor no tema, recarrega a página.
		hotUpdate({ file, server }) {
			if (this.environment.name !== "client" || !eDaArte(file)) {
				return;
			}
			codigo = null;
			const { moduleGraph, hot } = this.environment;
			const modulo = moduleGraph.getModuleById(RESOLVIDO);
			if (modulo !== undefined) {
				moduleGraph.invalidateModule(modulo);
				server.config.logger.info(`sprites: ${basename(file)}`);
				hot.send({ type: "full-reload" });
			}
		},
		// O atlas começa a baixar com a página, antes de o código pedir.
		transformIndexHtml: {
			order: "post",
			handler(_html, { bundle }) {
				const atlas = Object.keys(bundle ?? {}).find((arquivo) =>
					/(^|\/)atlas-[^/]+\.png$/.test(arquivo),
				);
				return atlas === undefined
					? []
					: [
							{
								tag: "link",
								attrs: { rel: "preload", as: "image", href: `/${atlas}` },
								injectTo: "head",
							},
						];
			},
		},
	};
}

/** Gera as imagens na pasta de saída e o código do `virtual:sprites`. */
export function gerar({
	tema,
	arte,
	saida,
}: {
	tema: string;
	arte: readonly Arte[];
	saida: string;
}): string {
	const cores = lerTema(readFileSync(tema, "utf8"));
	const imagens = new Map<string, Imagem>();
	const falhas: string[] = [];
	for (const { pasta, catalogo } of arte) {
		const arquivos = readdirSync(pasta).filter((nome) => nome.endsWith(".png"));
		const lidas = new Map(
			arquivos.map((nome) => [nome, lerPng(readFileSync(join(pasta, nome)))]),
		);
		falhas.push(
			...validarArquivos(catalogo, arquivos),
			...validarArte(catalogo, lidas, cores),
		);
		for (const [nome, imagem] of lidas) {
			imagens.set(nome, imagem);
		}
	}
	if (falhas.length > 0) {
		throw new Error(
			`Arte fora do contrato (src/client/arte/LEIA-ME.md):\n${falhas.join("\n")}`,
		);
	}

	const catalogo: Catalogo = {
		sprites: Object.assign({}, ...arte.map((a) => a.catalogo.sprites)),
		molduras: Object.assign({}, ...arte.map((a) => a.catalogo.molduras)),
		ladrilhos: Object.assign({}, ...arte.map((a) => a.catalogo.ladrilhos)),
	};
	const { atlas, sprites } = montarAtlas(catalogo, imagens, cores);

	mkdirSync(saida, { recursive: true });
	const imports: string[] = [];
	/** Grava uma imagem e devolve o nome da variável com o endereço dela. */
	const publicar = (nome: string, imagem: Imagem) => {
		const caminho = join(saida, `${nome}.png`);
		writeFileSync(caminho, gravarPng(imagem));
		const variavel = `url${imports.length}`;
		// O atlas é sempre um arquivo, para o preload; o resto o Vite embute.
		const consulta = nome === "atlas" ? "?no-inline" : "";
		imports.push(
			`import ${variavel} from ${JSON.stringify(`${caminho}${consulta}`)};`,
		);
		return variavel;
	};
	const folha = (nome: string, imagem: Imagem) =>
		`{ url: ${publicar(nome, imagem)}, largura: ${imagem.largura}, altura: ${imagem.altura} }`;
	const lista = (nomes: string[], codigo: (nome: string) => string) =>
		`{ ${nomes.map((nome) => `${JSON.stringify(nome)}: ${codigo(nome)}`).join(", ")} }`;
	const deImagem = (nome: string) => imagens.get(`${nome}.png`) as Imagem;
	const exports = [
		`export const atlas = ${folha("atlas", atlas)};`,
		`export const sprites = ${JSON.stringify(sprites)};`,
		`export const molduras = ${lista(Object.keys(catalogo.molduras), (nome) => {
			const { fatia, aneis } = catalogo.molduras[nome] as EntradaMoldura;
			const url = publicar(
				`moldura-${nome}`,
				ampliar(deImagem(`moldura-${nome}`), AMPLIACAO_DA_MOLDURA),
			);
			return `{ url: ${url}, corte: ${fatia * AMPLIACAO_DA_MOLDURA}, fatia: ${fatia}, aneis: ${aneis} }`;
		})};`,
		`export const ladrilhos = ${lista(Object.keys(catalogo.ladrilhos), (nome) =>
			folha(`ladrilho-${nome}`, deImagem(`ladrilho-${nome}`)),
		)};`,
	];
	return [...imports, ...exports].join("\n");
}
