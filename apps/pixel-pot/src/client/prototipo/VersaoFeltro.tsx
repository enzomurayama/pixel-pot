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
	type Costura,
	estiloCartao,
	MedalhaoDe,
	Moldura,
	Placa,
	type PlacaVez,
	Valores,
} from "./Kit.tsx";
import { Icone, IconeAposta, Pote, Seta } from "./Sprites.tsx";

/** As três propostas de disposição dos outros jogadores. */
export const DISPOSICOES = [
	{ id: "fileiras", nome: "Fileiras" },
	{ id: "redor", nome: "Ao redor" },
	{ id: "placar", nome: "Placar" },
] as const;

export type Disposicao = (typeof DISPOSICOES)[number]["id"];

/**
 * Três ajustes de cada disposição, para comparar com a atual:
 * - fileiras: em linha (assento mais baixo, valores numa linha), placas
 *   (cada assento num tampo escuro, mais juntos) e acima e abaixo (metade
 *   em cima do pote, metade embaixo);
 * - ao redor: oval e laterais (na borda de uma elipse, como numa mesa de
 *   verdade; se o oval não cabe, as laterais altas), laterais altas (os lados vão do alto ao seu cartão) e ferradura justa
 *   (os lados encostam no pote, com o mesmo espaço entre todos);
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
	redor: [
		{ id: "atual", nome: "Atual" },
		{ id: "a", nome: "Oval e laterais" },
		{ id: "b", nome: "Laterais altas" },
		{ id: "c", nome: "Ferradura justa" },
	],
	placar: [
		{ id: "atual", nome: "Atual" },
		{ id: "a", nome: "Listrado" },
		{ id: "b", nome: "Ícones" },
		{ id: "c", nome: "Pote ao lado" },
	],
} as const;

export type Ajuste = (typeof AJUSTES)[Disposicao][number]["id"];

/** Como o valor do pote aparece no feltro, sem placa. */
export const ESTILOS_POTE = [
	{ id: "valor", nome: "Só o valor" },
	{ id: "filete", nome: "Filete" },
	{ id: "moeda", nome: "Moeda" },
] as const;

export type EstiloPote = (typeof ESTILOS_POTE)[number]["id"];

