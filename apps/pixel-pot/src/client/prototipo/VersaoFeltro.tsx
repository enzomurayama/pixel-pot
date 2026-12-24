import { useState } from "react";
import { type Assento, dinheiro, pote } from "./dados.ts";
import { Acoes, Caixa, LinhaJogador, Numero, SetaVez } from "./Kit.tsx";
import { Coroa, Medalhao, Pilha } from "./Sprites.tsx";

/**
 * Versão Feltro: a mesa vista de cima, sem a roda de assentos. Os outros são
 * medalhões na borda de cima do feltro, com o saldo embaixo; tocar num deles
 * mostra os detalhes. Você fica na borda de baixo, com as ações logo abaixo.
 */
export function VersaoFeltro({ lista }: { lista: Assento[] }) {
	const [eu, ...outros] = lista;
	const [aberto, setAberto] = useState<string | null>(null);
	if (!eu) return null;
	const escolhido = outros.find((a) => a.apelido === aberto);

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-3">
			<div
				className="pp-fundo-feltro relative flex flex-1 flex-col justify-between gap-4 p-4 md:p-8"
				style={{
					boxShadow:
						"inset 0 0 0 calc(var(--u) * 4) var(--color-mesa), inset 0 0 0 calc(var(--u) * 5) var(--color-mesa-escura), 0 0 0 var(--u) var(--color-escuro), 0 0 0 calc(var(--u) * 4) var(--color-madeira), 0 0 0 calc(var(--u) * 5) var(--color-ouro-escuro), 0 0 0 calc(var(--u) * 6) var(--color-escuro)",
					margin: "calc(var(--u) * 6)",
				}}
			>
				<ol
					aria-label="Outros jogadores"
					className="flex flex-wrap justify-center gap-x-2 gap-y-3"
				>
					{outros.map((a) => (
						<li key={a.apelido} className="relative">
							<button
								type="button"
								aria-expanded={aberto === a.apelido}
								onClick={() =>
									setAberto(aberto === a.apelido ? null : a.apelido)
								}
								className={`flex w-20 flex-col items-center md:w-24 ${a.situacao !== "jogando" ? "opacity-60" : ""}`}
							>
								<span className="h-5">{a.vez && <SetaVez />}</span>
								<Medalhao apelido={a.apelido} cor={a.cor} destaque={a.vez} />
								<span className="w-full truncate text-detalhe">
									{a.apelido}
								</span>
								<span className="text-detalhe text-ouro">
									{a.situacao === "eliminado" ? "✕" : dinheiro(a.saldo)}
								</span>
							</button>
						</li>
					))}
				</ol>

				{escolhido && (
					<Caixa className="mx-auto w-full max-w-sm p-3">
						<ul>
							<LinhaJogador assento={escolhido} />
						</ul>
					</Caixa>
				)}

				<div className="flex flex-col items-center gap-2">
					<div className="flex items-end gap-1">
						<Pilha cores={["vermelho", "vermelho", "azul"]} />
						<Pilha cores={["azul", "verde", "ouro", "ouro", "vermelho"]} />
						<Pilha cores={["verde", "neutro"]} />
					</div>
					<Numero rotulo="pote" valor={dinheiro(pote(lista))} />
				</div>

				<Caixa
					tipo="clara"
					className="mx-auto flex w-full max-w-xl flex-wrap items-center gap-3 p-3 md:p-4"
				>
					<span className="flex flex-col items-center">
						<span className="h-5">{eu.vez && <SetaVez />}</span>
						<Medalhao apelido={eu.apelido} cor={eu.cor} destaque={eu.vez} />
					</span>
					<span className="flex min-w-[12rem] flex-1 flex-col">
						<span className="flex items-center gap-2 break-words font-titulo text-titulo">
							{eu.apelido}
							{eu.lider && <Coroa />}
						</span>
						<span className="text-texto-suave">
							{eu.vez ? "sua vez" : "esperando a sua vez"}
						</span>
					</span>
					<Numero rotulo="saldo" valor={dinheiro(eu.saldo)} />
					<Numero
						rotulo="aposta"
						valor={dinheiro(eu.aposta)}
						cor="text-texto"
						className="hidden sm:flex"
					/>
				</Caixa>
			</div>

			<div className="mx-auto w-full max-w-3xl">
				<Acoes
					lista={lista}
					moldura={false}
					colunas="grid-cols-2 md:grid-cols-4"
				/>
			</div>
		</div>
	);
}
