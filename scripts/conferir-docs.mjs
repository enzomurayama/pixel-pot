/**
 * Confere a documentação, dentro do `pnpm check`:
 *
 * - os links entre arquivos e as âncoras dos .md levam a algo que existe;
 * - todo ID citado (`SALA-09`, `E-47`, `P-05`, `ADR-0001`…), nos documentos e
 *   no código, está definido, e nenhum sumiu do meio da numeração;
 * - toda "seção N" citada, nos documentos e no código, existe. Sem o nome do
 *   documento por perto, vale a do próprio documento ou, no código, a da
 *   especificação.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, normalize } from "node:path";

const ESPECIFICACAO = "docs/especificacao-projeto.md";
const ROTEIRO = "docs/roteiro-mvp.md";
const GUIA = "docs/guia-visual.md";

/** Onde cada família de ID é definida; as que faltam aqui são regras. */
const DONO_DO_ID = { E: ROTEIRO };
const ID =
	/\b(?:(SALA|ORD|APO|INA|VEN|APR|ELI|CONF|LID|PERS|EFE|CAT|ARQ|VIS|[EGPT])-(\d{2})|(D)-(\d))\b/g;
/** Um ID é definido no título, no negrito que abre a linha ou na 1ª célula. */
const DEFINICAO = /^(?:#{2,6} |(?:- )?\*\*|\| )([A-Z]+-\d+)\b/;

const falhas = [];
const falha = (arquivo, linha, problema) =>
	falhas.push(`${arquivo}:${linha}: ${problema}`);

const arquivos = execFileSync(
	"git",
	["ls-files", "--cached", "--others", "--exclude-standard"],
	{ encoding: "utf8" },
)
	.split("\n")
	.filter((nome) => /\.(md|ts|tsx|mjs|css|html|yml)$/.test(nome))
	.filter((nome) => existsSync(nome));

const textos = new Map(
	arquivos.map((nome) => [nome, readFileSync(nome, "utf8")]),
);
const linhaDe = (texto, posicao) => texto.slice(0, posicao).split("\n").length;

/** O texto sem os blocos de código, com as mesmas linhas. */
const semBlocos = (texto) =>
	texto.replace(/^( *)```[\s\S]*?^\1```/gm, (bloco) =>
		bloco.replace(/[^\n]/g, " "),
	);

const titulos = (texto) =>
	[...semBlocos(texto).matchAll(/^#{1,6} (.+)$/gm)].map(([, titulo]) => titulo);

/** As âncoras que o GitHub dá aos títulos de um documento. */
function ancoras(texto) {
	const vistas = new Map();
	return new Set(
		titulos(texto).map((titulo) => {
			const base = titulo
				.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
				.toLowerCase()
				.replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "")
				.replaceAll(" ", "-");
			const vezes = vistas.get(base) ?? 0;
			vistas.set(base, vezes + 1);
			return vezes === 0 ? base : `${base}-${vezes}`;
		}),
	);
}

function conferirLinks(arquivo, texto) {
	const corpo = semBlocos(texto).replace(/`[^`\n]*`/g, (codigo) =>
		" ".repeat(codigo.length),
	);
	for (const { 1: alvo, index } of corpo.matchAll(/\]\(([^)\s]+)\)/g)) {
		if (/^[a-z]+:/.test(alvo)) continue;
		const linha = linhaDe(texto, index);
		const [caminho, ancora] = decodeURI(alvo).split("#");
		const destino = caminho
			? normalize(join(dirname(arquivo), caminho))
			: arquivo;
		if (!existsSync(destino)) {
			falha(
				arquivo,
				linha,
				`o link "${alvo}" leva a um arquivo que não existe`,
			);
		} else if (ancora && !ancoras(textos.get(destino) ?? "").has(ancora)) {
			falha(
				arquivo,
				linha,
				`não há título com a âncora "#${ancora}" em ${destino}`,
			);
		}
	}
}

/** Os IDs definidos em cada família: `SALA` → {1, 2, …}. */
const definidos = new Map();
for (const documento of [ESPECIFICACAO, ROTEIRO]) {
	for (const linha of textos.get(documento).split("\n")) {
		const [familia, numero] = DEFINICAO.exec(linha)?.[1].split("-") ?? [];
		if (!familia || (DONO_DO_ID[familia] ?? ESPECIFICACAO) !== documento) {
			continue;
		}
		if (!definidos.has(familia)) definidos.set(familia, new Set());
		definidos.get(familia).add(Number(numero));
	}
}

function conferirNumeracao() {
	for (const [familia, numeros] of definidos) {
		for (let n = 1; n < Math.max(...numeros); n++) {
			if (numeros.has(n)) continue;
			const id = `${familia}-${familia === "D" ? n : String(n).padStart(2, "0")}`;
			const dono = DONO_DO_ID[familia] ?? ESPECIFICACAO;
			falha(
				dono,
				1,
				`${id} sumiu: um ID removido continua, marcado como removido`,
			);
		}
	}
}

function conferirIds(arquivo, texto) {
	for (const achado of texto.matchAll(ID)) {
		const familia = achado[1] ?? achado[3];
		const numero = Number(achado[2] ?? achado[4]);
		if (definidos.get(familia)?.has(numero)) continue;
		const dono = DONO_DO_ID[familia] ?? ESPECIFICACAO;
		falha(
			arquivo,
			linhaDe(texto, achado.index),
			`${achado[0]} não está definido em ${dono}`,
		);
	}
	for (const { 0: adr, 1: numero, index } of texto.matchAll(
		/\bADR-(\d{4})\b/g,
	)) {
		if (arquivos.some((nome) => nome.startsWith(`docs/adr/${numero}-`)))
			continue;
		falha(arquivo, linhaDe(texto, index), `${adr} não existe em docs/adr/`);
	}
}

const secoes = new Map(
	[ESPECIFICACAO, ROTEIRO, GUIA].map((documento) => [
		documento,
		new Set(
			titulos(textos.get(documento)).flatMap(
				(titulo) => /^(\d+(?:\.\d+)?)\.? /.exec(titulo)?.[1] ?? [],
			),
		),
	]),
);

const NOMES = [
	[/roteiro/i, ROTEIRO],
	[/guia/i, GUIA],
	[/especifica/i, ESPECIFICACAO],
];
const NOME = "(roteiro|guia|especificação)";
const NUMERO = "\\d+(?:\\.\\d+)?";
const CITACAO = new RegExp(
	`seç(?:ão|ões) (${NUMERO}(?:(?:, | e | a | ou )${NUMERO})*)`,
	"gi",
);
/** "guia visual, seção 8" e "[guia visual](guia-visual.md), seção 8". */
const NOME_ANTES = new RegExp(
	`${NOME}[^\\s.,;()]*(?: visual| do projeto| do MVP)?(?:\\]\\([^)]*\\))?,? \\(?\\[?$`,
	"i",
);
/** "seção 3 do roteiro", "seções 5 e 6 da [especificação](…)". */
const NOME_DEPOIS = new RegExp(`^ d(?:o|a|este|esta) \\[?${NOME}`, "i");
/** "[seção 2.1](../roteiro-mvp.md#…)". */
const LINK_DEPOIS = /^[^[\]]*\]\(([^)#]+)/;

function conferirSecoes(arquivo, texto) {
	// Uma citação pode quebrar de linha, também no meio de um comentário.
	const corrido = texto.replace(/\s*\n\s*(?:\*(?!\*)|\/\/)?\s*/g, (quebra) =>
		quebra.includes("\n\n") ? quebra : ` ${"\0".repeat(quebra.length - 1)}`,
	);
	const limpo = corrido.replaceAll("\0", "");
	/** A posição no texto original de uma posição no texto limpo. */
	const original = (posicao) => {
		let restante = posicao;
		let i = 0;
		for (; restante > 0 || corrido[i] === "\0"; i++) {
			if (corrido[i] !== "\0") restante--;
		}
		return i;
	};
	for (const citacao of limpo.matchAll(CITACAO)) {
		const antes = limpo.slice(Math.max(0, citacao.index - 80), citacao.index);
		const depois = limpo.slice(citacao.index + citacao[0].length);
		const link = LINK_DEPOIS.exec(depois)?.[1];
		const nome =
			(link && basename(link)) ??
			NOME_DEPOIS.exec(depois)?.[1] ??
			NOME_ANTES.exec(antes)?.[1] ??
			"";
		const documento =
			NOMES.find(([padrao]) => padrao.test(nome))?.[1] ??
			(secoes.has(arquivo) ? arquivo : ESPECIFICACAO);
		for (const numero of citacao[1].match(new RegExp(NUMERO, "g"))) {
			if (secoes.get(documento).has(numero)) continue;
			const linha = linhaDe(texto, original(citacao.index));
			falha(arquivo, linha, `não há seção ${numero} em ${documento}`);
		}
	}
}

for (const [arquivo, texto] of textos) {
	if (arquivo.endsWith(".md")) conferirLinks(arquivo, texto);
	conferirIds(arquivo, texto);
	conferirSecoes(arquivo, texto);
}
conferirNumeracao();

if (falhas.length > 0) {
	console.error(`Documentação com ${falhas.length} problema(s):`);
	console.error(falhas.join("\n"));
	process.exit(1);
}
console.log(`Documentação conferida: ${arquivos.length} arquivos.`);
