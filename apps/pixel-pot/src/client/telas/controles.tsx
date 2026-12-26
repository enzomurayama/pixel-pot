import {
	type IdJogador,
	type PreviaDaSaida,
	previaDeclararVencedorDaPartida,
	previaEliminar,
	previaRemover,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { compreiUm } from "../mesa/compras.ts";
import { Depois } from "../mesa/Depois.tsx";
import { SemContarAsCompras } from "../mesa/Efeitos.tsx";
import { Valor } from "../mesa/pedidos.tsx";
import type { CorBotao } from "../pecas/Botao.tsx";
import { pedirCodigo } from "../sala/conexao.ts";
import type { Pedido } from "./Confirmacao.tsx";

/*
 * O que o líder pode fazer com cada jogador, em cada fase (ELI-06, ELI-07,
 * INA-04, LID-03), a saída da sala, que é de todos (SALA-16), e o que o modal
 * de cada ação diz.
 */

type Jogador = VisaoJogador["jogadores"][number];

export type Controle = {
	rotulo: string;
	cor: CorBotao;
	pedido: () => Pedido;
};

/** O lugar de um jogador que ainda está na partida em andamento, ou null. */
function naPartida({ mesa, fase }: VisaoJogador, id: IdJogador) {
	const lugar = mesa?.lugares.find((outro) => outro.id === id);
	return mesa !== null &&
		fase !== "FIM" &&
		lugar !== undefined &&
		lugar.situacao !== "ELIMINADO"
		? { mesa, lugar }
		: null;
}

/** As ações do líder sobre um jogador, também sobre si mesmo. */
export function controlesSobre(
	visao: VisaoJogador,
	jogador: Jogador,
): Controle[] {
	const { id } = jogador;
	const jogando = naPartida(visao, id);
	const outro = id !== visao.eu;
	return [
		// LID-03: só a quem está conectado; o menu diz por quê.
		...(outro && jogador.conectado
			? [
					{
						rotulo: "Passar a liderança",
						cor: "azul",
						pedido: () => pedidoDePassarLideranca(visao, jogador),
					} as const,
				]
			: []),
		...(jogando
			? [
					{
						rotulo: "Declarar vencedor da partida",
						cor: "verde",
						pedido: () =>
							pedidoDeVencedorDaPartida(visao, jogando.mesa, jogador),
					} as const,
					{
						rotulo: "Eliminar da partida",
						cor: "vermelho",
						pedido: () =>
							pedidoDeEliminar(
								visao,
								jogando.mesa,
								jogador,
								jogando.lugar.saldo,
							),
					} as const,
				]
			: []),
		{
			rotulo: "Reatribuir assento",
			cor: "azul",
			pedido: () => pedidoDeReatribuir(visao, jogador),
		},
		...(outro
			? [
					{
						rotulo: "Remover da sala",
						cor: "vermelho",
						pedido: () => pedidoDeRemover(visao, jogador),
					} as const,
				]
			: []),
	];
}

/** LID-02: quem confirma primeiro vira o líder de vez. */
export function pedidoDeAssumirLideranca({
	jogadores,
	idLider,
	versao,
}: VisaoJogador): Pedido {
	const lider = jogadores.find(({ id }) => id === idLider)?.apelido;
	return {
		titulo: "Assumir a liderança?",
		resumo: (
			<>
				<p>
					Você passa a controlar a sala e a partida no lugar de {lider}, e
					continua na liderança se {lider} voltar.
				</p>
				<p>Nenhum saldo muda.</p>
			</>
		),
		rotulo: "Assumir",
		cor: "azul",
		comando: { tipo: "ASSUMIR_LIDERANCA" },
		versao,
	};
}

/** LID-01 e LID-03. */
function pedidoDePassarLideranca(
	{ versao }: VisaoJogador,
	{ id, apelido }: Jogador,
): Pedido {
	return {
		titulo: `Passar a liderança a ${apelido}?`,
		resumo: (
			<>
				<p>
					{apelido} passa a controlar a sala e a partida, e você deixa de poder.
				</p>
				<p>Nenhum saldo muda.</p>
			</>
		),
		rotulo: "Passar",
		cor: "azul",
		comando: { tipo: "PASSAR_LIDERANCA", jogador: id },
		versao,
	};
}

/** SALA-09: gerar o link não tira nada de ninguém; quem tira é usá-lo. */
function pedidoDeReatribuir(
	{ eu, versao }: VisaoJogador,
	{ id, apelido }: Jogador,
): Pedido {
	const meu = id === eu;
	return {
		titulo: meu
			? "Gerar um link do seu assento?"
			: `Gerar um link para ${apelido}?`,
		resumo: (
			<>
				<p>
					Serve para {meu ? "você continuar" : `${apelido} continuar`} em outro
					aparelho, com o mesmo saldo. O aparelho antigo só sai quando o link
					for aberto.
				</p>
				<p>
					Durante as compras e as apostas, ele não abre: espera as apostas da
					rodada fecharem.
				</p>
				<p>Um link novo anula o anterior. Nenhum saldo muda.</p>
			</>
		),
		rotulo: "Gerar link",
		cor: "azul",
		comando: () => pedirCodigo(id),
		versao,
	};
}

/** ELI-07: a rodada em andamento é anulada antes, e a partida acaba. */
function pedidoDeVencedorDaPartida(
	visao: VisaoJogador,
	mesa: VisaoMesa,
	{ id, apelido }: Jogador,
): Pedido {
	return {
		titulo:
			id === visao.eu ? "Você vence a partida?" : `${apelido} vence a partida?`,
		resumo: (
			<>
				<p>A rodada é anulada, e cada um recebe de volta o que pôs no pote.</p>
				<Depois
					visao={visao}
					mesa={mesa}
					saldos={previaDeclararVencedorDaPartida(visao, id)}
				/>
			</>
		),
		rotulo: "Declarar",
		cor: "verde",
		comando: { tipo: "DECLARAR_VENCEDOR_PARTIDA", jogador: id },
		versao: visao.versao,
	};
}

/** ELI-06: vale como sair da rodada, e o saldo que resta sai do jogo. */
function pedidoDeEliminar(
	visao: VisaoJogador,
	mesa: VisaoMesa,
	{ id, apelido }: Jogador,
	saldo: number,
): Pedido {
	const eu = id === visao.eu;
	return {
		titulo: eu ? "Sair da partida?" : `Eliminar ${apelido}?`,
		resumo: (
			<>
				<p>
					{eu ? "Você perde" : `${apelido} perde`} o saldo de{" "}
					<Valor>{saldo}</Valor> e só assiste até o fim da partida.
					{eu && " A liderança continua sua."}
				</p>
				<DepoisDaSaida
					visao={visao}
					mesa={mesa}
					id={id}
					previa={previaEliminar(visao, id)}
				/>
			</>
		),
		rotulo: "Eliminar",
		cor: "vermelho",
		comando: { tipo: "ELIMINAR_JOGADOR", jogador: id },
		versao: visao.versao,
	};
}

/** INA-04: na partida, o saldo sai do jogo junto com o jogador. */
function pedidoDeRemover(
	visao: VisaoJogador,
	{ id, apelido }: Jogador,
): Pedido {
	const jogando = naPartida(visao, id);
	return {
		titulo: `Remover ${apelido} da sala?`,
		resumo: jogando ? (
			<>
				<p>
					{apelido} perde o assento, e o saldo de{" "}
					<Valor>{jogando.lugar.saldo}</Valor> sai do jogo.
				</p>
				<DepoisDaSaida
					visao={visao}
					mesa={jogando.mesa}
					id={id}
					previa={previaRemover(visao, id)}
				/>
			</>
		) : (
			<p>
				{apelido} perde o assento. No lobby, dá para entrar de novo pelo link.
			</p>
		),
		rotulo: "Remover",
		cor: "vermelho",
		comando: { tipo: "REMOVER_JOGADOR", jogador: id },
		versao: visao.versao,
	};
}

/** SALA-16: na partida, o saldo de quem sai fica fora do jogo, como na INA-04. */
export function pedidoDeSairDaSala(visao: VisaoJogador): Pedido {
	const { eu, idLider, jogadores, fase, versao } = visao;
	const jogando = eu === null ? null : naPartida(visao, eu);
	return {
		titulo: "Sair da sala?",
		resumo: (
			<>
				<p>
					Você perde o assento
					{jogando && (
						<>
							, e o seu saldo de <Valor>{jogando.lugar.saldo}</Valor> sai do
							jogo
						</>
					)}
					.{" "}
					{fase === "LOBBY"
						? "Enquanto o jogo não começar, dá para voltar pelo link."
						: "Só dá para voltar pelo link quando a sala estiver no lobby."}
				</p>
				{eu === idLider && jogadores.length > 1 && (
					<p>A liderança passa para outro jogador conectado.</p>
				)}
				{jogando && (
					<DepoisDaSaida
						visao={visao}
						mesa={jogando.mesa}
						id={jogando.lugar.id}
						previa={previaRemover(visao, jogando.lugar.id)}
					/>
				)}
			</>
		),
		rotulo: "Sair da sala",
		cor: "vermelho",
		comando: { tipo: "SAIR_DA_SALA" },
		versao,
	};
}

/** O que muda para os outros quando alguém deixa a rodada (APO-09). */
function DepoisDaSaida({
	visao,
	mesa,
	id,
	previa: { saldos, vencedor },
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	id: IdJogador;
	previa: PreviaDaSaida;
}) {
	const quemVence =
		vencedor === visao.eu
			? "Você"
			: visao.jogadores.find((jogador) => jogador.id === vencedor)?.apelido;
	return quemVence === undefined ? (
		<>
			<p>
				O que já está no pote continua lá, e os outros saldos não mudam
				{/* Sem ele, os votos que faltavam podem estar completos (INA-02). */}
				{mesa.votacao !== null && mesa.votacao.alvo !== id
					? ", a não ser que a saída decida a votação aberta."
					: "."}
			</p>
			{id !== visao.eu && <SemContarAsCompras visao={visao} />}
		</>
	) : (
		<>
			<p>
				{quemVence} fica só na rodada e leva o pote de{" "}
				<Valor>{mesa.pote}</Valor>.
			</p>
			{/* CONF-03: só quem comprou sabe, e uma sabotagem é segredo. */}
			{vencedor === visao.eu &&
				mesa.comprasReveladas === null &&
				compreiUm(visao, mesa, "BONUS_VITORIA") && (
					<p>O seu bônus de vitória já está na conta, se ninguém o sabotou.</p>
				)}
			<Depois visao={visao} mesa={mesa} saldos={saldos} menos={[id]} />
		</>
	);
}
