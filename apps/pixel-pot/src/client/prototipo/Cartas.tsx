import { APRIMORAMENTOS, dinheiro } from "./dados.ts";
import { ANEIS, Moldura, Placa } from "./Kit.tsx";
import { Icone } from "./Sprites.tsx";

/**
 * Amostra das cartas do catálogo (não é o lobby: o catálogo aparece na
 * configuração do líder e na fase de compras). Cada aprimoramento tem o seu
 * ícone, do mesmo tamanho dos outros ícones, num papel claro e neutro. O
 * preço mostra o múltiplo do mínimo e o valor (PERS-12).
 */
export function Cartas() {
	return (
		<div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col items-center gap-4">
			<Placa>Catálogo · amostra</Placa>
			<div className="grid w-full gap-3 md:grid-cols-2">
				{APRIMORAMENTOS.map((a) => (
					<Moldura
						key={a.nome}
						aneis={ANEIS.carta}
						raio={2}
						fundo="var(--color-papel)"
						interior="flex flex-col gap-2 text-contorno"
					>
						<span className="flex items-center gap-2 leading-none">
							<Icone nome={a.icone} />
							<span className="flex-1 font-titulo text-corpo text-vermelho-sombra">
								{a.nome}
							</span>
							<Icone nome="moeda" />
							<span className="text-corpo">
								{String(a.preco / 10).replace(".", ",")}x = {dinheiro(a.preco)}
							</span>
						</span>
						<p className="text-detalhe">{a.descricao}</p>
					</Moldura>
				))}
			</div>
		</div>
	);
}
