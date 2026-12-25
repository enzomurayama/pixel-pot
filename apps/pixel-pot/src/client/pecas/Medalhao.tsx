import type { CorFicha } from "@pixel-pot/engine";
import { quadroDaInicial } from "./letras.ts";
import { Sprite, u } from "./Sprite.tsx";

/**
 * O medalhão de um jogador: a ficha dele vista de cima, com a inicial do
 * apelido. Na vez dele, o aro de ouro; eliminado, a ficha cinza e lisa. É
 * enfeite para o leitor de tela: o apelido vem sempre ao lado.
 */
export function Medalhao({
	apelido,
	cor,
	vez = false,
	eliminado = false,
	pequeno = false,
	className = "",
}: {
	apelido: string;
	cor: CorFicha;
	vez?: boolean;
	eliminado?: boolean;
	pequeno?: boolean;
	className?: string;
}) {
	const lado = pequeno ? 16 : 20;
	// A letra tem um bloco de 16×16, no meio do medalhão. A ficha tem lado par,
	// e a letra, ímpar: o meio pixel da arte a mais as deixa no mesmo centro, e o
	// Sprite a encaixa nos pixels do aparelho.
	const borda = u((lado - 16) / 2 + 0.5);
	return (
		<span
			aria-hidden
			data-cor={cor}
			className={`relative block shrink-0 ${className}`}
		>
			<Sprite
				nome={pequeno ? "medalhao-pequeno" : "medalhao"}
				cor={eliminado ? "eliminado" : cor}
				caixa={lado}
			/>
			{vez && (
				<span className="absolute top-0 left-0">
					<Sprite
						nome={pequeno ? "medalhao-pequeno-aro" : "medalhao-aro"}
						caixa={lado}
					/>
				</span>
			)}
			<span className="absolute" style={{ top: borda, left: borda }}>
				<Sprite
					nome="letras"
					cor={eliminado ? "eliminado" : "normal"}
					quadro={quadroDaInicial(apelido)}
				/>
			</span>
		</span>
	);
}
