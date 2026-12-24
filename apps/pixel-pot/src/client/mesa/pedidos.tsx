import type {
	PreviaDeAposta,
	PreviaDeSair,
	VisaoJogador,
	VisaoMesa,
} from "@pixel-pot/engine";
import { dinheiro } from "../dinheiro.ts";
import type { Pedido } from "../telas/Confirmacao.tsx";

/*
 * O que cada modal de aposta diz: a ação e o saldo depois dela (CONF-03), com
 * as prévias do engine.
 */

/** Um valor em destaque no resumo de um modal. */
export function Valor({ children }: { children: number }) {
	return <span className="text-ouro-claro">{dinheiro(children)}</span>;
}

/** Quanto sai do saldo agora, e o saldo depois. */
export function Paga({ previa }: { previa: PreviaDeAposta }) {
	return (
		<p>
			Você paga <Valor>{previa.paga}</Valor> e fica com{" "}
			<Valor>{previa.saldo}</Valor>.
		</p>
	);
}

export function pedidoDePassar(
	{ versao }: VisaoJogador,
	{ saldo }: PreviaDeAposta,
): Pedido {
	return {
		titulo: "Passar a vez?",
		resumo: (
			<p>
				Você não paga nada e continua com <Valor>{saldo}</Valor>.
			</p>
		),
		rotulo: "Passar",
		cor: "azul",
		comando: { tipo: "PASSAR" },
		versao,
	};
}

export function pedidoDeCobrir(
	{ versao }: VisaoJogador,
	previa: PreviaDeAposta,
): Pedido {
	const rotulo = `Cobrir ${dinheiro(previa.paga)}`;
	return {
		titulo: `${rotulo}?`,
		resumo: (
			<>
				<p>
					Sua aposta vai para <Valor>{previa.novoTotal}</Valor>, a maior da
					mesa.
				</p>
				<Paga previa={previa} />
			</>
		),
		rotulo,
		cor: "verde",
		comando: { tipo: "COBRIR" },
		versao,
	};
}

export function pedidoDoMaximo(
	{ versao }: VisaoJogador,
	previa: PreviaDeAposta & { allIn: boolean },
): Pedido {
	return {
		titulo: previa.allIn ? "Ir all-in?" : "Apostar o máximo?",
		resumo: (
			<>
				<p>
					{previa.allIn ? "Você aposta tudo o que tem: s" : "S"}ua aposta vai
					para <Valor>{previa.novoTotal}</Valor>, o teto da rodada.
				</p>
				<Paga previa={previa} />
			</>
		),
		rotulo: `Aumentar para ${dinheiro(previa.novoTotal)}`,
		cor: "ouro",
		comando: { tipo: "MAXIMO" },
		versao,
	};
}

export function pedidoDeSair(
	visao: VisaoJogador,
	mesa: VisaoMesa,
	{ saldo, vencedor, eliminado }: PreviaDeSair,
): Pedido {
	const { eu, jogadores, configuracao, versao } = visao;
	const minhaAposta = mesa.lugares.find(({ id }) => id === eu)?.aposta ?? 0;
	const noPote = configuracao.valorMinimo + minhaAposta;
	const quemVence = jogadores.find(({ id }) => id === vencedor)?.apelido;
	return {
		titulo: "Sair da rodada?",
		resumo: (
			<>
				<p>
					Você perde o que já pôs no pote: <Valor>{noPote}</Valor>.
				</p>
				{quemVence !== undefined && (
					<p>{quemVence} fica só na rodada e leva o pote.</p>
				)}
				<p>
					Você fica com <Valor>{saldo}</Valor>
					{eliminado
						? ", menos que o valor mínimo, e sai da partida."
						: quemVence !== undefined
							? ", já com o ante da próxima rodada pago."
							: "."}
				</p>
			</>
		),
		rotulo: "Sair",
		cor: "vermelho",
		comando: { tipo: "SAIR" },
		versao,
	};
}
