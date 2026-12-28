import {
	type Configuracao,
	DURACAO_VOTACAO,
	MAXIMO_JOGADORES,
} from "@pixel-pot/engine";
import type { ReactNode } from "react";
import { Valor } from "../mesa/pedidos.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo, Rolagem } from "../pecas/Dialogo.tsx";

/**
 * SALA-17: o manual do jogo, aberto no lobby por qualquer um. Diz as regras da
 * seção 6 da especificação com os números desta sala: se uma regra mudar lá,
 * o texto daqui muda junto.
 */
export function Manual({
	configuracao,
	aoFechar,
}: {
	configuracao: Configuracao;
	aoFechar: () => void;
}) {
	const {
		valorMinimo,
		saldoInicial,
		tempoTurno,
		custoVotacao,
		aprimoramentos,
	} = configuracao;
	const ante = <Valor>{valorMinimo}</Valor>;
	return (
		<Dialogo titulo="Como jogar" largo aoFechar={aoFechar}>
			<Rolagem
				rotulo="As regras do jogo"
				className="flex max-h-[calc(100dvh-var(--spacing)*44)] flex-col gap-2 text-legenda leading-normal deitado:max-h-[calc(100dvh-var(--spacing)*36)]"
			>
				<div className="flex flex-col gap-2 pb-1">
					<p>
						O baralho é de verdade, e o jogo de cartas é o que vocês quiserem. O
						app só cuida do dinheiro, que é de mentira.
					</p>
					<p>
						Cada um começa com <Valor>{saldoInicial}</Valor>. A cada rodada,
						todos põem dinheiro no pote, apostam e jogam com as cartas, e quem
						vence leva o pote. Quem fica sem dinheiro sai, e o último que sobra
						vence a partida.
					</p>
					<p className="text-marfim-sombra">
						Os valores desta página são os desta sala. Toque num assunto para
						abrir.
					</p>
				</div>
				<Assunto titulo="A rodada, passo a passo">
					<ol className="flex list-decimal flex-col gap-1 pl-6">
						<li>
							<Termo>Ante:</Termo> o app cobra {ante} de cada um e põe no pote.
						</li>
						<li>
							<Termo>Cartas:</Termo> distribuam as cartas de verdade.
						</li>
						<li>
							<Termo>Compras:</Termo> todos escolhem ao mesmo tempo, em segredo,
							se compram um aprimoramento.
							{aprimoramentos.length === 0 &&
								" Nesta sala não há nenhum ligado, e este passo não acontece."}
						</li>
						<li>
							<Termo>Apostas:</Termo> um de cada vez, na ordem da mesa. A ordem
							é sorteada no começo, e a cada rodada quem abre é o seguinte.
						</li>
						<li>
							<Termo>Revelação:</Termo> o app mostra o que cada um comprou, e a
							mesa cumpre os efeitos com as cartas.
						</li>
						<li>
							<Termo>Rodada real:</Termo> vocês jogam com as cartas.
						</li>
						<li>
							<Termo>Vencedor:</Termo> quem lidera a sala diz no app quem
							venceu, e o pote é pago.
						</li>
					</ol>
				</Assunto>
				<Assunto titulo="As apostas">
					<p>Na sua vez, você pode:</p>
					<ul className="flex flex-col gap-1">
						<li>
							<Termo>Passar:</Termo> seguir sem pagar nada, se ninguém aumentou.
						</li>
						<li>
							<Termo>Cobrir:</Termo> igualar a maior aposta da mesa.
						</li>
						<li>
							<Termo>Aumentar:</Termo> subir a maior aposta em pelo menos {ante}
							. Perto do teto, pode ser menos. Os outros precisam cobrir,
							aumentar de novo ou sair.
						</li>
						<li>
							<Termo>Máximo:</Termo> ir direto ao teto da rodada. Se for tudo o
							que você tem, chama-se all-in.
						</li>
						<li>
							<Termo>Sair:</Termo> desistir da rodada. O que você já pôs no pote
							fica lá.
						</li>
					</ul>
					<p>
						O teto é o que tem, no começo das apostas, quem está com menos
						dinheiro: assim, todos sempre conseguem cobrir. As apostas fecham
						quando todos os que ficaram igualaram a maior. Se só sobra um, ele
						leva o pote sem jogar as cartas.
					</p>
					<p>
						A aposta ao lado da sua ficha é tudo o que você pôs no pote na
						rodada, já com o ante.
					</p>
				</Assunto>
				<Assunto titulo="O tempo e a votação">
					<p>
						Cada vez dura até {tempoTurno} segundos, e as compras também. Se o
						tempo acaba na sua vez, você sai da rodada; nas compras, fica sem
						comprar. Quem está sem conexão na própria vez tem no máximo 10
						segundos.
					</p>
					<p>
						O tempo aparece no seu cartão na sua vez. Na vez de outro, aparece
						em cima do lugar dele.
					</p>
					<p>
						Alguém está demorando? Qualquer um que não foi eliminado pode pagar{" "}
						<Valor>{custoVotacao * valorMinimo}</Valor> e abrir uma votação para
						tirá-lo da rodada, se depois ainda conseguir cobrir o teto. São{" "}
						{DURACAO_VOTACAO / 1_000} segundos, o voto é secreto, e passa com o
						sim de mais da metade; quem não vota conta como não. Quem é tirado
						recebe as apostas de volta, menos o ante. O dinheiro da votação não
						volta.
					</p>
				</Assunto>
				<Assunto titulo="Os aprimoramentos">
					<p>
						São vantagens para você ou problemas para os outros, por uma rodada
						só. Dá para comprar um por rodada, se depois sobrar pelo menos{" "}
						{ante}. O dinheiro sai do jogo e não volta.
					</p>
					<ul className="flex flex-col gap-1">
						<li>
							<Termo>Os do app:</Termo> mexem com dinheiro, apostas ou votos, e
							o app cumpre sozinho.
						</li>
						<li>
							<Termo>Os físicos:</Termo> mexem com as cartas. O app anuncia, e
							vocês cumprem na mesa, antes da rodada real.
						</li>
					</ul>
					<p>
						Ninguém sabe o que você comprou até as apostas fecharem. Se alguém
						impedir você de aumentar, o app avisa só você.
					</p>
					<p>
						A lista desta sala, com o preço e o efeito de cada um, está no botão
						“Aprimoramentos” do lobby. Quem lidera liga, desliga e cria outros
						antes da partida.
					</p>
				</Assunto>
				<Assunto titulo="Quem vence e quem sai">
					<ul className="flex flex-col gap-1">
						<li>
							<Termo>Empate:</Termo> o pote é dividido entre os vencedores.
						</li>
						<li>
							<Termo>Rodada anulada:</Termo> se as cartas deram errado, todos
							recebem de volta o ante e as apostas, mas não as compras.
						</li>
						<li>
							<Termo>Eliminação:</Termo> quem termina uma rodada com menos de{" "}
							{ante} não paga o próximo ante e sai da partida. Continua vendo a
							mesa.
						</li>
						<li>
							<Termo>Fim:</Termo> vence quem sobra por último. Se o jogo de
							cartas já tem um vencedor, quem lidera pode declará-lo antes.
						</li>
					</ul>
					<p>Nada se desfaz: por isso, toda ação final pede uma confirmação.</p>
				</Assunto>
				<Assunto titulo="Quem lidera a sala">
					<p>
						Quem cria a sala lidera. A chave de ouro marca quem é, e abre os
						controles: passar a liderança, eliminar, remover da sala e declarar
						o vencedor da partida. É quem configura a sala, começa o jogo,
						inicia a rodada real e diz quem venceu.
					</p>
					<p>
						Quem lidera não vê nada a mais que os outros, e continua com a chave
						mesmo eliminado. Se ficar 2 minutos sem conexão, outra pessoa pode
						assumir.
					</p>
				</Assunto>
				<Assunto titulo="Entrar, voltar e trocar de celular">
					<p>
						Cabem até {MAXIMO_JOGADORES} pessoas, que entram pelo link de
						convite antes de a partida começar.
					</p>
					<p>
						Fechou a página ou bloqueou o celular? Abra o mesmo link no mesmo
						navegador, e você volta ao seu lugar. Trocou de aparelho? Peça a
						quem lidera para tocar na chave e em “Reatribuir assento”.
					</p>
					<p>
						Para ir embora, use o botão do canto. Durante a partida, o seu
						dinheiro sai do jogo com você.
					</p>
				</Assunto>
			</Rolagem>
			<Botao cor="cinza" onClick={aoFechar}>
				Voltar
			</Botao>
		</Dialogo>
	);
}

/** Um assunto do manual, fechado até alguém tocar no título. */
function Assunto({
	titulo,
	children,
}: {
	titulo: string;
	children: ReactNode;
}) {
	return (
		<details
			className="assunto"
			onToggle={({ currentTarget }) => mostrarAberto(currentTarget)}
		>
			<summary>
				{titulo}
				{/* Só para os olhos: o leitor de tela já diz se está aberto. */}
				<span aria-hidden="true" className="assunto-sinal" />
			</summary>
			<div className="flex flex-col gap-2 pt-2 pb-3">{children}</div>
		</details>
	);
}

/**
 * Rola até o texto que se abriu, que embaixo na lista ficaria fora da vista. Se
 * ele não cabe inteiro, vale o começo.
 */
function mostrarAberto(assunto: HTMLDetailsElement) {
	const altura = assunto.parentElement?.clientHeight ?? 0;
	if (assunto.open) {
		assunto.scrollIntoView({
			block: assunto.offsetHeight <= altura ? "nearest" : "start",
		});
	}
}

function Termo({ children }: { children: ReactNode }) {
	return <span className="text-ouro-claro">{children}</span>;
}
