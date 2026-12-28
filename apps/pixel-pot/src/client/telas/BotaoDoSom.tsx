import { Botao } from "../pecas/Botao.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { ligarSom, useSom } from "../som/tocar.ts";

/** Liga e desliga os sons neste aparelho. */
export function BotaoDoSom() {
	const { ligado } = useSom();
	return (
		<Botao
			cor="cinza"
			aria-label="Som"
			aria-pressed={ligado}
			onClick={() => ligarSom(!ligado)}
			className="botao-icone flex min-w-11 items-center justify-center"
		>
			<Sprite
				nome={ligado ? "som-ligado" : "som-desligado"}
				className="sombra"
			/>
		</Botao>
	);
}
