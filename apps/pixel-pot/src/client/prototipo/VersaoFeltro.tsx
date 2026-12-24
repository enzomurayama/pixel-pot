import {
	type ReactNode,
	useLayoutEffect,
	useRef,
	useSyncExternalStore,
} from "react";
import { type Assento, dinheiro, pote } from "./dados.ts";
import {
	Acoes,
	ANEIS,
	type Cartao,
	estiloCartao,
	MedalhaoDe,
	Moldura,
	Placa,
	type PlacaVez,
	Valores,
} from "./Kit.tsx";
import { Icone, IconeAposta, IconeLider, Pote, Seta } from "./Sprites.tsx";

/** As três propostas de disposição dos outros jogadores. */
export const DISPOSICOES = [
	{ id: "fileiras", nome: "Fileiras" },
	{ id: "redor", nome: "Ao redor" },
	{ id: "placar", nome: "Placar" },
] as const;

export type Disposicao = (typeof DISPOSICOES)[number]["id"];

/**
 * Os ajustes de cada disposição, para comparar com a atual:
 * - fileiras: em linha (assento mais baixo, valores numa linha), placas
 *   (cada assento num tampo escuro, mais juntos) e acima e abaixo (metade
 *   em cima do pote, metade embaixo);
 * - ao redor: sempre na borda (decisão do dono), sem ajustes;
 * - placar: listrado (uma faixa escura a cada duas linhas), ícones (a
 *   bolsa e a pilha em cada linha, sem cabeçalho) e pote ao lado.
 */
export const AJUSTES = {
	fileiras: [
		{ id: "atual", nome: "Atual" },
		{ id: "a", nome: "Em linha" },
		{ id: "b", nome: "Placas" },
		{ id: "c", nome: "Acima e abaixo" },
	],
	redor: [],
	placar: [
		{ id: "atual", nome: "Atual" },
		{ id: "a", nome: "Listrado" },
		{ id: "b", nome: "Ícones" },
		{ id: "c", nome: "Pote ao lado" },
	],
} as const;

export type Ajuste = (typeof AJUSTES)[Disposicao][number]["id"];

/**
 * Onde o pote fica no celular em pé, onde o meio da mesa é estreito, para
 * o dono comparar. Deitado e em telas maiores, fica sempre no meio.
 * - centro: no meio dos outros, com as pilhas (o de antes);
 * - compacto: no meio, só a moeda e o valor;
 * - faixa: fora do meio, numa faixa pintada no feltro, logo acima do seu
 *   cartão, com pilhas baixas ao lado do valor;
 * - trilho: numa bandeja de fichas encaixada no trilho de cima da mesa,
 *   como a do crupiê;
 * - acoes: na bandeja, fora da mesa, logo acima dos botões.
 */
export const POTES_CELULAR = [
	{ id: "centro", nome: "No meio (atual)" },
	{ id: "compacto", nome: "No meio, sem pilhas" },
	{ id: "faixa", nome: "Faixa no feltro" },
	{ id: "trilho", nome: "Bandeja no trilho" },
	{ id: "acoes", nome: "Sobre os botões" },
] as const;

export type PoteCelular = (typeof POTES_CELULAR)[number]["id"];

export type Visual = {
	disposicao: Disposicao;
	ajuste: Ajuste;
	cartao: Cartao;
	placaVez: PlacaVez;
	pote: PoteCelular;
};

const CELULAR = "(orientation: portrait) and (max-width: 767px)";

function useCelular(): boolean {
	return useSyncExternalStore(
		(avisar) => {
			const consulta = matchMedia(CELULAR);
			consulta.addEventListener("change", avisar);
			return () => consulta.removeEventListener("change", avisar);
		},
		() => matchMedia(CELULAR).matches,
	);
}

/**
 * Os degraus de aperto, do mais leve ao último recurso, um de cada vez,
 * até a mesa caber (ver prototipo.css): espaços um degrau menores; valores
 * dos outros em 23,3 px e o seu cartão numa linha; valores em 18,7 px; e,
 * se nem assim couber, só a lista dos outros rola.
 */
const NIVEIS = ["pp-apertada", "pp-compacta", "pp-minima", "pp-transborda"];

/**
 * O último degrau: a lista dos outros rola. Para ninguém achar que a lista
 * acaba ali, a altura corta um assento (o de baixo aparece pela metade,
 * cortado a 60% da altura: no meio exato, o corte do assento em linha cai
 * entre o nome e os valores e parece um assento inteiro). A lista entra no
 * Tab, com nome, para rolar pelo teclado.
 */
