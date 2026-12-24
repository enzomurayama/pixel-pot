import { useState } from "react";
import { type Assento, dinheiro, pote } from "./dados.ts";
import { Acoes, ANEIS, Lugar, Moldura, Placa, Valores } from "./Kit.tsx";
import { Coroa, Pote } from "./Sprites.tsx";

/**
 * A mesa vista de cima, na versão Feltro escolhida pelo dono. Os outros
 * ficam na borda de cima, cada um com o saldo (bolsa) e a aposta (fichas);
 * tocar num deles mostra o nome inteiro e a situação. O pote fica no centro,
 * e você fica na borda de baixo, num lugar marcado no feltro, como as áreas
 * impressas de uma mesa de cassino.
 */
export function VersaoFeltro({ lista }: { lista: Assento[] }) {
	const [eu, ...outros] = lista;
	const [aberto, setAberto] = useState<string | null>(null);
	if (!eu) return null;
	const escolhido = outros.find((a) => a.apelido === aberto);

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4">
			<Moldura
				aneis={ANEIS.mesa}
				raio={12}
				feltro
				className="flex-1"
				interior="flex flex-col justify-between gap-6"
			>
				<ol
					aria-label="Outros jogadores"
					className="flex flex-wrap justify-center gap-x-1 gap-y-3 md:gap-x-4"
				>
					{outros.map((a) => (
						<li key={a.apelido}>
							<button
								type="button"
								aria-expanded={aberto === a.apelido}
								onClick={() =>
									setAberto(aberto === a.apelido ? null : a.apelido)
								}
								className={`flex w-[5.5rem] flex-col items-center gap-1 md:w-28 ${a.situacao === "saiu" ? "opacity-60" : ""}`}
							>
								<Lugar assento={a} />
								<span
									className={`w-full truncate text-center text-detalhe ${a.vez ? "text-ouro-claro" : ""}`}
								>
									{a.apelido}
								</span>
								<Valores assento={a} />
							</button>
						</li>
					))}
				</ol>

				{escolhido && <Detalhe assento={escolhido} />}

				<div className="flex flex-col items-center gap-1">
					<Pote />
					<Placa livre>
						<span className="text-detalhe">pote</span>
						<span className="font-numero text-titulo">
							{dinheiro(pote(lista))}
						</span>
					</Placa>
				</div>

				<Moldura
					aneis={ANEIS.linha}
					raio={4}
					sombra={false}
					className="mx-auto w-full max-w-xl"
					titulo={
						<div className="flex w-full items-center justify-between px-[calc(var(--u)*6)]">
							<Placa>
								<span className="max-w-[55vw] truncate">{eu.apelido}</span>
								{eu.lider && <Coroa />}
							</Placa>
							{eu.vez && <Placa cor="vermelho">sua vez</Placa>}
						</div>
					}
					interior="flex items-center gap-4"
				>
					<Lugar assento={eu} seta={false} />
					<Valores assento={eu} grande />
				</Moldura>
			</Moldura>

			<div className="mx-auto w-full max-w-3xl">
				<Acoes lista={lista} />
			</div>
		</div>
	);
}

const SITUACAO = {
	jogando: "jogando",
	saiu: "saiu da rodada",
	eliminado: "eliminado",
} as const;

/** O que se sabe de um jogador: nome inteiro, situação, saldo e aposta. */
function Detalhe({ assento }: { assento: Assento }) {
	return (
		<Moldura
			aneis={ANEIS.linha}
			raio={4}
			sombra={false}
			fundo="var(--color-feltro-sombra)"
			className="mx-auto w-full max-w-sm"
			interior="flex flex-col gap-2"
		>
			<span className="flex items-center gap-2 break-words">
				{assento.apelido}
				{assento.lider && <Coroa />}
			</span>
			<span className="text-detalhe text-texto-suave">
				{assento.vez ? "jogando agora" : SITUACAO[assento.situacao]}
				{assento.lider && " · líder da mesa"}
			</span>
			<Valores assento={assento} grande />
		</Moldura>
	);
}
