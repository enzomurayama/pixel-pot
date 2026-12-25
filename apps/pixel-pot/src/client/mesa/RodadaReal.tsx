import {
	type IdJogador,
	type Jogador,
	previaAnularRodada,
	previaDeclararVencedores,
	type SaldoDaLiquidacao,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import { useState } from "react";
import { dinheiro } from "../dinheiro.ts";
import { Botao } from "../pecas/Botao.tsx";
import { Confirmacao, type Pedido } from "../telas/Confirmacao.tsx";
import { BotaoDoJogador } from "./BotaoDoJogador.tsx";
import { Depois } from "./Depois.tsx";
import { BotaoDasCompras, EfeitosEmLista } from "./Efeitos.tsx";
import { Espera } from "./Espera.tsx";
import { Valor } from "./pedidos.tsx";
import { jogadorDe, nomes } from "./resultado.ts";

type Props = { visao: VisaoJogador; mesa: VisaoMesa; bloqueado: boolean };

/** O modal aberto: a declaração se ajusta antes de confirmar. */
type Aberto =
	| { tipo: "pedido"; pedido: Pedido }
	| { tipo: "declarar"; visao: VisaoJogador; mesa: VisaoMesa };

/**
 * O rodapé em volta da rodada real, com o baralho (VEN-01): os controles do
 * líder, que valem também se ele saiu ou foi eliminado (LID-01), e para os
 * outros o que a mesa espera.
 */
export function RodadaReal({ visao, mesa, bloqueado }: Props) {
	const [aberto, setAberto] = useState<Aberto | null>(null);
	const fechar = () => setAberto(null);
	const pedir = (pedido: Pedido) => setAberto({ tipo: "pedido", pedido });
	const esperando = visao.fase === "AGUARDANDO_RODADA_REAL";
	const lider = visao.jogadores.find(({ id }) => id === visao.idLider);
	const reveladas = mesa.comprasReveladas ?? [];
	const compras = reveladas.length > 0 && (
		<BotaoDasCompras visao={visao} mesa={mesa} reveladas={reveladas} />
	);
	const iniciar = (
		<Botao cor="verde" onClick={() => pedir(pedidoDeIniciar(visao, mesa))}>
			Iniciar rodada real
		</Botao>
	);

	return (
		<>
			{visao.eu !== visao.idLider ? (
				<Espera titulo={esperando ? "Apostas fechadas" : "Rodada real"} emLinha>
					<p>
						{esperando
							? `Esperando ${lider?.apelido} iniciar a rodada real`
							: `Joguem com as cartas: ${lider?.apelido} declara quem venceu`}
					</p>
					{compras}
				</Espera>
			) : esperando ? (
				// Com o botão das compras, a placa apertaria a mesa no celular.
				compras ? (
					<div className="m-auto flex flex-wrap justify-center gap-3">
						{compras}
						{iniciar}
					</div>
				) : (
					<Espera titulo="Apostas fechadas" emLinha>
						{iniciar}
					</Espera>
				)
			) : (
				<div
					className={
						compras
							? "grid grid-cols-2 gap-3 *:first:col-span-2 md:grid-cols-3 md:*:first:col-span-1 deitado:grid-cols-1 deitado:*:first:col-span-1"
							: "grid gap-3 md:grid-cols-2 deitado:grid-cols-1"
					}
				>
					<Botao
						cor="verde"
						onClick={() => setAberto({ tipo: "declarar", visao, mesa })}
					>
						Declarar vencedor
					</Botao>
					{compras}
					<Botao
						cor="vermelho"
						onClick={() => pedir(pedidoDeAnular(visao, mesa))}
					>
						Anular rodada
					</Botao>
				</div>
			)}
			{aberto?.tipo === "pedido" && (
				<Confirmacao
					pedido={aberto.pedido}
					bloqueado={bloqueado}
					aoFechar={fechar}
				/>
			)}
			{aberto?.tipo === "declarar" && (
				<Declarar
					visao={aberto.visao}
					mesa={aberto.mesa}
					bloqueado={bloqueado}
					aoFechar={fechar}
				/>
			)}
		</>
	);
}

/** Quem ainda está na rodada, na ordem de ação: só eles vencem (VEN-03). */
function naRodada(mesa: VisaoMesa): IdJogador[] {
	return mesa.ordem.filter((id) =>
		mesa.lugares.some((lugar) => lugar.id === id && lugar.situacao === "ATIVO"),
	);
}

function pedidoDeIniciar(visao: VisaoJogador, mesa: VisaoMesa): Pedido {
	return {
		titulo: "Iniciar a rodada real?",
		resumo: (
			<>
				<p>
					{nomes(visao, mesa, naRodada(mesa))} jogam com as cartas pelo pote de{" "}
					<Valor>{mesa.pote}</Valor>.
				</p>
				{mesa.efeitosACumprir.length > 0 && (
					<>
						<p>Confira se já cumpriram, nesta ordem:</p>
						<EfeitosEmLista visao={visao} mesa={mesa} />
					</>
				)}
				<p>Nenhum saldo muda agora.</p>
			</>
		),
		rotulo: "Iniciar",
		cor: "verde",
		comando: { tipo: "INICIAR_RODADA_REAL" },
		versao: visao.versao,
	};
}

function pedidoDeAnular(visao: VisaoJogador, mesa: VisaoMesa): Pedido {
	return {
		titulo: "Anular a rodada?",
		resumo: (
			<>
				<p>Cada um recebe de volta o que pôs no pote.</p>
				<Depois visao={visao} mesa={mesa} saldos={previaAnularRodada(visao)} />
			</>
		),
		rotulo: "Anular",
		cor: "vermelho",
		comando: { tipo: "ANULAR_RODADA" },
		versao: visao.versao,
	};
}

/**
 * VEN-02 e VEN-04: o líder marca quem venceu, um ou vários, e cada botão passa
 * a mostrar o saldo com que o jogador fica depois da liquidação.
 */
function Declarar({
	visao,
	mesa,
	bloqueado,
	aoFechar,
}: Props & { aoFechar: () => void }) {
	const [marcados, setMarcados] = useState<readonly IdJogador[]>([]);
	const alternar = (id: IdJogador) =>
		setMarcados((antes) =>
			antes.includes(id)
				? antes.filter((outro) => outro !== id)
				: [...antes, id],
		);
	const candidatos = naRodada(mesa);
	const vencedores = candidatos.filter((id) => marcados.includes(id));
	const empate = vencedores.length > 1;
	const saldos = previaDeclararVencedores(visao, vencedores);

	return (
		<Confirmacao
			pedido={{
				titulo: "Quem venceu?",
				resumo:
					vencedores.length === 0 ? (
						<p>Se empatou, marque todos os vencedores.</p>
					) : (
						<>
							<p>
								{empate
									? `Empate: ${nomes(visao, mesa, vencedores)} dividem ${dinheiro(mesa.pote)}.`
									: `O pote de ${dinheiro(mesa.pote)} vai para ${nomes(visao, mesa, vencedores)}.`}
							</p>
							{/* Quem saiu da rodada não está nos botões. */}
							<Depois
								visao={visao}
								mesa={mesa}
								saldos={saldos}
								menos={candidatos}
							/>
						</>
					),
				rotulo: "Declarar",
				cor: "verde",
				comando: { tipo: "DECLARAR_VENCEDORES", vencedores },
				versao: visao.versao,
			}}
			bloqueado={bloqueado || vencedores.length === 0}
			aoFechar={aoFechar}
		>
			<div className="grid grid-cols-2 gap-x-2 deitado:grid-cols-3">
				{candidatos.map((id) => (
					<Candidato
						key={id}
						jogador={jogadorDe(visao, mesa, id)}
						marcado={marcados.includes(id)}
						depois={saldos.find((saldo) => saldo.id === id)}
						aoTocar={() => alternar(id)}
					/>
				))}
			</div>
		</Confirmacao>
	);
}

/** Um jogador que pode ter vencido e, com alguém marcado, o saldo depois. */
function Candidato({
	jogador,
	marcado,
	depois,
	aoTocar,
}: {
	jogador: Jogador | undefined;
	marcado: boolean;
	depois: SaldoDaLiquidacao | undefined;
	aoTocar: () => void;
}) {
	if (jogador === undefined) {
		return null;
	}
	return (
		<BotaoDoJogador
			jogador={jogador}
			eliminado={depois?.eliminado ?? false}
			cor={marcado ? "verde" : "cinza"}
			aria-pressed={marcado}
			onClick={aoTocar}
		>
			{depois && (
				<span className="tabular-nums">
					<span className="sr-only">fica com </span>
					{dinheiro(depois.saldo)}
				</span>
			)}
		</BotaoDoJogador>
	);
}