function rolavel(caixa: HTMLElement) {
	caixa.tabIndex = 0;
	// A lista das fileiras já tem nome; as outras caixas ganham um aqui.
	if (!caixa.hasAttribute("aria-label")) {
		caixa.dataset.rotulada = "";
		caixa.setAttribute("role", "region");
		caixa.setAttribute("aria-label", "Outros jogadores");
	}
	const alto = caixa.clientHeight;
	const topo = caixa.getBoundingClientRect().top - caixa.scrollTop;
	let corte = 0;
	for (const item of caixa.querySelectorAll<HTMLElement>("li, tbody tr")) {
		const r = item.getBoundingClientRect();
		if (r.height === 0) continue;
		const meio = r.top - topo + r.height * 0.6;
		if (meio <= alto && meio > corte) corte = meio;
	}
	// Se o pote está dentro da caixa (ao redor, acima e abaixo, pote ao
	// lado), o corte o esconderia: ali a caixa rola inteira, sem corte.
	if (corte > 0 && !caixa.querySelector(".pp-area-pote"))
		caixa.style.maxHeight = `${Math.floor(corte)}px`;
}

/**
 * A mesa vista de cima, na versão Feltro, sempre do tamanho da tela, sem
 * rolagem, em pé ou deitado.
 *
 * - Os outros jogadores ficam numa das três disposições (fileiras, ao
 *   redor da mesa ou placar), cada uma com três ajustes, para o dono
 *   escolher.
 * - O pote fica no centro, com uma pilha da cor de cada jogador que
 *   apostou; se faltar altura, as pilhas somem e fica o valor.
 * - Você fica num cartão que não é de feltro, na borda de baixo (em pé).
 *   Com o celular deitado, você e as ações vão para a coluna da direita;
 *   o pote fica sempre no feltro.
 * - Se a mesa não cabe, aperta em degraus (NIVEIS): primeiro os espaços,
 *   depois as letras. O confortável vem sempre primeiro. A borda que não
 *   cabe nem no último degrau dá lugar ao "ao redor" de antes, que
 *   recomeça os degraus.
 */
export function VersaoFeltro({
	lista,
	visual,
}: {
	lista: Assento[];
	visual: Visual;
}) {
	const [eu, ...outros] = lista;
	const conteudo = useRef<HTMLDivElement>(null);
	const celular = useCelular();

	// Mede a cada render (a disposição muda o conteúdo sem mudar o tamanho)
	// e quando o tamanho muda ou a fonte termina de carregar.
	useLayoutEffect(() => {
		const el = conteudo.current;
		if (!el) return;
		const medir = () => {
			el.classList.remove(...NIVEIS);
			for (const caixa of el.querySelectorAll<HTMLElement>(".pp-outros")) {
				caixa.style.maxHeight = "";
				caixa.removeAttribute("tabindex");
				if ("rotulada" in caixa.dataset) {
					delete caixa.dataset.rotulada;
					caixa.removeAttribute("role");
					caixa.removeAttribute("aria-label");
				}
			}
			const bordas = [...el.querySelectorAll<HTMLElement>(".pp-borda")];
			for (const borda of bordas) delete borda.dataset.cheio;
			// Transborda se passa da mesa ou se os outros passam da área deles
			// (ao redor, as colunas laterais podem invadir o seu cartão).
			// Também conta o que passa para os lados: um assento mais largo
			// que a coluna dele invade a coluna vizinha.
			const transborda = () =>
				[el, ...el.querySelectorAll<HTMLElement>(".pp-outros")].some(
					(caixa) =>
						caixa.scrollHeight > caixa.clientHeight + 1 ||
						caixa.scrollWidth > caixa.clientWidth + 1,
				);
			const bordaCabe = () => bordas.every(posicionarBorda);
			const subir = (cabe: () => boolean) => {
				for (const nivel of NIVEIS) {
					if (cabe()) return;
					el.classList.add(nivel);
				}
			};
			// A borda se reposiciona antes de medir: as posições do degrau
			// anterior ficariam fora da caixa e parecem transbordar.
			subir(() => bordaCabe() && !transborda());
			if (!bordaCabe()) {
				for (const borda of bordas) borda.dataset.cheio = "";
				el.classList.remove(...NIVEIS);
				subir(() => !transborda());
			}
			if (el.classList.contains("pp-transborda"))
				for (const caixa of el.querySelectorAll<HTMLElement>(".pp-outros"))
					if (caixa.scrollHeight > caixa.clientHeight + 1) rolavel(caixa);
		};
		medir();
		document.fonts.ready.then(medir);
		const observador = new ResizeObserver(medir);
		observador.observe(el);
		return () => observador.disconnect();
	});

	if (!eu) return null;
	const { disposicao, ajuste } = visual;
	const lugarPote = celular ? visual.pote : "centro";
	const areaPote =
		lugarPote === "centro" || lugarPote === "compacto" ? (
			<AreaPote lista={lista} pilhas={lugarPote === "centro"} />
		) : null;
	const seuLugar = (
		<SeuLugar eu={eu} cartao={visual.cartao} placaVez={visual.placaVez} />
	);
	const poteEmbaixo = (outrosJogadores: ReactNode) =>
		areaPote && (
			<>
				{outrosJogadores}
				<div
					className="flex flex-1 flex-col"
					style={{ minHeight: "var(--altura-pote)" }}
				>
					{areaPote}
				</div>
			</>
		);

	let mesa: ReactNode;
	if (disposicao === "redor")
		mesa = <Borda outros={outros} centro={areaPote} />;
	else if (disposicao === "fileiras")
		mesa =
			ajuste === "c" ? (
				<AcimaAbaixo outros={outros} centro={areaPote} />
			) : (
				poteEmbaixo(<Fileiras outros={outros} ajuste={ajuste} />)
			);
	else
		mesa =
			ajuste === "c" ? (
				<PlacarAoLado outros={outros} centro={areaPote} />
			) : (
				poteEmbaixo(<Placar outros={outros} ajuste={ajuste} />)
			);

	return (
		<div className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-4 deitado:grid-cols-[minmax(0,1fr)_17rem] deitado:grid-rows-1">
			<Moldura
				aneis={ANEIS.mesa}
				raio={12}
				feltro
				espaco={ANEIS.mesa.length}
				className="min-h-0"
				interior="flex flex-col"
				titulo={
					lugarPote === "trilho" ? <BandejaPote lista={lista} /> : undefined
				}
				alturaTitulo={ALTURA_BANDEJA}
			>
				<div
					ref={conteudo}
					className="pp-conteudo flex min-h-0 flex-1 flex-col gap-(--e-bloco) p-(--e-borda) pt-(--topo-mesa)"
				>
					{mesa}
					{lugarPote === "faixa" && <FaixaPote lista={lista} />}
					<div className="shrink-0 deitado:hidden">{seuLugar}</div>
				</div>
			</Moldura>

			<div className="flex min-h-0 flex-col justify-end gap-4">
				{/* Deitado, a coluna é estreita e baixa: o cartão já vem numa linha. */}
				<div className="pp-apertada pp-compacta hidden deitado:block">
					{seuLugar}
				</div>
				{lugarPote === "acoes" && <BandejaPote lista={lista} />}
				<div className="mx-auto w-full max-w-3xl">
					<Acoes lista={lista} />
				</div>
			</div>
		</div>
	);
}

