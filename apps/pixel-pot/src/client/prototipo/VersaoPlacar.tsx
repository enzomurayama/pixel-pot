import { useState } from "react";
import { type Assento, dinheiro, maiorAposta, pote } from "./dados.ts";
import {
	Acoes,
	Botao,
	Caixa,
	GavetaMesa,
	LinhaJogador,
	Numero,
} from "./Kit.tsx";
import { Coroa, Medalhao, Pilha } from "./Sprites.tsx";

/**
 * Versão Placar: um painel de números grandes, à moda de um placar de
 * cassino. Você é o bloco maior; a mesa abre numa gaveta no celular e no
 * tablet, e fica à vista na lateral do notebook.
 */
export function VersaoPlacar({ lista }: { lista: Assento[] }) {
	const [gaveta, setGaveta] = useState(false);
	const eu = lista[0];
	const daVez = lista.find((a) => a.vez);
	const maior = maiorAposta(lista);
	if (!eu) return null;

	return (
		<div className="mx-auto grid w-full max-w-7xl flex-1 content-start gap-3 md:grid-cols-[minmax(0,20rem)_1fr] lg:grid-cols-[20rem_1fr_22rem]">
			<aside aria-label="Rodada" className="flex flex-col gap-1">
				<Caixa className="flex items-center justify-between gap-3 px-4 py-2">
					<span className="font-titulo text-titulo text-texto">Rodada 3</span>
					<span className="text-texto-suave">ante {dinheiro(10)}</span>
				</Caixa>
				<div className="grid grid-cols-2 gap-x-2 md:grid-cols-1">
					<Caixa className="flex items-center justify-center gap-3 p-3">
						<span className="hidden sm:block">
							<Pilha cores={["vermelho", "azul", "ouro", "vermelho"]} />
						</span>
						<Numero rotulo="pote" valor={dinheiro(pote(lista))} />
					</Caixa>
					<Caixa className="flex items-center justify-center p-3">
						<Numero
							rotulo="maior aposta"
							valor={dinheiro(maior)}
							cor="text-vermelho"
						/>
					</Caixa>
				</div>
				<Botao
					cor="neutro"
					className="lg:hidden"
					onClick={() => setGaveta(true)}
				>
					Ver a mesa ({lista.length})
					{daVez && !daVez.voce && ` · vez de ${daVez.apelido}`}
				</Botao>
			</aside>

			<section
				aria-label="Você"
				className="pp-feltro-tablet flex flex-col gap-3 self-start md:p-6"
			>
				<Caixa tipo="clara" className="flex flex-col gap-3 p-4 md:p-6">
					<div className="flex items-center gap-3">
						<Medalhao apelido={eu.apelido} cor={eu.cor} destaque={eu.vez} />
						<span className="min-w-0 flex-1 break-words font-titulo text-titulo">
							{eu.apelido}
						</span>
						{eu.lider && <Coroa />}
						{eu.vez && (
							<span className="bg-ouro px-2 text-escuro">sua vez</span>
						)}
					</div>
					<div className="grid grid-cols-2 gap-2">
						<Caixa className="p-3">
							<Numero rotulo="seu saldo" valor={dinheiro(eu.saldo)} />
						</Caixa>
						<Caixa className="p-3">
							<Numero
								rotulo="sua aposta"
								valor={dinheiro(eu.aposta)}
								cor="text-azul"
							/>
						</Caixa>
					</div>
				</Caixa>
				<Acoes lista={lista} moldura={false} colunas="grid-cols-2" />
			</section>

			<aside aria-label="A mesa" className="hidden lg:block">
				<Caixa className="flex flex-col gap-3 p-4">
					<h2 className="font-titulo text-titulo text-ouro">A mesa</h2>
					<ol className="flex flex-col gap-3">
						{lista.map((a) => (
							<LinhaJogador key={a.apelido} assento={a} />
						))}
					</ol>
				</Caixa>
			</aside>

			<GavetaMesa
				lista={lista}
				aberta={gaveta}
				aoFechar={() => setGaveta(false)}
				moldura={false}
			/>
		</div>
	);
}
