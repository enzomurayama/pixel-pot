import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { useState } from "react";
import { ListaDeCompras, PagosPelosEfeitos } from "../mesa/Efeitos.tsx";
import { Espera } from "../mesa/Espera.tsx";
import { BotaoDoHistorico } from "../mesa/Historico.tsx";
import { ListaDeSaldos } from "../mesa/ListaDeSaldos.tsx";
import { Valor } from "../mesa/pedidos.tsx";
import { comoAcabou, frase, jogadorDe, nomes } from "../mesa/resultado.ts";
import { Vitoria } from "../mesa/Vitoria.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Medalhao } from "../pecas/Medalhao.tsx";
import { Painel } from "../pecas/Painel.tsx";
import { Particulas } from "../pecas/Particulas.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { Canto } from "./Canto.tsx";
import { Confirmacao, type Pedido } from "./Confirmacao.tsx";
import { Fundo } from "./Fundo.tsx";

/**
 * O fim da partida: quem venceu (ELI-01), que pode ser mais de um (ELI-08), o
 * saldo com que cada um terminou e a volta ao lobby, para uma nova partida, que
 * é do líder (SALA-14). Como o lobby, pode rolar.
 */
export function Fim({
	visao,
	mesa,
	reconectando,
	bloqueado,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	reconectando: boolean;
	bloqueado: boolean;
}) {
	const [pedido, setPedido] = useState<Pedido | null>(null);
	const { vencedores, ultimaRodada, lugares } = mesa;
	const lider = visao.jogadores.find(({ id }) => id === visao.idLider);
	const venceu = (id: string) => vencedores.includes(id);
	// Quem venceu vem primeiro, e os outros pelo saldo.
	const placar = lugares.toSorted(
		(a, b) => Number(venceu(b.id)) - Number(venceu(a.id)) || b.saldo - a.saldo,
	);

	return (
		<Fundo>
			<div className="mx-auto flex w-full max-w-md flex-col gap-3 md:my-auto md:gap-6 lg:max-w-none deitado:max-w-none">
				<header className="relative flex min-h-13 flex-wrap items-center justify-center gap-y-3 pr-24 pl-12 md:gap-x-3 md:px-0 deitado:gap-x-3 deitado:px-0">
					<h1 className="texto-contorno text-ouro-claro text-titulo leading-none">
						Fim da partida
					</h1>
					<span role="status">
						{reconectando && (
							<Placa cor="cinza" pequena>
								Reconectando…
							</Placa>
						)}
					</span>
					<BotaoDoHistorico
						visao={visao}
						mesa={mesa}
						className="absolute top-0 left-0"
					/>
					<Canto
						visao={visao}
						bloqueado={bloqueado}
						className="absolute top-0 right-0"
					/>
				</header>

				<div className="grid items-start gap-3 md:gap-6 lg:grid-cols-2 deitado:grid-cols-2 deitado:gap-3">
					<Painel
						titulo={vencedores.length > 1 ? "Vitória compartilhada" : "Vitória"}
					>
						<div className="flex flex-wrap justify-center gap-3">
							{vencedores.map((id) => {
								const jogador = jogadorDe(visao, mesa, id);
								return (
									jogador && (
										<span key={id} className="relative">
											<Medalhao
												apelido={jogador.apelido}
												cor={jogador.cor}
												vez
												className="sombra"
											/>
											<Particulas quantas={12} alcance={34} atraso={200} />
										</span>
									)
								);
							})}
						</div>
						<Vitoria className="texto-contorno text-balance text-center text-ouro-claro text-titulo leading-none">
							{frase(nomes(visao, mesa, vencedores))}{" "}
							{vencedores.length > 1 ? "venceram" : "venceu"} a partida!
						</Vitoria>
						{ultimaRodada && (
							<div className="text-balance text-center">
								<p className="text-legenda text-marfim-sombra">
									Rodada {ultimaRodada.numero}
								</p>
								<p>{comoAcabou(visao, mesa, ultimaRodada)}</p>
								<PagosPelosEfeitos
									visao={visao}
									mesa={mesa}
									pagamentos={ultimaRodada}
								/>
								{ultimaRodada.compras.length > 0 && (
									<ListaDeCompras
										visao={visao}
										mesa={mesa}
										rotulo="Compras da rodada"
										compras={ultimaRodada.compras}
										className="mt-3"
									/>
								)}
							</div>
						)}
					</Painel>
					<div className="flex flex-col gap-3 md:gap-6 deitado:gap-3">
						<Painel titulo="Saldos">
							<ListaDeSaldos
								visao={visao}
								mesa={mesa}
								rotulo="Saldo de cada um no fim"
								linhas={placar.map(({ id, saldo, situacao }) => ({
									id,
									valor: saldo,
									eliminado: situacao === "ELIMINADO",
								}))}
							/>
						</Painel>
						<footer className="flex justify-center">
							{visao.eu === visao.idLider ? (
								<Botao
									cor="verde"
									onClick={() => setPedido(pedidoDeNovaPartida(visao))}
								>
									Voltar ao lobby
								</Botao>
							) : (
								<Espera titulo={`Esperando ${lider?.apelido}`}>
									{lider?.conectado === false
										? `${lider.apelido} está offline`
										: "Quem lidera a sala leva todos de volta ao lobby"}
								</Espera>
							)}
						</footer>
					</div>
				</div>
			</div>
			{pedido !== null && (
				<Confirmacao
					pedido={pedido}
					bloqueado={bloqueado}
					aoFechar={() => setPedido(null)}
				/>
			)}
		</Fundo>
	);
}

function pedidoDeNovaPartida({ configuracao, versao }: VisaoJogador): Pedido {
	return {
		titulo: "Voltar ao lobby?",
		resumo: (
			<>
				<p>
					Todos voltam ao lobby para uma nova partida, com os mesmos jogadores e
					a mesma configuração.
				</p>
				<p>
					Cada um recomeça com <Valor>{configuracao.saldoInicial}</Valor>.
				</p>
			</>
		),
		rotulo: "Ir ao lobby",
		cor: "verde",
		comando: { tipo: "NOVA_PARTIDA" },
		versao,
	};
}
