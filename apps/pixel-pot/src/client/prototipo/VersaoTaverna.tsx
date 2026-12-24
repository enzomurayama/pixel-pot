import { type Assento, dinheiro, pote } from "./dados.ts";
import { Acoes, Moldura, Numero, SetaVez } from "./Kit.tsx";
import { Coroa, Medalhao, Pilha } from "./Sprites.tsx";

/**
 * Versão Taverna: molduras douradas sobre madeira escura. Os outros
 * jogadores são cartazes numa fileira que rola de lado (em telas largas,
 * uma grade); você fica na moldura maior, com as ações.
 */
export function VersaoTaverna({ lista }: { lista: Assento[] }) {
	const [eu, ...outros] = lista;
	if (!eu) return null;

	return (
		<div className="mx-auto grid w-full max-w-7xl flex-1 content-start gap-4 lg:grid-cols-[1fr_28rem] lg:items-start">
			<Moldura
				brasao
				className="mt-8 flex items-center gap-4 justify-self-center px-6 pt-4 pb-3 lg:col-start-1"
			>
				<Pilha cores={["vermelho", "azul", "vermelho"]} />
				<div className="flex flex-col items-center">
					<h2 className="font-titulo text-titulo leading-none text-ouro">
						Pote
					</h2>
					<span className="font-numero text-numero leading-none text-texto">
						{dinheiro(pote(lista))}
					</span>
					<span className="text-detalhe text-texto-suave">
						rodada 3 · ante {dinheiro(10)}
					</span>
				</div>
				<Pilha cores={["verde", "ouro", "ouro", "verde"]} />
			</Moldura>

			<Moldura
				brasao
				className="mt-8 flex flex-col gap-4 p-5 lg:col-start-2 lg:row-span-2 lg:row-start-1"
			>
				<div className="flex items-center gap-3">
					<Medalhao apelido={eu.apelido} cor={eu.cor} destaque={eu.vez} />
					<h2 className="min-w-0 flex-1 break-words font-titulo text-titulo text-ouro">
						{eu.vez ? "Sua vez" : eu.apelido}
					</h2>
					{eu.lider && <Coroa />}
				</div>
				<div className="grid grid-cols-2 gap-3">
					<Numero rotulo="seu saldo" valor={dinheiro(eu.saldo)} />
					<Numero
						rotulo="sua aposta"
						valor={dinheiro(eu.aposta)}
						cor="text-texto"
					/>
				</div>
				<Acoes lista={lista} moldura />
			</Moldura>

			<section
				aria-label="Na mesa"
				className="flex min-w-0 flex-col gap-1 lg:col-start-1"
			>
				<h2 className="font-titulo text-titulo text-ouro-claro">Na mesa</h2>
				<ol className="pp-trilho -mx-3 flex gap-2 overflow-x-auto px-3 pt-6 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 xl:grid-cols-4">
					{outros.map((a) => (
						<Cartaz key={a.apelido} assento={a} />
					))}
				</ol>
			</section>
		</div>
	);
}

/** Um cartaz de papel por jogador, com o apelido, o saldo e a aposta. */
function Cartaz({ assento }: { assento: Assento }) {
	const eliminado = assento.situacao === "eliminado";
	return (
		<li
			className={`pp-cartaz flex w-36 shrink-0 flex-col items-center gap-1 px-2 pt-3 pb-2 text-center md:w-auto ${assento.situacao === "saiu" ? "opacity-60" : ""}`}
		>
			{assento.vez && (
				<span className="absolute -top-7">
					<SetaVez />
				</span>
			)}
			<Medalhao
				apelido={assento.apelido}
				cor={assento.cor}
				destaque={assento.vez}
			/>
			<span className="flex w-full items-center justify-center gap-1 break-words leading-tight">
				{assento.apelido}
				{assento.lider && <Coroa />}
			</span>
			{eliminado ? (
				<span className="w-full bg-vermelho-escuro text-texto">
					✕ eliminado
				</span>
			) : (
				<>
					<span className="font-numero text-titulo leading-none">
						{dinheiro(assento.saldo)}
					</span>
					<span className="text-detalhe">
						{assento.situacao === "saiu"
							? "saiu da rodada"
							: assento.aposta > 0
								? `aposta ${dinheiro(assento.aposta)}`
								: "sem aposta"}
					</span>
				</>
			)}
		</li>
	);
}
