import { Pilha } from "./Pilha.tsx";
import { type CorDeJogador, u } from "./Sprite.tsx";

/*
 * As medidas em pixels da arte: quantas fichas tem a pilha mais alta e a mais
 * baixa; o passo de uma pilha para a seguinte; quanto a fileira de trás sobe; e
 * o desenho da ficha, com a margem dele no bloco de 16.
 */
const TAMANHOS = {
	normal: { maior: 7, menor: 2, passo: 9, recuo: 6, largura: 16, margem: 0 },
	pequena: { maior: 3, menor: 1, passo: 7, recuo: 3, largura: 12, margem: 2 },
};

/**
 * Uma pilha por jogador, da cor dele, com a altura pelo valor. Elas alternam
 * entre a fileira de trás e a da frente, para 10 caberem sem ficar largo. A
 * margem transparente das fichas, com o `contain`, não conta na largura. Onde
 * não cabem, quem as contém as junta mais, com `--junta` (mesa/aperto.ts).
 */
export function Pilhas({
	pilhas,
	pequenas = false,
}: {
	pilhas: readonly { id: string; cor: CorDeJogador; valor: number }[];
	pequenas?: boolean;
}) {
	const { maior, menor, passo, recuo, largura, margem } =
		TAMANHOS[pequenas ? "pequena" : "normal"];
	const comValor = pilhas.filter(({ valor }) => valor > 0);
	if (comValor.length === 0) {
		return null;
	}
	const maiorValor = Math.max(...comValor.map(({ valor }) => valor));
	const lugares = comValor.map(({ id, cor, valor }, i) => ({
		id,
		cor,
		quantas: Math.max(menor, Math.round((valor / maiorValor) * maior)),
		i,
		x: i * passo - margem,
		base: i % 2 === 0 ? recuo : 0,
	}));
	return (
		<span
			aria-hidden
			className="sombra flex shrink-0 items-end contain-layout"
			style={{
				width: `calc(${u((comValor.length - 1) * passo + largura)} - var(--junta, 0px) * ${comValor.length - 1})`,
			}}
		>
			{/* As de trás primeiro, para as da frente ficarem por cima. */}
			{lugares
				.toSorted((a, b) => b.base - a.base)
				.map(({ id, cor, quantas, x, i, base }) => (
					<span
						key={id}
						className="relative block w-0"
						style={{
							left: `calc(${u(x)} - var(--junta, 0px) * ${i})`,
							marginBottom: u(base),
						}}
					>
						<Pilha cor={cor} quantas={quantas} pequena={pequenas} />
					</span>
				))}
		</span>
	);
}