/**
 * Proposta 1, fileiras: os outros em fileiras centralizadas no alto da
 * mesa, na ordem dos turnos, da esquerda para a direita. Os assentos de
 * uma fileira se alinham por baixo: um nome de duas linhas não desce os
 * valores dele em relação aos vizinhos.
 */
function Fileiras({ outros, ajuste }: { outros: Assento[]; ajuste: Ajuste }) {
	if (ajuste === "a")
		return (
			<ol
				aria-label="Outros jogadores"
				className="pp-outros pp-fileiras pp-grade-linha grid content-start items-end gap-x-(--e-bloco)"
			>
				{outros.map((a) => (
					<AssentoLinha key={a.apelido} assento={a} />
				))}
			</ol>
		);
	const placas = ajuste === "b";
	return (
		<ol
			aria-label="Outros jogadores"
			className={`pp-outros pp-fileiras flex flex-wrap content-start items-end justify-center ${placas ? "pp-com-placas" : "gap-x-(--e-item)"}`}
		>
			{outros.map((a) => (
				<AssentoOutro key={a.apelido} assento={a} placa={placas} />
			))}
		</ol>
	);
}

/**
 * Fileiras, ajuste "acima e abaixo": metade dos outros numa fileira acima
 * do pote e metade abaixo, entre o pote e você. A ordem dos turnos corre
 * em volta da mesa: em cima da esquerda para a direita, embaixo de volta.
 */
function AcimaAbaixo({
	outros,
	centro,
}: {
	outros: Assento[];
	centro: ReactNode;
}) {
	const meio = Math.ceil(outros.length / 2);
	// Embaixo, as fileiras crescem para cima (flex-wrap-reverse): a fileira
	// incompleta fica perto do pote, e a cheia perto de você.
	const fileira = (
		assentos: Assento[],
		rotulo: string,
		quebra = "flex-wrap items-end",
	) => (
		<ol
			aria-label={rotulo}
			className={`pp-fileiras flex justify-center gap-x-(--e-item) ${quebra}`}
		>
			{assentos.map((a) => (
				<AssentoOutro key={a.apelido} assento={a} />
			))}
		</ol>
	);
	return (
		<div className="pp-outros pp-fileiras flex min-h-0 flex-1 flex-col">
			{fileira(outros.slice(0, meio), "Jogadores do alto da mesa")}
			<div
				className="flex min-h-0 flex-1 flex-col"
				style={{ minHeight: "var(--altura-pote)" }}
			>
				{centro}
			</div>
			{fileira(
				outros.slice(meio).reverse(),
				"Jogadores de baixo da mesa",
				"flex-wrap-reverse items-start",
			)}
		</div>
	);
}

