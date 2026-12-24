import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { type ReactNode, useEffect } from "react";
import { avisar } from "../avisar.tsx";
import { Acoes } from "../mesa/Acoes.tsx";
import { Mesa } from "../mesa/Mesa.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { Fundo } from "./Fundo.tsx";

/** A partida: a mesa e, no rodapé, as ações de quem olha. */
export function Partida({
	visao,
	mesa,
	reconectando,
	bloqueado,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	reconectando: boolean;
	/** Não dá para enviar agora (reconectando ou com um comando pendente). */
	bloqueado: boolean;
}) {
	useLembreteDasCartas(visao, mesa);
	const situacao = mesa.lugares.find(({ id }) => id === visao.eu)?.situacao;
	return (
		<Fundo semRolagem>
			<h1 className="sr-only">Rodada {mesa.rodada}</h1>
			<p role="status" className="sr-only">
				{deQuemEAVez(visao, mesa)}
			</p>
			<Mesa visao={visao} mesa={mesa}>
				<Rodape
					aviso={
						reconectando && (
							<Placa cor="cinza" pequena>
								Reconectando…
							</Placa>
						)
					}
				>
					{visao.fase !== "APOSTAS" ? (
						// Iniciar a rodada real e declarar os vencedores chegam na E-17.
						<Placa cor="cinza" className="m-auto">
							Apostas fechadas
						</Placa>
					) : situacao === "SAIU" ? (
						<Placa cor="cinza" className="m-auto">
							Você saiu da rodada
						</Placa>
					) : (
						<Acoes visao={visao} mesa={mesa} bloqueado={bloqueado} />
					)}
				</Rodape>
			</Mesa>
		</Fundo>
	);
}

/**
 * VEN-05: as cartas são distribuídas antes das apostas. Lembra no início de
 * cada rodada, enquanto ninguém agiu.
 */
function useLembreteDasCartas(
	{ fase }: VisaoJogador,
	{ rodada, vez, ordem, maiorAposta, lugares }: VisaoMesa,
): void {
	const noInicio =
		fase === "APOSTAS" &&
		vez === ordem[0] &&
		maiorAposta === 0 &&
		lugares.every(({ situacao }) => situacao !== "SAIU");
	useEffect(() => {
		if (noInicio) {
			return avisar(`Rodada ${rodada}: distribuam as cartas`);
		}
	}, [noInicio, rodada]);
}

/** O que a seta e o ouro mostram, para o leitor de tela. */
function deQuemEAVez(
	{ eu, jogadores }: VisaoJogador,
	{ vez }: VisaoMesa,
): string {
	if (vez === null) {
		return "";
	}
	const apelido = jogadores.find(({ id }) => id === vez)?.apelido ?? "";
	return vez === eu ? "É a sua vez." : `É a vez de ${apelido}.`;
}

/**
 * O rodapé tem sempre a altura das 4 ações, com o que a fase puser nele, para
 * a mesa não mudar de tamanho no meio da rodada.
 */
function Rodape({
	aviso,
	children,
}: {
	/** O que aparece por cima das ações. */
	aviso: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="grid *:[grid-area:1/1]">
			<div
				aria-hidden
				className="invisible grid grid-cols-2 gap-3 md:grid-cols-4 deitado:grid-cols-2"
			>
				{[1, 2, 3, 4].map((acao) => (
					<span key={acao} className="botao leading-none">
						{acao}
					</span>
				))}
			</div>
			<div className="flex flex-col justify-end">{children}</div>
			<span role="status" className="z-10 m-auto">
				{aviso}
			</span>
		</div>
	);
}
