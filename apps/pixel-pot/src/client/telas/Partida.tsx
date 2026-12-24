import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { type ReactNode, useEffect } from "react";
import { avisar } from "../avisar.tsx";
import { Acoes } from "../mesa/Acoes.tsx";
import { Mesa } from "../mesa/Mesa.tsx";
import { Resultado, useResultado } from "../mesa/Resultado.tsx";
import { Espera, RodadaReal } from "../mesa/RodadaReal.tsx";
import { lembreteDasCartas } from "../mesa/resultado.ts";
import { Placa } from "../pecas/Placa.tsx";
import { ControlesDoLider } from "./ControlesDoLider.tsx";
import { Fim } from "./Fim.tsx";
import { Fundo } from "./Fundo.tsx";

type Props = {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	reconectando: boolean;
	/** Não dá para enviar agora (reconectando ou com um comando pendente). */
	bloqueado: boolean;
};

/** A partida: a mesa, até haver um vencedor, e depois o fim. */
export function Partida(props: Props) {
	return props.visao.fase === "FIM" ? (
		<Fim {...props} />
	) : (
		<EmJogo {...props} />
	);
}

/** A mesa e, no rodapé, o que quem olha pode fazer na fase. */
function EmJogo({ visao, mesa, reconectando, bloqueado }: Props) {
	const noInicio = ninguemAgiu(visao, mesa);
	const { resultado, fechar } = useResultado(mesa, noInicio);
	useLembreteDasCartas(mesa, noInicio);
	return (
		<Fundo semRolagem>
			<h1 className="sr-only">Rodada {mesa.rodada}</h1>
			<p role="status" className="sr-only">
				{deQuemEAVez(visao, mesa)}
			</p>
			<Mesa
				visao={visao}
				mesa={mesa}
				canto={<ControlesDoLider visao={visao} bloqueado={bloqueado} />}
			>
				<Rodape
					aviso={
						reconectando && (
							<Placa cor="cinza" pequena>
								Reconectando…
							</Placa>
						)
					}
				>
					<OQueFazer visao={visao} mesa={mesa} bloqueado={bloqueado} />
				</Rodape>
			</Mesa>
			{resultado !== null && (
				<Resultado
					visao={visao}
					mesa={mesa}
					resultado={resultado}
					aoFechar={fechar}
				/>
			)}
		</Fundo>
	);
}

function OQueFazer({
	visao,
	mesa,
	bloqueado,
}: Omit<Props, "reconectando">): ReactNode {
	if (visao.fase !== "APOSTAS") {
		return <RodadaReal visao={visao} mesa={mesa} bloqueado={bloqueado} />;
	}
	switch (mesa.lugares.find(({ id }) => id === visao.eu)?.situacao) {
		case "ATIVO":
			// Um modal aberto não passa de uma rodada para a outra.
			return (
				<Acoes
					key={mesa.rodada}
					visao={visao}
					mesa={mesa}
					bloqueado={bloqueado}
				/>
			);
		case "SAIU":
			return <Espera titulo="Você saiu da rodada" />;
		default:
			// ELI-05: quem foi eliminado continua vendo a mesa.
			return (
				<Espera titulo="Fora da partida">
					{visao.eu === visao.idLider
						? "Você continua na liderança"
						: "Você continua vendo a mesa"}
				</Espera>
			);
	}
}

/** O começo de uma rodada, antes do primeiro lance. */
function ninguemAgiu(
	{ fase }: VisaoJogador,
	{ vez, ordem, maiorAposta, lugares }: VisaoMesa,
): boolean {
	return (
		fase === "APOSTAS" &&
		vez === ordem[0] &&
		maiorAposta === 0 &&
		lugares.every(({ situacao }) => situacao !== "SAIU")
	);
}

/**
 * VEN-05: as cartas são distribuídas antes das apostas. Lembra no início da
 * primeira rodada, enquanto ninguém agiu; nas outras, o lembrete vem com o
 * resultado da anterior.
 */
function useLembreteDasCartas(
	{ rodada, ultimaRodada }: VisaoMesa,
	noInicio: boolean,
): void {
	const lembrar = noInicio && ultimaRodada === null;
	useEffect(() => {
		if (lembrar) {
			return avisar(lembreteDasCartas(rodada));
		}
	}, [lembrar, rodada]);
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
