import type { Configuracao } from "@pixel-pot/engine";
import type { NomeSprite } from "../arte/catalogo.ts";
import { dinheiro } from "../dinheiro.ts";
import { Sprite } from "../pecas/Sprite.tsx";

/** A configuração da sala em três números: no lobby e ao começar o jogo. */
export function Regras({ configuracao }: { configuracao: Configuracao }) {
	const { saldoInicial, valorMinimo, tempoTurno } = configuracao;
	const regras = [
		{
			icone: "bolsa-saldo",
			rotulo: "saldo inicial",
			valor: dinheiro(saldoInicial),
		},
		{ icone: "moeda", rotulo: "valor mínimo", valor: dinheiro(valorMinimo) },
		{ icone: "ampulheta", rotulo: "por turno", valor: `${tempoTurno} s` },
	] as const satisfies { icone: NomeSprite; rotulo: string; valor: string }[];
	return (
		<dl className="grid grid-cols-[repeat(3,auto)] justify-around gap-2 text-center leading-none">
			{regras.map(({ icone, rotulo, valor }) => (
				<div key={rotulo} className="flex flex-col-reverse items-center gap-1">
					<dt className="whitespace-nowrap text-legenda text-marfim-sombra">
						{rotulo}
					</dt>
					<dd className="flex items-center gap-1 text-ouro-claro tabular-nums">
						<Sprite nome={icone} caixa={10} className="sombra" />
						{valor}
					</dd>
				</div>
			))}
		</dl>
	);
}
