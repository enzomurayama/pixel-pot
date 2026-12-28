import type {
	CompraRevelada,
	EfeitoACumprir,
	IdJogador,
	Pagamentos,
	VisaoJogador,
	VisaoMesa,
} from "@pixel-pot/engine";
import { type ReactNode, useRef, useState } from "react";
import { cn } from "@/lib/utils.ts";
import {
	IconeDoAprimoramento,
	MolduraDeCarta,
} from "../pecas/Aprimoramento.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { useMovimentoReduzido } from "../pecas/consulta.ts";
import { Dialogo, Rolagem } from "../pecas/Dialogo.tsx";
import { useEntrada } from "../pecas/movimento.ts";
import { Particulas } from "../pecas/Particulas.tsx";
import { SpriteAnimado } from "../pecas/SpriteAnimado.tsx";
import {
	aprimoramentoDe,
	comprasSecretas,
	foraDaLista,
	naoValeu,
	nomeDoAprimoramento,
	pagosPelosEfeitos,
	porAprimoramento,
	quemContraQuem,
	quemCumpre,
	quemEstaNaPartida,
} from "./compras.ts";
import { useLidoNoAparelho } from "./lido.ts";

type DaMesa = { visao: VisaoJogador; mesa: VisaoMesa };

/**
 * A revelação (APR-11): abre sozinha, uma vez por rodada em cada aparelho,
 * quando as apostas fecham com alguma compra, e depois pelo botão. Primeiro os
 * efeitos que a mesa cumpre com as cartas (APR-15), depois o resto.
 */
export function BotaoDasCompras({
	visao,
	mesa,
	reveladas,
	className,
}: DaMesa & { reveladas: readonly CompraRevelada[]; className?: string }) {
	const { lido, marcar } = useLidoNoAparelho(
		`pixel-pot:revelacao-lida:${visao.idSala}`,
		`${mesa.partida}.${mesa.rodada}`,
	);
	const [aberto, setAberto] = useState(false);
	const fechar = () => {
		marcar();
		setAberto(false);
	};
	const outras = foraDaLista(visao, reveladas);
	return (
		<>
			<Botao cor="azul" className={className} onClick={() => setAberto(true)}>
				Ver compras
			</Botao>
			{(aberto || !lido) && (
				<Dialogo titulo="Compras da rodada" aoFechar={fechar}>
					{/* Só o meio rola, e o botão fica sempre à vista. */}
					<Rolagem
						rotulo="O que cada um comprou"
						className="flex max-h-[calc(100dvh-var(--spacing)*44)] flex-col gap-3 deitado:max-h-[calc(100dvh-var(--spacing)*36)]"
					>
						{mesa.efeitosACumprir.length > 0 && (
							<>
								<p className="text-balance text-center text-ouro-claro">
									Cumpram com as cartas, nesta ordem:
								</p>
								<ol
									aria-label="Efeitos a cumprir"
									className="flex flex-col gap-2 deitado:grid deitado:grid-cols-2"
								>
									{mesa.efeitosACumprir.map((efeito, i) => (
										<Entrada
											key={`${efeito.aprimoramento} ${efeito.participantes}`}
											ordem={i}
										>
											<Banner
												visao={visao}
												mesa={mesa}
												efeito={efeito}
												ordem={i}
											/>
										</Entrada>
									))}
								</ol>
							</>
						)}
						{outras.length > 0 && (
							<ListaDeCompras
								visao={visao}
								mesa={mesa}
								rotulo="Outras compras"
								compras={outras}
							/>
						)}
					</Rolagem>
					<Botao cor="azul" onClick={fechar}>
						Continuar
					</Botao>
				</Dialogo>
			)}
		</>
	);
}

/** Entre um banner e o seguinte, em segundos. */
const INTERVALO = 0.15;

/** Um banner que entra na revelação, depois dos que vêm antes dele (VIS-03). */
function Entrada({ ordem, children }: { ordem: number; children: ReactNode }) {
	const peca = useRef<HTMLLIElement>(null);
	useEntrada(peca, ordem * INTERVALO);
	return (
		<li ref={peca} data-movel="banner">
			{children}
		</li>
	);
}

/** Um efeito físico: o que ele faz, quem o comprou e contra quem. */
function Banner({
	visao,
	mesa,
	efeito,
	ordem,
}: DaMesa & { efeito: EfeitoACumprir; ordem: number }) {
	const reduzido = useMovimentoReduzido();
	const { aprimoramento: id, compradores, alvo } = efeito;
	const aprimoramento = aprimoramentoDe(visao, id);
	const cumpre = quemCumpre(visao, mesa, efeito, quemEstaNaPartida(mesa));
	return (
		<MolduraDeCarta aprimoramento={aprimoramento} className="text-legenda">
			<h3 className="flex items-center gap-2 text-corpo leading-none">
				<span className="relative">
					<IconeDoAprimoramento aprimoramento={aprimoramento} />
					<Particulas
						quantas={8}
						alcance={26}
						atraso={(ordem * INTERVALO + 0.3) * 1000}
					/>
					{!reduzido && (
						// No meio do ícone: o bloco dela tem o dobro do dele.
						<SpriteAnimado
							nome="explosao"
							caixa={16}
							porQuadro={60}
							atraso={(ordem * INTERVALO + 0.2) * 1000}
							className="absolute! top-0 left-0 z-10"
						/>
					)}
				</span>
				<span className="min-w-0 wrap-anywhere text-vermelho-sombra">
					{nomeDoAprimoramento(visao, id)}
				</span>
			</h3>
			<p>{quemContraQuem(visao, mesa, compradores, alvo)}</p>
			{cumpre !== "" && <p>{cumpre}</p>}
			<p className="wrap-anywhere">{aprimoramento?.descricao}</p>
		</MolduraDeCarta>
	);
}

