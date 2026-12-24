import { type Assento, dinheiro, pote } from "./dados.ts";
import { Acoes, ANEIS, Lugar, Moldura, Placa, Valores } from "./Kit.tsx";
import { Icone, Pote } from "./Sprites.tsx";

/**
 * A mesa vista de cima, na versão Feltro escolhida pelo dono, sempre do
 * tamanho da tela, sem rolagem. Os outros ficam na borda de cima, cada um
 * com o medalhão, o nome, o saldo (bolsa) e a aposta (pilha da cor dele). O
 * pote fica no centro, com uma pilha por jogador que apostou; se a altura
 * não der, as pilhas somem e fica só a placa com o valor. Você fica na
 * borda de baixo, num lugar marcado no feltro, com a placa de quem é a vez.
 */
export function VersaoFeltro({ lista }: { lista: Assento[] }) {
	const [eu, ...outros] = lista;
	if (!eu) return null;
	const daVez = lista.find((a) => a.vez);
	const apostas = lista
		.filter((a) => a.situacao !== "eliminado")
		.map((a) => ({ cor: a.cor, valor: a.aposta }));

	return (
		<div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-1">
			<Moldura
				aneis={ANEIS.mesa}
				raio={12}
				feltro
				espaco={9}
				className="min-h-0 flex-1"
				interior="flex flex-col gap-3"
			>
				<ol
					aria-label="Outros jogadores"
					className="grid grid-cols-2 gap-x-2 md:grid-cols-3 lg:grid-cols-4"
					style={{
						rowGap: "calc(var(--u) * 8)",
						paddingTop: "calc(var(--u) * 6)",
					}}
				>
					{outros.map((a) => (
						<li
							key={a.apelido}
							className={`flex min-w-0 items-center gap-2 ${a.situacao === "saiu" ? "opacity-60" : ""}`}
						>
							<Lugar assento={a} />
							<span className="flex min-w-0 flex-col gap-1">
								<span
									className={`flex min-w-0 items-center gap-1 text-detalhe leading-none md:text-corpo ${a.vez ? "text-ouro-claro" : ""}`}
								>
									{a.lider && <Icone nome="coroa" />}
									<span className="truncate">{a.apelido}</span>
								</span>
								<Valores assento={a} />
							</span>
						</li>
					))}
				</ol>

				<div className="pp-area-pote flex-1 gap-1">
					<div>
						<Placa livre>
							<span className="text-detalhe">pote</span>
							<span className="font-numero text-titulo">
								{dinheiro(pote(lista))}
							</span>
						</Placa>
					</div>
					<div>
						<Pote apostas={apostas} />
					</div>
				</div>

				<Moldura
					aneis={ANEIS.linha}
					raio={4}
					sombra={false}
					className="mx-auto w-full max-w-xl shrink-0"
					titulo={
						<div className="flex w-full items-center justify-between gap-2 px-[calc(var(--u)*5)]">
							<Placa>
								{eu.lider && <Icone nome="coroa" />}
								<span className="max-w-[38vw] truncate">{eu.apelido}</span>
							</Placa>
							{eu.vez ? (
								<Placa cor="vermelho">sua vez</Placa>
							) : (
								daVez && (
									<Placa cor="cinza">
										<span className="max-w-[38vw] truncate">
											vez de {daVez.apelido}
										</span>
									</Placa>
								)
							)}
						</div>
					}
					interior="flex items-center gap-4"
				>
					<Lugar assento={eu} seta={false} />
					<Valores assento={eu} grande />
				</Moldura>
			</Moldura>

			<div className="mx-auto w-full max-w-3xl shrink-0">
				<Acoes lista={lista} />
			</div>
		</div>
	);
}
