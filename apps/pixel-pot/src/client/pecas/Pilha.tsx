import { type CorDeJogador, Sprite, u } from "./Sprite.tsx";

/** A ficha grande e a pequena: a espessura e a altura da elipse de cima. */
const FICHAS = {
	normal: { cima: "ficha-cima", lado: "ficha-lado", espessura: 3, elipse: 7 },
	pequena: {
		cima: "ficha-cima-pequena",
		lado: "ficha-lado-pequena",
		espessura: 2,
		elipse: 5,
	},
} as const;

/** O contorno começa nesta linha do bloco de 16×16 das duas fichas. */
const TOPO_DO_DESENHO = 2;

/**
 * Uma pilha de fichas da cor do jogador, montada em passos de pixels da arte:
 * a ficha de cima e, de cima para baixo, o lado de cada uma, que cobre o
 * contorno da que está em cima dela.
 */
export function Pilha({
	cor,
	quantas,
	pequena = false,
	className = "",
}: {
	cor: CorDeJogador;
	quantas: number;
	pequena?: boolean;
	className?: string;
}) {
	const { cima, lado, espessura, elipse } =
		FICHAS[pequena ? "pequena" : "normal"];
	const topo = (ficha: number) =>
		u((quantas - 1 - ficha) * espessura - TOPO_DO_DESENHO);
	return (
		<span
			aria-hidden
			className={`relative block shrink-0 ${className}`}
			style={{ width: u(16), height: u(elipse + espessura * quantas + 2) }}
		>
			<span className="absolute left-0" style={{ top: topo(quantas - 1) }}>
				<Sprite nome={cima} cor={cor} />
			</span>
			{Array.from({ length: quantas }, (_, i) => quantas - 1 - i).map(
				(ficha) => (
					<span
						key={ficha}
						className="absolute left-0"
						style={{ top: topo(ficha) }}
					>
						<Sprite nome={lado} cor={cor} quadro={ficha % 2} />
					</span>
				),
			)}
		</span>
	);
}
