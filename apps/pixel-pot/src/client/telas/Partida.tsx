import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { Mesa } from "../mesa/Mesa.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { Fundo } from "./Fundo.tsx";

/** A partida: a mesa e, no rodapé, as ações de quem olha. */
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
		<Fundo semRolagem>
			<h1 className="sr-only">Rodada {mesa.rodada}</h1>
			<Mesa visao={visao} mesa={mesa}>
				<div className="relative">
					<LugarDasAcoes />
					<span
						role="status"
						className="absolute inset-0 flex items-center justify-center"
					>
						{reconectando && (
							<Placa cor="cinza" pequena>
								Reconectando…
							</Placa>
						)}
					</span>
				</div>
			</Mesa>
		</Fundo>
	);
}

/** O espaço dos 4 botões das ações, que chegam na E-15. */
function LugarDasAcoes() {
	return (
		<div
			aria-hidden
			className="invisible grid grid-cols-2 gap-3 md:grid-cols-4 deitado:grid-cols-2"
		>
			{["passar", "cobrir", "aumentar", "sair"].map((acao) => (
				<span key={acao} className="botao leading-none">
					{acao}
				</span>
			))}
		</div>
	);
}
