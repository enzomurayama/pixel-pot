import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { dinheiro } from "../dinheiro.ts";
import { Medalhao } from "../pecas/Medalhao.tsx";
import { Painel } from "../pecas/Painel.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { Fundo } from "./Fundo.tsx";

/**
 * A partida numa lista simples, até a mesa da E-49: a ordem sorteada, em que
 * todos se sentam (ORD-01), e o saldo de cada um.
 */
export function Partida({
	visao,
	mesa,
	reconectando,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	reconectando: boolean;
}) {
	return (
		<Fundo>
			<div className="m-auto flex w-full max-w-md flex-col gap-3">
				<Painel titulo={`Rodada ${mesa.rodada}`}>
					<ol aria-label="Ordem da mesa" className="flex flex-col gap-3">
						{mesa.lugares.map(({ id, saldo }) => {
							const jogador = visao.jogadores.find((j) => j.id === id);
							return (
								jogador && (
									<li key={id} className="flex items-center gap-2 leading-none">
										<Medalhao
											apelido={jogador.apelido}
											cor={jogador.cor}
											className="sombra"
										/>
										<span className="min-w-0 flex-1 truncate">
											{jogador.apelido}
											{id === visao.eu && (
												<span className="text-legenda text-marfim-sombra">
													{" "}
													você
												</span>
											)}
										</span>
										<span className="flex items-center gap-1 text-ouro-claro tabular-nums">
											<Sprite
												nome="bolsa-saldo"
												caixa={10}
												rotulo="saldo"
												className="sombra"
											/>
											{dinheiro(saldo)}
										</span>
									</li>
								)
							);
						})}
					</ol>
				</Painel>
				<span role="status" className="flex justify-center">
					{reconectando && (
						<Placa cor="cinza" pequena>
							Reconectando…
						</Placa>
					)}
				</span>
			</div>
		</Fundo>
	);
}
