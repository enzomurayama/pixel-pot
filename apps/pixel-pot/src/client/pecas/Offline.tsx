import { Sprite } from "./Sprite.tsx";

/** O jogador está offline (ARQ-09): só o ícone, ou o ícone com a palavra. */
export function Offline({ comTexto = false }: { comTexto?: boolean }) {
	return comTexto ? (
		<span className="flex items-center gap-1 whitespace-nowrap text-legenda">
			<Sprite nome="sem-sinal" caixa={10} className="sombra" />
			offline
		</span>
	) : (
		<Sprite nome="sem-sinal" caixa={10} rotulo="offline" className="sombra" />
	);
}
