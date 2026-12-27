import {
	DURACAO_VOTACAO,
	type PreviaDaVotacao,
	type VisaoJogador,
	type VisaoMesa,
	type VisaoVotacao,
} from "@pixel-pot/engine";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { useModalComPrazo } from "../sala/prazo.ts";
import { Confirmacao, type Pedido } from "../telas/Confirmacao.tsx";
import { Contador } from "./Contador.tsx";
import { compreiUm, nomeDoAprimoramento } from "./compras.ts";
import { Espera } from "./Espera.tsx";
import { Valor } from "./pedidos.tsx";
import { nomes } from "./resultado.ts";

/**
 * Abrir uma votação contra o jogador da vez (INA-02). O botão fica sempre
 * ligado: a quem não pode abrir agora, o toque diz o motivo.
 */
export function BotaoDaVotacao({
	visao,
	mesa,
	previa,
	bloqueado,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	previa: PreviaDaVotacao;
	bloqueado: boolean;
}) {
	const { aberto, setAberto, esgotado, fechar } = useModalComPrazo<
		Pedido | "impedimento"
	>("turno");
	const pode = previa.impedimento === null;
	return (
		<>
			<Botao
				cor={pode ? "vermelho" : "cinza"}
				disabled={esgotado}
				onClick={() =>
					setAberto(pode ? pedidoDeAbrir(visao, mesa, previa) : "impedimento")
				}
				className="min-w-32 px-1"
			>
				Votação
			</Botao>
			{aberto === "impedimento" && (
				<Dialogo titulo="Votação" aoFechar={fechar}>
					<div className="flex flex-col gap-3 text-balance text-center">
						<Impedimento visao={visao} mesa={mesa} previa={previa} />
					</div>
					<Botao cor="cinza" onClick={fechar}>
						Fechar
					</Botao>
				</Dialogo>
			)}
			{aberto !== null && aberto !== "impedimento" && (
				<Confirmacao
					pedido={aberto}
					bloqueado={bloqueado}
					contador="turno"
					aoFechar={fechar}
				/>
			)}
		</>
	);
}

/** O custo e o saldo depois dele (CONF-03), e o que acontece com o turno. */
function pedidoDeAbrir(
	visao: VisaoJogador,
	mesa: VisaoMesa,
	{ alvo: id, custo, saldo }: PreviaDaVotacao,
): Pedido {
	const alvo = nomes(visao, mesa, [id]);
	return {
		titulo: `Votar para tirar ${alvo} da rodada?`,
		resumo: (
			<>
				<p>
					A votação custa <Valor>{custo}</Valor>, que saem do jogo mesmo se ela
					falhar, e você fica com <Valor>{saldo}</Valor>.
				</p>
				<p>
					O turno de {alvo} para, e todos têm {DURACAO_VOTACAO / 1_000}&nbsp;s
					para votar. Você já conta como “sim”.
				</p>
				<VotoDuplo visao={visao} mesa={mesa} />
			</>
		),
		rotulo: "Abrir votação",
		cor: "vermelho",
		comando: { tipo: "ABRIR_VOTACAO" },
		versao: visao.versao,
	};
}

/** Por que quem lê não pode abrir uma votação agora (INA-02). */
function Impedimento({
	visao,
	mesa,
	previa: { alvo, custo, impedimento },
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	previa: PreviaDaVotacao;
}) {
	const meu = mesa.lugares.find(({ id }) => id === visao.eu);
	switch (impedimento) {
		case "VOTACAO_JA_FEITA":
			return (
				<p>
					Já houve uma votação neste turno de {nomes(visao, mesa, [alvo])}: só
					pode uma por turno.
				</p>
			);
		case "SALDO_NAO_COBRE_VOTACAO":
			return (
				meu && (
					<>
						<p>
							Abrir uma votação custa <Valor>{custo}</Valor>, e o seu saldo não
							basta.
						</p>
						<p>
							Depois de pagar, você ainda precisa ter{" "}
							<Valor>{mesa.teto - meu.aposta}</Valor>, para poder cobrir
							qualquer aposta da rodada. Você tem <Valor>{meu.saldo}</Valor>.
						</p>
					</>
				)
			);
		default:
			return <p>Agora você pode abrir uma votação.</p>;
	}
}

/**
 * O rodapé com uma votação aberta (INA-02): contra quem é, quanto falta e, a
 * quem ainda não votou, o botão de votar. O modal vale enquanto a votação
 * durar, mesmo que os outros votem antes (CONF-04).
 */
export function VotacaoAberta({
	visao,
	mesa,
	votacao,
	bloqueado,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	votacao: VisaoVotacao;
	bloqueado: boolean;
}) {
	const { aberto, setAberto, esgotado, fechar } =
		useModalComPrazo<true>("votacao");
	const alvo = nomes(visao, mesa, [votacao.alvo]);
	const falta = votacao.eleitor && !votacao.votou;
	return (
		<>
			<Espera
				cor="vermelha"
				emLinha
				titulo={
					<span className="flex min-w-0 items-center gap-2">
						<span className="truncate">Tirar {alvo}?</span>
						{falta && <Contador qual="votacao" />}
					</span>
				}
			>
				{falta ? (
					<Botao
						cor="vermelho"
						className="min-w-40"
						disabled={esgotado}
						onClick={() => setAberto(true)}
					>
						Votar
					</Botao>
				) : (
					// INA-06: o tempo é de quem ainda não votou.
					<div className="flex items-center justify-center gap-2">
						<p>
							{votacao.votou
								? "Seu voto já conta. Esperando os outros."
								: "Você não vota nesta votação."}
						</p>
						<Contador qual="votacao" />
					</div>
				)}
			</Espera>
			{aberto && falta && (
				<Confirmacao
					pedido={pedidoDeVotar(visao, mesa, votacao, alvo)}
					bloqueado={bloqueado}
					contador="votacao"
					aoFechar={fechar}
				/>
			)}
		</>
	);
}

/**
 * EFE-07: o voto de quem comprou o voto duplo, sem dizer que ele está valendo,
 * porque a compra pode ter sido sabotada (EFE-09).
 */
function VotoDuplo({ visao, mesa }: { visao: VisaoJogador; mesa: VisaoMesa }) {
	const meu = mesa.lugares.find(({ id }) => id === visao.eu);
	return (
		compreiUm(visao, mesa, "VOTO_DUPLO") &&
		meu?.situacao === "ATIVO" && (
			<p className="text-ouro-claro">
				Você comprou{" "}
				{nomeDoAprimoramento(visao, mesa.minhaCompra?.aprimoramento ?? "")}: se
				ninguém a sabotou, seu voto vale 2.
			</p>
		)
	);
}

function pedidoDeVotar(
	visao: VisaoJogador,
	mesa: VisaoMesa,
	{ id: votacao }: VisaoVotacao,
	alvo: string,
): Pedido {
	return {
		titulo: `Tirar ${alvo} da rodada?`,
		resumo: (
			<>
				<p>
					Com mais da metade dos votos, {alvo} sai da rodada com as apostas de
					volta. O ante fica no pote.
				</p>
				<p>Seu voto é secreto, e o seu saldo não muda.</p>
				<VotoDuplo visao={visao} mesa={mesa} />
			</>
		),
		rotulo: "Sim",
		cor: "vermelho",
		comando: { tipo: "VOTAR", votacao, sim: true },
		outra: {
			rotulo: "Não",
			cor: "azul",
			comando: { tipo: "VOTAR", votacao, sim: false },
		},
		versao: visao.versao,
	};
}
