import {
	previaAbrirVotacao,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import type { ReactNode } from "react";
import { Acoes } from "../mesa/Acoes.tsx";
import { ComecoDaRodada, useComecoDaRodada } from "../mesa/ComecoDaRodada.tsx";
import { Compras } from "../mesa/Compras.tsx";
import { Espera } from "../mesa/Espera.tsx";
import { Mesa } from "../mesa/Mesa.tsx";
import { AvisoDoBloqueio } from "../mesa/MinhaCompra.tsx";
import { RodadaReal } from "../mesa/RodadaReal.tsx";
import { useTremor } from "../mesa/tremor.ts";
import { BotaoDaVotacao, VotacaoAberta } from "../mesa/Votacao.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { usePrazoAcabando } from "../som/prazoAcabando.ts";
import { Canto } from "./Canto.tsx";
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
	useTremor(props.mesa);
	usePrazoAcabando(props.visao, props.mesa);
	return props.visao.fase === "FIM" ? (
		<Fim {...props} />
	) : (
		<EmJogo {...props} />
	);
}

/** A mesa e, no rodapé, o que quem olha pode fazer na fase. */
function EmJogo({ visao, mesa, reconectando, bloqueado }: Props) {
	const comeco = useComecoDaRodada(visao, mesa);
	return (
		<Fundo semRolagem>
			<h1 className="sr-only">Rodada {mesa.rodada}</h1>
			<p role="status" className="sr-only">
				{deQuemEAVez(visao, mesa)}
			</p>
			<Mesa
				visao={visao}
				mesa={mesa}
				canto={<Canto visao={visao} bloqueado={bloqueado} />}
				coberta={comeco.aberto}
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
			{/* Um aviso de cada vez: o começo da rodada vem primeiro. */}
			{comeco.aberto ? (
				<ComecoDaRodada visao={visao} mesa={mesa} aoFechar={comeco.fechar} />
			) : (
				<AvisoDoBloqueio visao={visao} mesa={mesa} />
			)}
		</Fundo>
	);
}

function OQueFazer({
	visao,
	mesa,
	bloqueado,
}: Omit<Props, "reconectando">): ReactNode {
	if (mesa.compras !== null) {
		return (
			<Compras
				key={mesa.compras.id}
				visao={visao}
				mesa={mesa}
				compras={mesa.compras}
				bloqueado={bloqueado}
			/>
		);
	}
	if (visao.fase !== "APOSTAS") {
		return <RodadaReal visao={visao} mesa={mesa} bloqueado={bloqueado} />;
	}
	const { votacao } = mesa;
	if (votacao !== null) {
		// Todos a acompanham, também quem não vota.
		return (
			<VotacaoAberta
				key={votacao.id}
				visao={visao}
				mesa={mesa}
				votacao={votacao}
				bloqueado={bloqueado}
			/>
		);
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
		case "SAIU": {
			// INA-02: quem já saiu da rodada também pode abrir uma votação.
			const previa = previaAbrirVotacao(visao);
			return (
				<Espera titulo="Você saiu da rodada" emLinha>
					{previa && (
						<BotaoDaVotacao
							key={previa.alvo}
							visao={visao}
							mesa={mesa}
							previa={previa}
							bloqueado={bloqueado}
						/>
					)}
				</Espera>
			);
		}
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

/** O que a seta e o ouro mostram, para o leitor de tela. */
function deQuemEAVez(
	{ eu, jogadores }: VisaoJogador,
	{ vez, votacao }: VisaoMesa,
): string {
	if (vez === null) {
		return "";
	}
	const apelido = jogadores.find(({ id }) => id === vez)?.apelido ?? "";
	if (votacao !== null) {
		return vez === eu
			? "Seu turno está pausado por uma votação."
			: `O turno de ${apelido} está pausado por uma votação.`;
	}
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