/** Os mesmos efeitos, em letra menor, no modal do líder (APR-15). */
export function EfeitosEmLista({ visao, mesa }: DaMesa) {
	return (
		<Rolagem
			rotulo="O que cumprir antes de iniciar"
			className="max-h-[calc(100dvh-var(--spacing)*92)] min-h-24 deitado:max-h-[calc(100dvh-var(--spacing)*64)]"
		>
			<ListaDeCompras
				visao={visao}
				mesa={mesa}
				rotulo="Efeitos a cumprir"
				compras={mesa.efeitosACumprir}
			/>
		</Rolagem>
	);
}

/**
 * Cada aprimoramento comprado, com o ícone, o nome, quem comprou, contra quem e
 * o que ele faz. Os compradores do mesmo ficam juntos, uma linha cada um.
 */
export function ListaDeCompras({
	visao,
	mesa,
	rotulo,
	compras,
	naPartida = quemEstaNaPartida(mesa),
	className,
}: DaMesa & {
	rotulo: string;
	compras: readonly (CompraRevelada | EfeitoACumprir)[];
	/** Numa rodada que já acabou, quem estava na partida nela. */
	naPartida?: readonly IdJogador[];
	className?: string;
}) {
	const linha = (compra: CompraRevelada | EfeitoACumprir) => (
		<LinhaDaCompra
			key={`${compra.alvo} ${"comprador" in compra ? compra.comprador : compra.compradores}`}
			visao={visao}
			mesa={mesa}
			compra={compra}
			naPartida={naPartida}
		/>
	);
	return (
		<ul
			aria-label={rotulo}
			className={cn(
				"grid gap-2 text-wrap text-left text-legenda leading-tight deitado:grid-cols-2",
				className,
			)}
		>
			{porAprimoramento(compras).map((iguais) => {
				const { aprimoramento: id } = iguais[0];
				const aprimoramento = aprimoramentoDe(visao, id);
				return (
					<li key={id} className="flex items-start gap-2">
						<IconeDoAprimoramento
							aprimoramento={aprimoramento}
							className="sombra"
						/>
						<div className="min-w-0 wrap-anywhere">
							<p>
								<span className="text-ouro-claro">
									{nomeDoAprimoramento(visao, id)}:
								</span>{" "}
								{iguais.length === 1 && linha(iguais[0])}
							</p>
							{iguais.length > 1 && (
								<div className="flex flex-col *:block">{iguais.map(linha)}</div>
							)}
							<p className="text-marfim-sombra">{aprimoramento?.descricao}</p>
						</div>
					</li>
				);
			})}
		</ul>
	);
}

/** Quem comprou, contra quem e, se não foi como o previsto, o que houve. */
function LinhaDaCompra({
	visao,
	mesa,
	compra,
	naPartida,
}: DaMesa & {
	compra: CompraRevelada | EfeitoACumprir;
	naPartida: readonly IdJogador[];
}) {
	const revelada = "comprador" in compra;
	const compradores = revelada ? [compra.comprador] : compra.compradores;
	const problema = revelada ? naoValeu(compra.situacao) : null;
	const cumpre = revelada ? "" : quemCumpre(visao, mesa, compra, naPartida);
	return (
		<span>
			{quemContraQuem(visao, mesa, compradores, compra.alvo)}
			{problema && <span className="text-marfim-sombra"> ({problema})</span>}
			{cumpre && `. ${cumpre}`}
		</span>
	);
}

/** Quem recuperou um seguro e quem ganhou um bônus, numa linha cada um. */
export function PagosPelosEfeitos({
	visao,
	mesa,
	pagamentos,
	previsto = false,
}: DaMesa & {
	pagamentos: Pick<Pagamentos, "seguros" | "bonus">;
	/** Num modal que ainda não foi confirmado. */
	previsto?: boolean;
}) {
	const frases = pagosPelosEfeitos(visao, mesa, pagamentos, previsto);
	return (
		frases.length > 0 && (
			// Podem ser oito: no tamanho da lista das compras, para caber.
			<div className="flex flex-col gap-1 text-legenda text-ouro-claro">
				{frases.map((frase) => (
					<p key={frase}>{frase}</p>
				))}
			</div>
		)
	);
}

/** CONF-03: até a revelação, o saldo dos outros é o de antes das compras. */
export function SemContarAsCompras({ visao }: { visao: VisaoJogador }) {
	return (
		comprasSecretas(visao) && (
			<p className="text-legenda text-marfim-sombra">
				Sem contar as compras secretas dos outros.
			</p>
		)
	);
}