/**
 * Proposta 2, ao redor: os outros sentados na borda da mesa, como na mesa
 * de verdade, na ordem dos turnos a partir de você (embaixo): sobem pela
 * esquerda, cruzam o alto e descem pela direita. O pote fica no meio.
 */
const LARGA = "(min-aspect-ratio: 6/5)";

function useTelaLarga(): boolean {
	return useSyncExternalStore(
		(avisar) => {
			const consulta = matchMedia(LARGA);
			consulta.addEventListener("change", avisar);
			return () => consulta.removeEventListener("change", avisar);
		},
		() => matchMedia(LARGA).matches,
	);
}

/**
 * Ao redor, atual: uma fileira no alto, de ponta a ponta, e os lados
 * embaixo dela, espalhados na altura que sobra. É também a reserva da
 * borda, quando ela não cabe.
 */
function AoRedor({ outros, centro }: { outros: Assento[]; centro: ReactNode }) {
	const largo = useTelaLarga();
	const n = outros.length;
	const lado = largo
		? Math.ceil((n - Math.ceil(n / 2)) / 2)
		: Math.round(n / 3);
	const esquerda = outros.slice(0, lado).reverse();
	const topo = outros.slice(lado, n - lado);
	const direita = outros.slice(n - lado);
	const coluna = (assentos: Assento[], rotulo: string) => (
		<ol aria-label={rotulo} className="pp-fileiras flex flex-col *:my-auto">
			{assentos.map((a) => (
				<AssentoOutro key={a.apelido} assento={a} />
			))}
		</ol>
	);
	return (
		<div className="pp-outros pp-fileiras grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)] gap-x-(--e-item)">
			<ol
				aria-label="Jogadores do alto da mesa"
				className="pp-fileiras col-span-3 flex flex-wrap items-end justify-center gap-x-(--e-item)"
			>
				{topo.map((a) => (
					<AssentoOutro key={a.apelido} assento={a} />
				))}
			</ol>
			{coluna(esquerda, "Jogadores da esquerda")}
			<div className="flex min-h-0 min-w-0 flex-col">{centro}</div>
			{coluna(direita, "Jogadores da direita")}
		</div>
	);
}

/**
 * Ao redor, ajuste "na borda": todos sentados à mesma distância da borda
 * da mesa, em volta do pote, com o mesmo espaço entre um e outro (pedido
 * do dono). Quando não cabe nem no último degrau, entra o "ao redor" de
 * antes (data-cheio, no prototipo.css): as duas ficam na página e a
 * medição mostra uma.
 */
function Borda({ outros, centro }: { outros: Assento[]; centro: ReactNode }) {
	return (
		<>
			<div className="pp-outros pp-borda">
				<ol aria-label="Outros jogadores" className="pp-borda-assentos">
					{outros.map((a) => (
						<AssentoOutro key={a.apelido} assento={a} solto />
					))}
				</ol>
				<div className="pp-borda-centro">{centro}</div>
			</div>
			<div className="pp-borda-reserva">
				<AoRedor outros={outros} centro={centro} />
			</div>
		</>
	);
}

/**
 * Põe os assentos da borda e o pote, em pixels inteiros, e diz se coube.
 *
 * Os assentos encostam na borda por dentro, à mesma distância dela: os do
 * alto pelo topo, os dos lados pela lateral (a distância é o espaço de
 * cima da mesa, onde cabe a seta). Formam um U aberto embaixo, onde você
 * senta: sobem pela esquerda, cruzam o alto e descem pela direita, na
 * ordem dos turnos. Com dois ou mais no alto, os das pontas ficam nos
 * cantos e os lados começam embaixo deles; com um ou nenhum, os lados se
 * espalham pela altura toda, com meio espaço em cima e embaixo.
 *
 * Quantos vão no alto: a conta tenta cada divisão e fica com a de espaços
 * mais parecidos, contando o vão de baixo (até o seu cartão) como meio
 * espaço.
 */
