import type {
	CompraRevelada,
	EfeitoACumprir,
	IdJogador,
	Pagamentos,
	VisaoJogador,
	VisaoMesa,
} from "@pixel-pot/engine";
import { useState } from "react";
import { cn } from "@/lib/utils.ts";
import { IconeDoAprimoramento } from "../pecas/Aprimoramento.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Moldura } from "../pecas/Moldura.tsx";
import {
	aprimoramentoDe,
	comprasSecretas,
	foraDaLista,
	naoValeu,
	nomeDoAprimoramento,
	pagosPelosEfeitos,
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
	const outras = foraDaLista(reveladas);
	return (
		<>
			<Botao cor="azul" className={className} onClick={() => setAberto(true)}>
				Ver compras
			</Botao>
			{(aberto || !lido) && (
				<Dialogo titulo="Compras da rodada" aoFechar={fechar}>
					{/* Só o meio rola, e o botão fica sempre à vista. */}
					<section
						aria-label="O que cada um comprou"
						// biome-ignore lint/a11y/noNoninteractiveTabindex: rola pelo teclado
						tabIndex={0}
						className="contorno-de-foco flex max-h-[calc(100dvh-var(--spacing)*44)] flex-col gap-3 overflow-y-auto overscroll-contain deitado:max-h-[calc(100dvh-var(--spacing)*34)]"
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
									{mesa.efeitosACumprir.map((efeito) => (
										<li key={`${efeito.aprimoramento} ${efeito.participantes}`}>
											<Banner visao={visao} mesa={mesa} efeito={efeito} />
										</li>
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
					</section>
					<Botao cor="azul" onClick={fechar}>
						Continuar
					</Botao>
				</Dialogo>
			)}
		</>
	);
}

/** Um efeito físico: o que ele faz, quem o comprou e contra quem. */
function Banner({ visao, mesa, efeito }: DaMesa & { efeito: EfeitoACumprir }) {
	const { aprimoramento: id, compradores, alvo } = efeito;
	const cumpre = quemCumpre(visao, mesa, efeito, quemEstaNaPartida(mesa));
	return (
		<Moldura
			nome="carta"
			espaco={3}
			className="flex h-full flex-col gap-2 text-contorno text-legenda [--sombra:var(--color-papel-sombra)]"
		>
			<h3 className="flex items-center gap-2 text-corpo leading-none">
				<IconeDoAprimoramento id={id} />
				<span className="text-vermelho-sombra">{nomeDoAprimoramento(id)}</span>
			</h3>
			<p>{quemContraQuem(visao, mesa, compradores, alvo)}</p>
			{cumpre !== "" && <p>{cumpre}</p>}
			<p>{aprimoramentoDe(id)?.descricao}</p>
		</Moldura>
	);
}

/** Os mesmos efeitos, numa linha cada um, no modal do líder (APR-15). */
export function EfeitosEmLista({ visao, mesa }: DaMesa) {
	return (
		<ListaDeCompras
			visao={visao}
			mesa={mesa}
			rotulo="Efeitos a cumprir"
			compras={mesa.efeitosACumprir}
		/>
	);
}

/** Cada compra numa linha: o ícone, o nome, quem comprou e contra quem. */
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
	return (
		<ul
			aria-label={rotulo}
			className={cn(
				"grid gap-2 text-left text-legenda leading-tight deitado:grid-cols-2",
				className,
			)}
		>
			{compras.map((compra) => {
				const { aprimoramento, alvo } = compra;
				const revelada = "comprador" in compra;
				const compradores = revelada ? [compra.comprador] : compra.compradores;
				const problema = revelada ? naoValeu(compra.situacao) : null;
				const cumpre = revelada
					? ""
					: quemCumpre(visao, mesa, compra, naPartida);
				return (
					<li
						key={`${aprimoramento} ${alvo} ${compradores}`}
						className="flex items-start gap-2"
					>
						<IconeDoAprimoramento id={aprimoramento} className="sombra" />
						<span className="min-w-0">
							<span className="text-ouro-claro">
								{nomeDoAprimoramento(aprimoramento)}:
							</span>{" "}
							{quemContraQuem(visao, mesa, compradores, alvo)}
							{problema && (
								<span className="text-marfim-sombra"> ({problema})</span>
							)}
							{cumpre && `. ${cumpre}`}
						</span>
					</li>
				);
			})}
		</ul>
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
