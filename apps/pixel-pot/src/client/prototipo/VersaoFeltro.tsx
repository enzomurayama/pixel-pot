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
	Valores,
} from "./Kit.tsx";
import { Icone, Pote, Seta } from "./Sprites.tsx";

/** As três propostas de disposição dos outros jogadores. */
export const DISPOSICOES = [
	{ id: "fileiras", nome: "Fileiras" },
	{ id: "redor", nome: "Ao redor" },
	{ id: "placar", nome: "Placar" },
] as const;

export type Disposicao = (typeof DISPOSICOES)[number]["id"];

/** Como o valor do pote aparece no feltro, sem placa. */
export const ESTILOS_POTE = [
	{ id: "valor", nome: "Só o valor" },
	{ id: "filete", nome: "Filete" },
	{ id: "moeda", nome: "Moeda" },
] as const;

export type EstiloPote = (typeof ESTILOS_POTE)[number]["id"];

export type Visual = {
	disposicao: Disposicao;
	cartao: Cartao;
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
 * A mesa vista de cima, na versão Feltro, sempre do tamanho da tela, sem
 * rolagem, em pé ou deitado.
 *
 * - Os outros jogadores ficam numa das três disposições (fileiras, ao
 *   redor da mesa ou placar), para o dono escolher.
 * - O pote fica no centro, com uma pilha da cor de cada jogador que
 *   apostou; se faltar altura, as pilhas somem e fica o valor.
 * - Você fica num cartão que não é de feltro, na borda de baixo (em pé).
 *   Com o celular deitado, você e as ações vão para a coluna da direita;
 *   o pote fica sempre no feltro.
 * - Se a mesa não cabe, aperta em degraus (NIVEIS): primeiro os espaços,
 *   depois as letras. O confortável vem sempre primeiro.
 */
/**
 * O último degrau: a lista dos outros rola. Para ninguém achar que a lista
 * acaba ali, a altura corta um assento ao meio (o de baixo aparece pela
 * metade). A lista entra no Tab, com nome, para rolar pelo teclado.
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
		const meio = r.top - topo + r.height / 2;
		if (meio <= alto && meio > corte) corte = meio;
	}
	if (corte > 0) caixa.style.maxHeight = `${Math.floor(corte)}px`;
}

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
			// Transborda se passa da mesa ou se os outros passam da área deles
			// (ao redor, as colunas laterais podem invadir o seu cartão).
			const transborda = () =>
				[el, ...el.querySelectorAll<HTMLElement>(".pp-outros")].some(
					(caixa) => caixa.scrollHeight > caixa.clientHeight + 1,
				);
			for (const nivel of NIVEIS) {
				if (!transborda()) break;
				el.classList.add(nivel);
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
	const areaPote = <AreaPote lista={lista} estilo={visual.estiloPote} />;
	const seuLugar = <SeuLugar eu={eu} cartao={visual.cartao} />;

	return (
		<div className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-rows-[minmax(0,1fr)_auto] gap-4 deitado:grid-cols-[minmax(0,1fr)_17rem] deitado:grid-rows-1">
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
					className="flex min-h-0 flex-1 flex-col gap-(--e-bloco) p-(--e-borda)"
				>
					{visual.disposicao === "redor" ? (
						<AoRedor outros={outros} centro={areaPote} />
					) : (
						<>
							{visual.disposicao === "fileiras" ? (
								<Fileiras outros={outros} />
							) : (
								<Placar outros={outros} />
							)}
							<div
								className="flex flex-1 flex-col"
								style={{ minHeight: "var(--altura-pote)" }}
							>
								{areaPote}
							</div>
						</>
					)}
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
 * mesa, na ordem dos turnos, da esquerda para a direita.
 */
function Fileiras({ outros }: { outros: Assento[] }) {
	return (
		<ol
			aria-label="Outros jogadores"
			className="pp-outros pp-fileiras flex flex-wrap content-start justify-center gap-x-(--e-item)"
		>
			{outros.map((a) => (
				<AssentoOutro key={a.apelido} assento={a} />
			))}
		</ol>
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

function AoRedor({ outros, centro }: { outros: Assento[]; centro: ReactNode }) {
	// Tela larga (notebook, celular deitado): metade no alto, o resto nos
	// lados. Tela em pé: um terço em cada borda.
	const largo = useTelaLarga();
	const lado = largo
		? Math.ceil((outros.length - Math.ceil(outros.length / 2)) / 2)
		: Math.round(outros.length / 3);
	const esquerda = outros.slice(0, lado).reverse();
	const topo = outros.slice(lado, outros.length - lado);
	const direita = outros.slice(outros.length - lado);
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
				className="pp-fileiras col-span-3 flex flex-wrap justify-center gap-x-(--e-item)"
			>
				{topo.map((a) => (
					<AssentoOutro key={a.apelido} assento={a} />
				))}
			</ol>
			{coluna(esquerda, "Jogadores da esquerda")}
			<div className="flex min-h-0 flex-col">{centro}</div>
			{coluna(direita, "Jogadores da direita")}
		</div>
	);
}

/**
 * Proposta 3, placar: uma linha por jogador, na ordem dos turnos, com o
 * saldo e a aposta em colunas alinhadas à direita, como num placar. É a
 * que mais facilita comparar os valores; a seta da vez aponta da esquerda.
 */
function Placar({ outros }: { outros: Assento[] }) {
	const meio = Math.ceil(outros.length / 2);
	return (
		<div className="pp-outros @container">
			<div className="@min-[36rem]:deitado:hidden @min-[36rem]:lg:hidden">
				<TabelaPlacar assentos={outros} />
			</div>
			{/* Deitado ou no notebook, a altura falta: o placar se divide em
			    duas colunas, na ordem dos turnos, se a mesa tem largura para
			    dois nomes inteiros (36rem). Num celular deitado não tem, e a
			    coluna única rola antes de o nome virar letra solta. */}
			<div className="hidden grid-cols-2 items-start gap-x-(--e-bloco) @min-[36rem]:deitado:grid @min-[36rem]:lg:grid">
				<TabelaPlacar assentos={outros.slice(0, meio)} />
				<TabelaPlacar assentos={outros.slice(meio)} />
			</div>
		</div>
	);
}

function TabelaPlacar({ assentos }: { assentos: Assento[] }) {
	const celula = "pl-(--e-item) text-right whitespace-nowrap";
	return (
		<table
			className="w-full border-separate leading-none tabular-nums"
			style={{ borderSpacing: "0 var(--e-linha)" }}
		>
			<thead>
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
								<span className={`flex ${saiu ? "opacity-60" : ""}`}>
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
										{dinheiro(a.saldo)}
									</td>
									<td
										className={`${celula} pp-valor-outro font-numero ${saiu ? "text-marfim-sombra" : ""}`}
									>
										{saiu ? "saiu" : dinheiro(a.aposta)}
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
			<span className="line-clamp-2 min-w-0 break-words">
				{assento.apelido}
				{assento.vez && <span className="sr-only">, é a vez</span>}
			</span>
		</span>
	);
}

/**
 * Um dos outros nas fileiras e ao redor: nome em cima e, embaixo, o
 * medalhão ao lado do saldo e da aposta. A seta da vez fica centrada no
 * espaço acima do assento, nunca embaixo do medalhão.
 */
function AssentoOutro({ assento }: { assento: Assento }) {
	const eliminado = assento.situacao === "eliminado";
	return (
		<li className="pp-assento relative flex flex-col items-center gap-(--e-linha) text-center">
			{assento.vez && (
				<span
					className="absolute bottom-full left-1/2 -translate-x-1/2"
					style={{ marginBottom: "var(--u)" }}
				>
					<Seta />
				</span>
			)}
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
 * O seu lugar: um cartão que salta do feltro (couro, veludo, madeira ou a
 * sua cor), com o seu nome numa placa de ouro. A placa "sua vez", de ouro
 * com a seta (o mesmo sinal da vez dos outros), só aparece na sua vez; na
 * dos outros, a seta e o aro de ouro deles já dizem de quem é. O nome
 * ocupa o que a placa da vez deixa.
 */
function SeuLugar({ eu, cartao }: { eu: Assento; cartao: Cartao }) {
	const estilo = estiloCartao(cartao, eu.cor);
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
						<Placa className="shrink-0">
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
