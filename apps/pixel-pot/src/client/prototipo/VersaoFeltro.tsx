import { useLayoutEffect, useRef } from "react";
import { type Assento, dinheiro, pote } from "./dados.ts";
import { Acoes, ANEIS, MedalhaoDe, Moldura, Placa, Valores } from "./Kit.tsx";
import { Icone, Pote, Seta } from "./Sprites.tsx";

/**
 * A mesa vista de cima, na versão Feltro escolhida pelo dono, sempre do
 * tamanho da tela, sem rolagem, em pé ou deitado.
 *
 * - Os outros ficam em fileiras centralizadas na borda de cima. Cada
 *   assento tem o nome em cima e, embaixo, o medalhão ao lado do saldo e da
 *   aposta. A seta da vez fica no espaço acima do assento.
 * - O pote fica no centro, com uma pilha da cor de cada jogador que apostou;
 *   se faltar altura, as pilhas somem e fica a placa com o valor.
 * - Você fica num cartão de feltro claro, na borda de baixo (em pé). Com o
 *   celular deitado, o pote, você e as ações vão para a coluna da direita,
 *   e a mesa fica só com os outros.
 * - Modo compacto: se ainda assim a mesa não cabe (muitos jogadores numa
 *   tela pequena), os valores dos outros caem de 28 para 18,7 px e o
 *   assento estreita, para caberem 3 por fileira.
 */
export function VersaoFeltro({ lista }: { lista: Assento[] }) {
	const [eu, ...outros] = lista;
	const conteudo = useRef<HTMLDivElement>(null);

	useLayoutEffect(() => {
		const el = conteudo.current;
		if (!el) return;
		const medir = () => {
			el.classList.remove("pp-compacta");
			el.classList.toggle("pp-compacta", el.scrollHeight > el.clientHeight);
		};
		medir();
		const observador = new ResizeObserver(medir);
		observador.observe(el);
		return () => observador.disconnect();
	}, []);

	if (!eu) return null;

	return (
		<div className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-rows-[minmax(0,1fr)_auto] gap-1 deitado:grid-cols-[minmax(0,1fr)_17rem] deitado:grid-rows-1 deitado:gap-3">
			<Moldura
				aneis={ANEIS.mesa}
				raio={12}
				feltro
				espaco={9}
				className="min-h-0"
				interior="flex flex-col"
			>
				<div ref={conteudo} className="flex min-h-0 flex-1 flex-col gap-2">
					<ol
						aria-label="Outros jogadores"
						className="flex flex-wrap content-start justify-center gap-x-1"
						style={{
							rowGap: "calc(var(--u) * 8)",
							paddingTop: "calc(var(--u) * 7)",
						}}
					>
						{outros.map((a) => (
							<AssentoOutro key={a.apelido} assento={a} />
						))}
					</ol>

					<div
						className="flex flex-1 flex-col deitado:hidden"
						style={{ minHeight: "var(--altura-pote)" }}
					>
						<AreaPote lista={lista} />
					</div>

					<div className="shrink-0 deitado:hidden">
						<SeuLugar lista={lista} />
					</div>
				</div>
			</Moldura>

			<div className="flex min-h-0 flex-col justify-end gap-2">
				<div
					className="hidden flex-1 flex-col deitado:flex"
					style={{ minHeight: "var(--altura-pote)" }}
				>
					<AreaPote lista={lista} />
				</div>
				<div className="hidden deitado:block">
					<SeuLugar lista={lista} />
				</div>
				<div className="mx-auto w-full max-w-3xl">
					<Acoes lista={lista} />
				</div>
			</div>
		</div>
	);
}

/**
 * Um dos outros jogadores: nome em cima (com a chave, se for o líder) e,
 * embaixo, o medalhão ao lado do saldo e da aposta. Largura fixa (54
 * pixels da arte, 48 no modo compacto), para as fileiras ficarem
 * alinhadas e centralizadas.
 */
function AssentoOutro({ assento }: { assento: Assento }) {
	const eliminado = assento.situacao === "eliminado";
	return (
		<li
			className={`pp-assento relative flex flex-col items-center gap-1 ${assento.situacao === "saiu" ? "opacity-60" : ""}`}
		>
			{assento.vez && (
				<span
					className="absolute bottom-full"
					style={{ left: "var(--meio-seta)", marginBottom: "var(--u)" }}
				>
					<Seta />
				</span>
			)}
			<span
				className={`flex max-w-full items-center gap-1 text-corpo leading-none ${assento.vez ? "text-ouro-claro" : ""} ${eliminado ? "text-marfim-sombra" : ""}`}
			>
				{assento.lider && <Icone nome="chave" />}
				<span className="truncate">{assento.apelido}</span>
			</span>
			{/* "eliminado" fica ao lado do medalhão quando cabe (modo compacto)
			    e quebra para baixo quando não cabe; os valores nunca quebram. */}
			<span
				className={`flex items-center justify-center gap-1 ${eliminado ? "flex-wrap" : ""}`}
			>
				<MedalhaoDe assento={assento} pequeno />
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
 * O seu lugar: um cartão de feltro claro (mais claro que a borda, na rampa
 * do feltro), com o nome numa placa de ouro e a vez noutra placa: vermelha
 * na sua vez, cinza na de outro.
 */
function SeuLugar({ lista }: { lista: Assento[] }) {
	const eu = lista[0];
	const daVez = lista.find((a) => a.vez);
	if (!eu) return null;
	return (
		<Moldura
			aneis={ANEIS.voce}
			raio={4}
			fundo="var(--color-feltro-luz)"
			espaco={5}
			className="mx-auto w-full max-w-xl"
			titulo={
				<div className="flex w-full items-center justify-between gap-2 px-[calc(var(--u)*5)]">
					<Placa className="max-w-[55%]">
						{eu.lider && <Icone nome="chave" />}
						<span className="truncate">{eu.apelido}</span>
					</Placa>
					{eu.vez ? (
						<Placa cor="vermelho">sua vez</Placa>
					) : (
						daVez && (
							<Placa cor="cinza" className="max-w-[45%]">
								<span className="truncate">vez de {daVez.apelido}</span>
							</Placa>
						)
					)}
				</div>
			}
			interior="flex items-center gap-2"
		>
			<MedalhaoDe assento={eu} />
			<Valores assento={eu} grande />
		</Moldura>
	);
}

/**
 * O pote: a placa com o valor e, em cima, uma pilha da cor de cada jogador
 * que apostou. A área ocupa a altura que sobra; sem altura, só a placa.
 */
function AreaPote({ lista }: { lista: Assento[] }) {
	const apostas = lista
		.filter((a) => a.situacao !== "eliminado")
		.map((a) => ({ cor: a.cor, valor: a.aposta }));
	return (
		<div
			className="pp-area-pote flex-1 gap-1"
			style={{ minHeight: "var(--altura-pote)" }}
		>
			<div>
				<Placa>
					pote
					<span className="font-numero text-titulo">
						{dinheiro(pote(lista))}
					</span>
				</Placa>
			</div>
			<div>
				<Pote apostas={apostas} />
			</div>
		</div>
	);
}