function posicionarBorda(caixa: HTMLElement): boolean {
	const lista = caixa.querySelector<HTMLElement>(".pp-borda-assentos");
	const centro = caixa.querySelector<HTMLElement>(".pp-borda-centro");
	if (!lista || !centro || "cheio" in caixa.dataset) return true;
	const estilo = getComputedStyle(caixa);
	const u = Number.parseFloat(estilo.getPropertyValue("--u"));
	// --altura-pote é um calc(), que getPropertyValue devolve como texto.
	const minimoPote =
		Number.parseFloat(estilo.getPropertyValue("--text-titulo")) + u * 6;
	const seta = u * 7;
	const folga = u * 2;
	// O alto da mesa tem o espaço da seta (--topo-mesa); os lados, menos.
	// Os dos lados entram a diferença, para todos ficarem à mesma distância.
	const mesa = caixa.parentElement
		? getComputedStyle(caixa.parentElement)
		: estilo;
	const lado = Math.max(
		0,
		Number.parseFloat(mesa.paddingTop) - Number.parseFloat(mesa.paddingLeft),
	);
	const largura = caixa.clientWidth;
	const altura = caixa.clientHeight;
	const assentos = [...lista.children] as HTMLElement[];
	const n = assentos.length;
	if (n === 0) return true;
	const comPote = centro.querySelector(".pp-area-pote") !== null;
	const w = Math.max(...assentos.map((a) => a.offsetWidth));
	const h = Math.max(...assentos.map((a) => a.offsetHeight));
	// A vaga de um assento na altura: ele e a seta em cima.
	const passo = h + seta;
	const util = largura - lado * 2;
	const direitaX = largura - lado - w;
	// O espaço entre dois assentos: o que sobra na direção em que se afastam.
	const espaco = (a: Ponto, b: Ponto) =>
		Math.max(Math.abs(a.x - b.x) - w, Math.abs(a.y - b.y) - passo);

	let melhor: { lugares: Ponto[]; alto: number; lados: number } | undefined;
	let melhorNota = Number.POSITIVE_INFINITY;
	for (let alto = n % 2; alto <= n; alto += 2) {
		const lados = (n - alto) / 2;
		const cantos = alto >= 2;
		// O espaço entre os dos lados: com cantos, um espaço embaixo do canto
		// e meio no fim; sem cantos, meio espaço em cima (a seta do primeiro
		// fica no espaço do alto da mesa, como a dos de cima) e meio no fim.
		const g = cantos
			? (altura - h - lados * passo) / (lados + 0.5)
			: (altura + seta - lados * passo) / Math.max(lados, 1);
		const yLado = (k: number) =>
			cantos ? h + g + seta + k * (passo + g) : g / 2 + k * (passo + g);
		const esquerda: Ponto[] = [];
		for (let k = lados - 1; k >= 0; k--)
			esquerda.push({ x: lado, y: yLado(k) });
		const topo: Ponto[] = [];
		for (let i = 0; i < alto; i++)
			topo.push({
				x:
					alto === 1 ? (largura - w) / 2 : lado + (i * (util - w)) / (alto - 1),
				y: 0,
			});
		const direita = esquerda.map((p) => ({ x: direitaX, y: p.y })).reverse();
		const lugares = [...esquerda, ...topo, ...direita];
		// Os espaços em volta do U, e o vão de baixo de cada ponta (que vale
		// meio espaço, por isso conta dobrado).
		const espacos = lugares.slice(1).map((p, i) => {
			const antes = lugares[i];
			return antes ? espaco(antes, p) : 0;
		});
		const ponta = lugares[0];
		if (ponta && n > 1) espacos.push((altura - (ponta.y + h)) * 2);
		if (espacos.some((e) => e < folga)) continue;
		// O pote: entre os lados e abaixo do alto.
		// O pote: entre os lados e abaixo do alto, se ele fica no meio.
		const poteL = lados > 0 ? util - w * 2 - folga * 2 : largura;
		const poteA = altura - (alto > 0 ? h + folga : 0);
		if (comPote && (poteL < u * 30 || poteA < minimoPote)) continue;
		const nota =
			espacos.length > 0 ? Math.max(...espacos) / Math.min(...espacos) : 1;
		if (nota < melhorNota) {
			melhorNota = nota;
			melhor = { lugares, alto, lados };
		}
	}
	if (!melhor) return false;

	const { lugares, alto, lados } = melhor;
	lugares.forEach((l, i) => {
		const a = assentos[i];
		if (!a) return;
		// Cada assento centrado na largura da vaga.
		a.style.setProperty(
			"--x",
			`${Math.round(l.x + (w - a.offsetWidth) / 2)}px`,
		);
		a.style.setProperty("--y", `${Math.round(l.y)}px`);
	});
	const poteX = lados > 0 ? lado + w + folga : 0;
	const poteY = alto > 0 ? h + folga : 0;
	centro.style.setProperty("--x", `${Math.round(poteX)}px`);
	centro.style.setProperty("--y", `${Math.round(poteY)}px`);
	centro.style.setProperty("--w", `${Math.round(largura - poteX * 2)}px`);
	centro.style.setProperty("--h", `${Math.round(altura - poteY)}px`);
	return true;
}

type Ponto = { x: number; y: number };

/**
 * Proposta 3, placar: uma linha por jogador, na ordem dos turnos, com o
 * saldo e a aposta em colunas alinhadas à direita, como num placar. É a
 * que mais facilita comparar os valores; a seta da vez aponta da esquerda.
 */