export type Visual = {
	disposicao: Disposicao;
	ajuste: Ajuste;
	cartao: Cartao;
	costura: Costura;
	placaVez: PlacaVez;
	estiloPote: EstiloPote;
};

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
 *   depois as letras. O confortável vem sempre primeiro. O oval que não
 *   cabe nem no último degrau dá lugar às laterais altas, que recomeçam
 *   os degraus.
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
			const ovais = [...el.querySelectorAll<HTMLElement>(".pp-oval")];
			for (const oval of ovais) delete oval.dataset.cheio;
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
			const ovalCabe = () => ovais.every(posicionarOval);
			const subir = (cabe: () => boolean) => {
				for (const nivel of NIVEIS) {
					if (cabe()) return;
					el.classList.add(nivel);
				}
			};
			// O oval se reposiciona antes de medir: as posições do degrau
			// anterior ficariam fora da caixa e parecem transbordar.
			subir(() => ovalCabe() && !transborda());
			if (!ovalCabe()) {
				for (const oval of ovais) oval.dataset.cheio = "";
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
	const areaPote = <AreaPote lista={lista} estilo={visual.estiloPote} />;
	const seuLugar = (
		<SeuLugar
			eu={eu}
			cartao={visual.cartao}
			costura={visual.costura}
			placaVez={visual.placaVez}
		/>
	);
	const poteEmbaixo = (outrosJogadores: ReactNode) => (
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
		mesa =
			ajuste === "a" ? (
				<OvalOuLaterais outros={outros} centro={areaPote} />
			) : (
				<AoRedor outros={outros} centro={areaPote} ajuste={ajuste} />
			);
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
			>
				<div
					ref={conteudo}
					className="pp-conteudo flex min-h-0 flex-1 flex-col gap-(--e-bloco) p-(--e-borda) pt-(--topo-mesa)"
				>
					{mesa}
					<div className="shrink-0 deitado:hidden">{seuLugar}</div>
				</div>
			</Moldura>

			<div className="flex min-h-0 flex-col justify-end gap-4">
				{/* Deitado, a coluna é estreita e baixa: o cartão já vem numa linha. */}
				<div className="pp-apertada pp-compacta hidden deitado:block">
					{seuLugar}
				</div>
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
 * Ao redor, atual e dois ajustes:
 * - atual: uma fileira no alto, de ponta a ponta, e os lados embaixo dela,
 *   espalhados na altura que sobra;
 * - laterais altas ("b"): os lados vão do alto até o seu cartão e o alto
 *   fica só entre eles. Em pé, quase todos vão para os lados, que é onde
 *   sobra altura; deitado, no máximo dois de cada lado;
 * - ferradura justa ("c"): os lados encostam no pote e ficam juntos, com
 *   o mesmo espaço entre os assentos do alto e dos lados.
 */
function AoRedor({
	outros,
	centro,
	ajuste,
}: {
	outros: Assento[];
	centro: ReactNode;
	ajuste: Ajuste;
}) {
	const largo = useTelaLarga();
	const n = outros.length;
	const altas = ajuste === "b";
	const justa = ajuste === "c";
	const lado = altas
		? Math.min(largo ? 2 : n, Math.floor((n - 1) / 2))
		: largo
			? Math.ceil((n - Math.ceil(n / 2)) / 2)
			: Math.round(n / 3);
	const esquerda = outros.slice(0, lado).reverse();
	const topo = outros.slice(lado, n - lado);
	const direita = outros.slice(n - lado);
	const coluna = (assentos: Assento[], rotulo: string, lugar: string) => (
		<ol
			aria-label={rotulo}
			className={`pp-fileiras flex flex-col ${lugar} ${justa ? "justify-center-safe" : "*:my-auto"}`}
		>
			{assentos.map((a) => (
				<AssentoOutro key={a.apelido} assento={a} />
			))}
		</ol>
	);
	const alto = (
		<ol
			aria-label="Jogadores do alto da mesa"
			className={`pp-fileiras flex flex-wrap items-end justify-center gap-x-(--e-item) ${altas ? "col-start-2 row-start-1" : "col-span-3"}`}
		>
			{topo.map((a) => (
				<AssentoOutro key={a.apelido} assento={a} />
			))}
		</ol>
	);
	if (altas)
		return (
			<div className="pp-outros pp-fileiras pp-laterais grid min-h-0 flex-1 grid-cols-[auto_minmax(var(--assento),1fr)_auto] grid-rows-[auto_minmax(0,1fr)] gap-x-(--e-item)">
				{coluna(esquerda, "Jogadores da esquerda", "col-start-1 row-span-2")}
				{alto}
				<div className="col-start-2 row-start-2 flex min-h-0 flex-col">
					{centro}
				</div>
				{coluna(
					direita,
					"Jogadores da direita",
					"col-start-3 row-span-2 row-start-1",
				)}
			</div>
		);
	return (
		<div
			className={`pp-outros pp-fileiras grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-x-(--e-item) ${justa ? "grid-cols-[1fr_minmax(0,auto)_1fr]" : "grid-cols-[auto_minmax(0,1fr)_auto]"}`}
		>
			{alto}
			{coluna(esquerda, "Jogadores da esquerda", justa ? "items-end" : "")}
			<div className="flex min-h-0 min-w-0 flex-col">{centro}</div>
			{coluna(direita, "Jogadores da direita", justa ? "items-start" : "")}
		</div>
	);
}

/**
 * Ao redor, ajuste "oval e laterais": o oval quando cabe e, quando não
 * cabe (os assentos se encostam até no último degrau, como no celular com
 * muitos jogadores), as laterais altas, que aproveitam a altura da tela em
 * pé. As duas ficam na página; a medição mostra uma e esconde a outra
 * (data-cheio no oval, no prototipo.css).
 */
function OvalOuLaterais({
	outros,
	centro,
}: {
	outros: Assento[];
	centro: ReactNode;
}) {
	return (
		<>
			<Oval outros={outros} centro={centro} />
			<div className="pp-oval-reserva">
				<AoRedor outros={outros} centro={centro} ajuste="b" />
			</div>
		</>
	);
}

/**
 * O oval: cada um sentado na borda de uma elipse, com você embaixo, na
 * abertura. A posição é medida (posicionarOval), em pixels inteiros.
 */
function Oval({ outros, centro }: { outros: Assento[]; centro: ReactNode }) {
	return (
		<div className="pp-outros pp-oval">
			<ol aria-label="Outros jogadores" className="pp-oval-assentos">
				{outros.map((a) => (
					<AssentoOutro key={a.apelido} assento={a} solto />
				))}
			</ol>
			<div className="pp-oval-centro">{centro}</div>
		</div>
	);
}

/**
 * Põe os assentos do oval na borda da mesa e o pote no retângulo livre do
 * meio. Diz se coube: nenhum assento encosta no outro (contando a seta da
 * vez) e o pote tem ao menos a altura do valor.
 *
 * Os assentos ficam a distâncias iguais ao longo da borda, não a ângulos
 * iguais: numa elipse larga, ângulos iguais amontoam os assentos dos lados.
 * Tenta formas e aberturas, da elipse ao oval quase quadrado (que usa os
 * cantos), e fica com a primeira em que cabe.
 */
// Primeiro as formas retangulares de cantos redondos, que acompanham a
// mesa (pedido do dono); a elipse fica para quando elas não cabem.
const FORMAS = [
	{ curva: 4, vao: 300 },
	{ curva: 4, vao: 280 },
	{ curva: 5, vao: 300 },
	{ curva: 4, vao: 320 },
	{ curva: 3, vao: 300 },
	{ curva: 3, vao: 280 },
	{ curva: 2, vao: 280 },
];

type Lugar = { x: number; y: number; w: number; h: number };

function posicionarOval(caixa: HTMLElement): boolean {
	const lista = caixa.querySelector<HTMLElement>(".pp-oval-assentos");
	const centro = caixa.querySelector<HTMLElement>(".pp-oval-centro");
	if (!lista || !centro || "cheio" in caixa.dataset) return true;
	const estilo = getComputedStyle(caixa);
	const u = Number.parseFloat(estilo.getPropertyValue("--u"));
	// --altura-pote é um calc(), que getPropertyValue devolve como texto.
	const minimoPote =
		Number.parseFloat(estilo.getPropertyValue("--text-titulo")) + u * 6;
	const seta = u * 7;
	const folga = u * 2;
	const largura = caixa.clientWidth;
	const altura = caixa.clientHeight;
	const assentos = [...lista.children] as HTMLElement[];
	const tamanhos = assentos.map((a) => ({
		w: a.offsetWidth,
		h: a.offsetHeight + seta,
	}));
	const w = Math.max(...tamanhos.map((t) => t.w));
	const h = Math.max(...tamanhos.map((t) => t.h));
	const rx = largura / 2 - w / 2;
	const ry = altura / 2 - h / 2;

	for (const forma of FORMAS) {
		const lugares = lugaresNaBorda(assentos.length, forma, rx, ry).map(
			(p, i) => {
				const t = tamanhos[i] ?? { w, h };
				return {
					x: Math.round(largura / 2 + p.x - t.w / 2),
					y: Math.round(altura / 2 + p.y - t.h / 2),
					w: t.w,
					h: t.h,
					nx: p.x / rx,
					ny: p.y / ry,
				};
			},
		);
		const encosta = lugares.some((a, i) =>
			lugares.some((b, j) => j > i && encostam(a, b, folga)),
		);
		if (encosta) continue;
		// O pote: entre os lados, abaixo do alto e acima dos de baixo.
		const esq = Math.max(
			0,
			...lugares.filter((l) => l.nx < -0.5).map((l) => l.x + l.w),
		);
		const dir = Math.min(
			largura,
			...lugares.filter((l) => l.nx > 0.5).map((l) => l.x),
		);
		const cima = Math.max(
			0,
			...lugares.filter((l) => l.ny < -0.5).map((l) => l.y + l.h),
		);
		const baixo = Math.min(
			altura,
			...lugares.filter((l) => l.ny > 0.5).map((l) => l.y),
		);
		const pote = {
			x: esq + folga,
			y: cima + folga,
			w: dir - esq - folga * 2,
			h: baixo - cima - folga * 2,
		};
		if (pote.h < minimoPote || pote.w < u * 30) continue;
		if (lugares.some((l) => encostam(l, pote, 0))) continue;
		lugares.forEach((l, i) => {
			assentos[i]?.style.setProperty("--x", `${l.x}px`);
			assentos[i]?.style.setProperty("--y", `${l.y + seta}px`);
		});
		centro.style.setProperty("--x", `${Math.round(pote.x)}px`);
		centro.style.setProperty("--y", `${Math.round(pote.y)}px`);
		centro.style.setProperty("--w", `${Math.round(pote.w)}px`);
		centro.style.setProperty("--h", `${Math.round(pote.h)}px`);
		return true;
	}
	return false;
}

function encostam(a: Lugar, b: Lugar, folga: number): boolean {
	return (
		a.x < b.x + b.w + folga &&
		b.x < a.x + a.w + folga &&
		a.y < b.y + b.h + folga &&
		b.y < a.y + a.h + folga
	);
}

/**
 * Os centros de n assentos na borda de uma superelipse de raios rx e ry
 * (curva 2 é a elipse; quanto maior, mais quadrada), a distâncias iguais
 * ao longo da borda. Você fica embaixo: a borda usada começa embaixo, à
 * esquerda, sobe, cruza o alto e desce pela direita, num arco de "vao"
 * graus. Com um ou dois, a metade de cima.
 */
function lugaresNaBorda(
	n: number,
	forma: { curva: number; vao: number },
	rx: number,
	ry: number,
): { x: number; y: number }[] {
	const vao = n <= 2 ? 180 : forma.vao;
	const inicio = 270 - vao / 2;
	const ponto = (grau: number) => {
		const rad = (grau * Math.PI) / 180;
		const c = Math.cos(rad);
		const s = Math.sin(rad);
		const e = 2 / forma.curva;
		return {
			x: rx * Math.sign(c) * Math.abs(c) ** e,
			y: ry * Math.sign(s) * Math.abs(s) ** e,
		};
	};
	if (n === 1) return [ponto(270)];
	// Mede a borda em 720 passos e reparte o comprimento em n - 1 trechos.
	const passos = 720;
	const pontos = Array.from({ length: passos + 1 }, (_, i) =>
		ponto(inicio + (vao * i) / passos),
	);
	const acumulado = [0];
	for (let i = 1; i <= passos; i++) {
		const a = pontos[i - 1];
		const b = pontos[i];
		const antes = acumulado[i - 1] ?? 0;
		acumulado.push(a && b ? antes + Math.hypot(b.x - a.x, b.y - a.y) : antes);
	}
	const total = acumulado[passos] ?? 0;
	return Array.from({ length: n }, (_, k) => {
		const alvo = (total * k) / (n - 1);
		const i = acumulado.findIndex((d) => d >= alvo);
		return pontos[i < 0 ? passos : i] ?? { x: 0, y: 0 };
	});
}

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
					<Icone nome="chave" />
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
	/** No oval, quem posiciona o assento é o prototipo.css. */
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
 * O seu lugar: um cartão que salta do feltro (couro, veludo, madeira ou a
 * sua cor), com o seu nome numa placa de ouro. A placa "sua vez", de ouro
 * com a seta (o mesmo sinal da vez dos outros), só aparece na sua vez; na
 * dos outros, a seta e o aro de ouro deles já dizem de quem é. O nome
 * ocupa o que a placa da vez deixa.
 */
function SeuLugar({
	eu,
	cartao,
	costura,
	placaVez,
}: {
	eu: Assento;
	cartao: Cartao;
	costura: Costura;
	placaVez: PlacaVez;
}) {
	const estilo = estiloCartao(cartao, eu.cor, costura);
	return (
		<Moldura
			aneis={estilo.aneis}
			raio={4}
			fundo={estilo.fundo}
			costura={estilo.costura}
			preenchimento={`calc(var(--u) * ${estilo.aneis.length + (estilo.costura ? 2 : 0)} + var(--e-item))`}
			className="mx-auto w-full max-w-xl"
			titulo={
				<div className="flex w-full items-center justify-between gap-3 px-(--e-borda)">
					<Placa>
						{eu.lider && <Icone nome="chave" />}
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
			interior={`flex items-center gap-(--e-item) ${estilo.texto}`}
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
function AreaPote({ lista, estilo }: { lista: Assento[]; estilo: EstiloPote }) {
	const apostas = lista
		.filter((a) => a.situacao !== "eliminado")
		.map((a) => ({ cor: a.cor, valor: a.aposta }));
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
				<ValorPote valor={pote(lista)} estilo={estilo} />
			</div>
			<div className="pp-pilhas">
				<Pote apostas={apostas} />
			</div>
		</div>
	);
}

function ValorPote({ valor, estilo }: { valor: number; estilo: EstiloPote }) {
	const numero = (
		<span className="pp-texto-contorno font-numero text-titulo leading-none text-ouro-claro tabular-nums">
			<span className="sr-only">pote </span>
			{dinheiro(valor)}
		</span>
	);
	if (estilo === "moeda")
		return (
			<span className="flex items-center gap-2">
				<Icone nome="moeda" />
				{numero}
			</span>
		);
	if (estilo === "filete")
		return (
			<Moldura
				aneis={ANEIS.filete}
				raio={3}
				sombra={false}
				preenchimento="calc(var(--u) * 2) calc(var(--u) * 6)"
				interior="flex items-center"
			>
				{numero}
			</Moldura>
		);
	return numero;
}
