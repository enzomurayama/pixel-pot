import {
	type AcoesDeAposta,
	acoesDeAposta,
	previaAbrirVotacao,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { cn } from "@/lib/utils.ts";
import { dinheiro } from "../dinheiro.ts";
import { Botao, type CorBotao } from "../pecas/Botao.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { useModalComPrazo } from "../sala/prazo.ts";
import { Confirmacao, type Pedido } from "../telas/Confirmacao.tsx";
import { Aumentar } from "./Aumentar.tsx";
import { AumentoBloqueado } from "./MinhaCompra.tsx";
import {
	pedidoDeCobrir,
	pedidoDePassar,
	pedidoDeSair,
	pedidoDoMaximo,
} from "./pedidos.tsx";
import { BotaoDaVotacao } from "./Votacao.tsx";

/** O modal aberto: uma confirmação pronta, ou a escolha do aumento. */
type Aberto =
	| { tipo: "pedido"; pedido: Pedido }
	| { tipo: "aumentar"; visao: VisaoJogador; limites: Limites }
	/** Por que os botões de aumentar estão travados (EFE-03). */
	| { tipo: "bloqueio" };

type Limites = NonNullable<AcoesDeAposta["aumentar"]>;

type Acao = {
	rotulo: string;
	cor: CorBotao;
	/** O que o toque abre; null é uma ação que não dá para fazer agora. */
	abrir: Aberto | null;
	/** Travada nesta rodada: fica cinza, com o cadeado, e o toque diz por quê. */
	travada?: boolean;
};

/**
 * As ações da fase de apostas (APO-03), cada uma com o seu modal (CONF-02).
 * Fora da vez os botões ficam apagados, mas já dizem quanto sai do saldo para
 * cobrir e para ir até o teto da rodada (APO-07, APO-13), e no lugar do "Sair" fica a votação
 * contra o jogador da vez (INA-02).
 */
export function Acoes({
	visao,
	mesa,
	bloqueado,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	bloqueado: boolean;
}) {
	const { aberto, setAberto, esgotado, fechar } =
		useModalComPrazo<Aberto>("turno");

	const votacao = previaAbrirVotacao(visao);
	const acoes = acoesDaMesa(visao, mesa);
	return (
		<>
			<div className="grid grid-cols-2 gap-3 md:grid-cols-4 deitado:grid-cols-2">
				{(votacao ? acoes.slice(0, -1) : acoes).map(
					({ rotulo, cor, abrir, travada }) => (
						<Botao
							key={rotulo}
							cor={cor}
							disabled={abrir === null || esgotado}
							onClick={() => setAberto(abrir)}
							// Um valor longo não pode alargar a coluna.
							className={cn(
								"px-1",
								(travada || rotulo.length > 11) && "text-legenda",
								travada && "flex items-center justify-center gap-1",
							)}
						>
							{travada && <Sprite nome="cadeado-pequeno" caixa={10} />}
							{rotulo}
							{travada && <span className="sr-only"> (bloqueado)</span>}
						</Botao>
					),
				)}
				{votacao && (
					// A vez passou: o modal contra o jogador anterior não vale mais.
					<BotaoDaVotacao
						key={votacao.alvo}
						visao={visao}
						mesa={mesa}
						previa={votacao}
						bloqueado={bloqueado}
					/>
				)}
			</div>
			{aberto?.tipo === "pedido" && (
				<Confirmacao
					pedido={aberto.pedido}
					bloqueado={bloqueado}
					contador="turno"
					aoFechar={fechar}
				/>
			)}
			{aberto?.tipo === "bloqueio" && <AumentoBloqueado aoFechar={fechar} />}
			{aberto?.tipo === "aumentar" && (
				<Aumentar
					visao={aberto.visao}
					limites={aberto.limites}
					bloqueado={bloqueado}
					aoFechar={fechar}
				/>
			)}
		</>
	);
}

/** O botão diz quanto sai do saldo agora (APO-13); sem nada a pagar, só o nome. */
const comValor = (nome: string, paga: number) =>
	paga > 0 ? `${nome} ${dinheiro(paga)}` : nome;

function acoesDaMesa(visao: VisaoJogador, mesa: VisaoMesa): Acao[] {
	const acoes = acoesDeAposta(visao);
	const meu = mesa.lugares.find(({ id }) => id === visao.eu);
	const pedir = (pedido: Pedido): Aberto => ({ tipo: "pedido", pedido });
	const falta = Math.max(0, mesa.maiorAposta - (meu?.aposta ?? 0));
	const ateOTeto = Math.max(0, mesa.teto - (meu?.aposta ?? 0));
	// O teto é o saldo inteiro de quem olha? Só aí o máximo é all-in (APO-03).
	const allIn = meu !== undefined && mesa.teto === meu.aposta + meu.saldo;
	const travada = mesa.aumentoBloqueado
		? ({ cor: "cinza", abrir: { tipo: "bloqueio" }, travada: true } as const)
		: {};
	return [
		mesa.maiorAposta === 0
			? {
					rotulo: "Passar",
					cor: "azul",
					abrir: acoes?.passar
						? pedir(pedidoDePassar(visao, acoes.passar))
						: null,
				}
			: {
					rotulo: comValor("Cobrir", falta),
					cor: "verde",
					abrir: acoes?.cobrir
						? pedir(pedidoDeCobrir(visao, acoes.cobrir))
						: null,
				},
		{
			// O valor se escolhe no modal, que diz sempre o novo total (APO-12).
			rotulo: "Aumentar",
			cor: "ouro",
			abrir: acoes?.aumentar
				? { tipo: "aumentar", visao, limites: acoes.aumentar }
				: null,
			...travada,
		},
		{
			rotulo: comValor(allIn ? "All-in" : "Máximo", ateOTeto),
			cor: "ouro",
			abrir: acoes?.maximo ? pedir(pedidoDoMaximo(visao, acoes.maximo)) : null,
			...travada,
		},
		{
			rotulo: "Sair",
			cor: "vermelho",
			abrir: acoes ? pedir(pedidoDeSair(visao, mesa, acoes.sair)) : null,
		},
	];
}