function Placar({
	outros,
	ajuste,
	className = "pp-outros",
}: {
	outros: Assento[];
	ajuste: Ajuste;
	className?: string;
}) {
	const meio = Math.ceil(outros.length / 2);
	return (
		<div className={`@container ${className}`}>
			<div className="@min-[36rem]:deitado:hidden @min-[36rem]:lg:hidden">
				<TabelaPlacar assentos={outros} ajuste={ajuste} />
			</div>
			{/* Deitado ou no notebook, a altura falta: o placar se divide em
			    duas colunas, na ordem dos turnos, se a mesa tem largura para
			    dois nomes inteiros (36rem). Num celular deitado não tem, e a
			    coluna única rola antes de o nome virar letra solta. */}
			<div className="hidden grid-cols-2 items-start gap-x-(--e-bloco) @min-[36rem]:deitado:grid @min-[36rem]:lg:grid">
				<TabelaPlacar assentos={outros.slice(0, meio)} ajuste={ajuste} />
				<TabelaPlacar assentos={outros.slice(meio)} ajuste={ajuste} />
			</div>
		</div>
	);
}

/**
 * Placar, ajuste "pote ao lado": com largura (34rem de mesa), o placar fica
 * à esquerda, de cima a baixo, e o pote à direita, com as pilhas; a lista
 * ganha a altura inteira da mesa. Sem largura, é o placar de sempre.
 */
function PlacarAoLado({
	outros,
	centro,
}: {
	outros: Assento[];
	centro: ReactNode;
}) {
	return (
		<div className="pp-outros @container flex min-h-0 flex-1 flex-col">
			<div className="flex min-h-0 flex-1 flex-col gap-(--e-bloco) @min-[34rem]:flex-row">
				<Placar
					outros={outros}
					ajuste="atual"
					className="@min-[34rem]:min-w-0 @min-[34rem]:flex-1"
				/>
				<div
					className="flex flex-1 flex-col @min-[34rem]:flex-none @min-[34rem]:basis-2/5"
					style={{ minHeight: "var(--altura-pote)" }}
				>
					{centro}
				</div>
			</div>
		</div>
	);
}

/**
 * O placar em tabela. Ajustes: "a" pinta uma faixa escura a cada duas
 * linhas (o olho segue a linha de um lado a outro); "b" põe a bolsa e a
 * pilha da cor do jogador em cada valor e tira o cabeçalho visível, que
 * os ícones já dizem (fica o texto para o leitor de tela).
 */
function TabelaPlacar({
	assentos,
	ajuste,
}: {
	assentos: Assento[];
	ajuste: Ajuste;
}) {
	const listrado = ajuste === "a";
	const icones = ajuste === "b";
	const celula = "pl-(--e-item) text-right whitespace-nowrap";
	return (
		<table
			className={`w-full border-separate leading-none tabular-nums ${listrado ? "pp-listrado" : ""}`}
			style={{ borderSpacing: listrado ? "0" : "0 var(--e-linha)" }}
		>
			<thead className={icones ? "sr-only" : ""}>
				<tr className="text-nome text-marfim-sombra">
					<th colSpan={3} className="text-left font-normal">
						<span className="sr-only">jogador</span>
					</th>
					<th className={`${celula} font-normal`}>saldo</th>
					<th className={`${celula} font-normal`}>aposta</th>
				</tr>
			</thead>
			<tbody>
				{assentos.map((a) => {
					const eliminado = a.situacao === "eliminado";
					const saiu = a.situacao === "saiu";
					const apagado = saiu ? "opacity-60" : "";
					return (
						<tr key={a.apelido}>
							<td
								className="relative p-0"
								style={{ width: "calc(var(--u) * 8)" }}
							>
								{a.vez && (
									<span className="absolute top-1/2 left-0 -translate-y-1/2 -rotate-90">
										<Seta />
									</span>
								)}
							</td>
							<td className="w-0 pr-(--e-linha)">
								<span className={`flex ${apagado}`}>
									<MedalhaoDe assento={a} pequeno />
								</span>
							</td>
							<td className="w-full max-w-0">
								<Nome assento={a} />
							</td>
							{eliminado ? (
								<td
									colSpan={2}
									className={`${celula} pp-valor-outro text-marfim-sombra`}
								>
									eliminado
								</td>
							) : (
								<>
									<td
										className={`${celula} pp-valor-outro font-numero ${saiu ? "text-marfim-sombra" : "text-ouro-claro"}`}
									>
										<span className="inline-flex items-center gap-1">
											{icones && (
												<span className={`flex ${apagado}`}>
													<Icone nome="saldo" />
												</span>
											)}
											{dinheiro(a.saldo)}
										</span>
									</td>
									<td
										className={`${celula} pp-valor-outro font-numero ${saiu ? "text-marfim-sombra" : ""}`}
									>
										<span className="inline-flex items-center gap-1">
											{icones && (
												<span className={`flex ${apagado}`}>
													<IconeAposta cor={a.cor} />
												</span>
											)}
											{saiu ? "saiu" : dinheiro(a.aposta)}
										</span>
									</td>
								</>
							)}
						</tr>
					);
				})}
			</tbody>
		</table>
	);
}

/**
 * O nome de um dos outros: a chave se for o líder, ouro na vez dele. O nome
 * nunca é cortado: se não cabe numa linha, quebra em duas (12 letras cabem).
 * A vez, que a tela mostra com a seta e o ouro, o leitor de tela fala.
 */
function Nome({ assento }: { assento: Assento }) {
	const cor = assento.vez
		? "text-ouro-claro"
		: assento.situacao === "jogando"
			? ""
			: "text-marfim-sombra";
	return (
		<span
			className={`flex max-w-full items-center gap-1 text-nome leading-none ${cor}`}
		>
			{assento.lider && (
				<span className="flex shrink-0">
					<IconeLider />
				</span>
			)}
			<span className="relative min-w-0 truncate">
				{assento.apelido}
				{assento.vez && <span className="sr-only">, é a vez</span>}
			</span>
		</span>
	);
}

/** A seta da vez, um pixel acima do que ela aponta. */
function SetaAcima() {
	return (
		<span
			className="absolute bottom-full left-1/2 -translate-x-1/2"
			style={{ marginBottom: "var(--u)" }}
		>
			<Seta />
		</span>
	);
}

/**
 * Um dos outros nas fileiras e ao redor: nome em cima e, embaixo, o
 * medalhão ao lado do saldo e da aposta. A seta da vez fica centrada no
 * espaço acima do assento, nunca embaixo do medalhão. Com "placa", o
 * assento senta num tampo escuro (ajuste "placas" das fileiras).
 */
function AssentoOutro({
	assento,
	placa = false,
	solto = false,
}: {
	assento: Assento;
	placa?: boolean;
	/** Na borda, quem posiciona o assento é o prototipo.css. */
	solto?: boolean;
}) {
	const eliminado = assento.situacao === "eliminado";
	return (
		<li
			className={`pp-assento ${solto ? "" : "relative"} flex flex-col items-center gap-(--e-linha) text-center ${placa ? "pp-placa-assento" : ""} ${placa && assento.vez ? "pp-vez" : ""}`}
		>
			{assento.vez && <SetaAcima />}
			<Nome assento={assento} />
			{/* "eliminado" fica ao lado do medalhão quando cabe e quebra para
			    baixo quando não cabe; os valores nunca quebram. */}
			<span
				className={`flex items-center justify-center gap-1 ${eliminado ? "flex-wrap" : ""}`}
			>
				<span
					className={`flex ${assento.situacao === "saiu" ? "opacity-60" : ""}`}
				>
					<MedalhaoDe assento={assento} pequeno />
				</span>
				{eliminado ? (
					<span className="pp-valor-outro leading-none text-marfim-sombra">
						eliminado
					</span>
				) : (
					<Valores assento={assento} />
				)}
			</span>
		</li>
	);
}

/**
 * Fileiras, ajuste "em linha": o medalhão ao lado do nome e, embaixo, o
 * saldo e a aposta numa linha só. Mais baixo que o assento empilhado, e
 * alinhado à esquerda numa grade, como uma lista de duas colunas no
 * celular. A seta da vez fica em cima do medalhão.
 */
function AssentoLinha({ assento }: { assento: Assento }) {
	const eliminado = assento.situacao === "eliminado";
	return (
		<li className="relative flex min-w-0 flex-col gap-(--e-linha)">
			<span className="flex min-w-0 items-center gap-1">
				<span
					className={`relative flex shrink-0 ${assento.situacao === "saiu" ? "opacity-60" : ""}`}
				>
					{assento.vez && <SetaAcima />}
					<MedalhaoDe assento={assento} pequeno />
				</span>
				<Nome assento={assento} />
			</span>
			{eliminado ? (
				<span className="pp-valor-outro leading-none text-marfim-sombra">
					eliminado
				</span>
			) : (
				<Valores assento={assento} linha />
			)}
		</li>
	);
}

/**
 * O seu lugar: um cartão de couro que salta do feltro, com o seu nome numa
 * placa de ouro. A seta da vez (o mesmo sinal da vez dos outros) só
 * aparece na sua vez, com "sua vez" numa placa de outra cor ou sem placa;
 * na dos outros, a seta e o aro de ouro deles já dizem de quem é. O nome
 * ocupa o que a vez deixa.
 */
function SeuLugar({
	eu,
	cartao,
	placaVez,
}: {
	eu: Assento;
	cartao: Cartao;
	placaVez: PlacaVez;
}) {
	const estilo = estiloCartao(cartao);
	// Um bloco de espaço entre o conteúdo e a borda (a costura fica nos 2
	// pixels logo dentro dos anéis).
	return (
		<Moldura
			aneis={estilo.aneis}
			raio={4}
			fundo={estilo.fundo}
			costura={estilo.costura}
			padrao={estilo.padrao}
			franjas={estilo.franjas}
			preenchimento={`calc(var(--u) * ${estilo.aneis.length + (estilo.costura ? 2 : 0)} + var(--e-bloco))`}
			className="mx-auto w-full max-w-xl"
			titulo={
				<div className="flex w-full items-center justify-between gap-3 px-(--e-borda)">
					<Placa>
						{eu.lider && <IconeLider />}
						<span className="truncate">{eu.apelido}</span>
					</Placa>
					{eu.vez && (
						<Placa cor={placaVez} className="shrink-0">
							<Seta />
							sua vez
						</Placa>
					)}
				</div>
			}
			interior="flex items-center gap-(--e-item)"
		>
			<MedalhaoDe assento={eu} />
			<Valores assento={eu} grande />
		</Moldura>
	);
}

/**
 * O pote: o valor em ouro no feltro, sem placa, e em cima uma pilha da cor
 * de cada jogador que apostou. A área ocupa a altura que sobra; sem
 * altura, fica só o valor.
 */
function AreaPote({
	lista,
	pilhas = true,
}: {
	lista: Assento[];
	pilhas?: boolean;
}) {
	const apostas = apostasDe(lista);
	const area = useRef<HTMLDivElement>(null);

	// As pilhas nunca encolhem (pixel em escala quebrada fica torto): se não
	// cabem na largura, somem, como já somem quando falta altura.
	useLayoutEffect(() => {
		const el = area.current;
		const pilhas = el?.querySelector<HTMLElement>(".pp-pilhas");
		if (!el || !pilhas) return;
		const medir = () => {
			pilhas.style.display = "";
			pilhas.style.display = pilhas.scrollWidth > el.clientWidth ? "none" : "";
		};
		medir();
		const observador = new ResizeObserver(medir);
		observador.observe(el);
		return () => observador.disconnect();
	});

	return (
		<div
			ref={area}
			className="pp-area-pote flex-1 gap-(--e-linha)"
			style={{ minHeight: "var(--altura-pote)" }}
		>
			<div>
				<ValorPote valor={pote(lista)} />
			</div>
			{pilhas && (
				<div className="pp-pilhas">
					<Pote apostas={apostas} />
				</div>
			)}
		</div>
	);
}

function apostasDe(lista: Assento[]) {
	return lista
		.filter((a) => a.situacao !== "eliminado")
		.map((a) => ({ cor: a.cor, valor: a.aposta }));
}

/** O pote numa linha: pilhas baixas, a moeda e o valor. */
function LinhaPote({ lista }: { lista: Assento[] }) {
	return (
		<span className="flex items-center gap-(--e-item)">
			<Pote apostas={apostasDe(lista)} baixo />
			<ValorPote valor={pote(lista)} />
		</span>
	);
}

/** A altura da bandeja do pote: o valor e os anéis, para o título da mesa. */
const ALTURA_BANDEJA = "(var(--text-titulo) + var(--u) * 10)";

/**
 * A bandeja do pote: um porta-fichas de madeira com feltro escuro, como o
 * do crupiê. Fica encaixada no trilho de cima da mesa ou acima dos botões.
 */
function BandejaPote({ lista }: { lista: Assento[] }) {
	return (
		<Moldura
			aneis={["contorno", "madeira-luz", "madeira"].map(
				(cor) => `var(--color-${cor})`,
			)}
			raio={3}
			fundo="var(--color-feltro-sombra)"
			preenchimento="calc(var(--u) * 5) calc(var(--u) * 8)"
			className="mx-auto"
			interior="flex items-center"
		>
			<LinhaPote lista={lista} />
		</Moldura>
	);
}

/**
 * A faixa do pote: uma linha pintada no feltro, como as das mesas de
 * cassino, entre os outros e o seu cartão.
 */
function FaixaPote({ lista }: { lista: Assento[] }) {
	return (
		<Moldura
			aneis={["var(--color-feltro-linha)"]}
			raio={3}
			sombra={false}
			preenchimento="calc(var(--u) * 3) calc(var(--u) * 8)"
			className="mx-auto shrink-0"
			interior="flex items-center"
		>
			<LinhaPote lista={lista} />
		</Moldura>
	);
}

/** O valor do pote em ouro, com a moeda ao lado (decisão do dono). */
function ValorPote({ valor }: { valor: number }) {
	return (
		<span className="flex items-center gap-2">
			<Icone nome="moeda" />
			<span className="pp-texto-contorno font-numero text-titulo leading-none text-ouro-claro tabular-nums">
				<span className="sr-only">pote </span>
				{dinheiro(valor)}
			</span>
		</span>
	);
}
