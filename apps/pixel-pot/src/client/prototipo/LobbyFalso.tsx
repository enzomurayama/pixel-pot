import type { ReactNode } from "react";
import { APRIMORAMENTOS, type Assento, dinheiro } from "./dados.ts";
import { ANEIS, Botao, Moldura, Placa } from "./Kit.tsx";
import {
	Ampulheta,
	Coroa,
	IconeAposta,
	IconeSaldo,
	Medalhao,
	Moeda,
	Naipe,
	Pote,
} from "./Sprites.tsx";

/**
 * O lobby feito das mesmas peças da mesa: cada bloco é uma mesinha de mogno
 * com filete de ouro e feltro, com o título numa placa; o catálogo vem em
 * cartas de baralho. Uma coluna no celular, duas no tablet e três no
 * notebook.
 */
export function LobbyFalso({ lista }: { lista: Assento[] }) {
	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
			<header className="flex items-end justify-center gap-3">
				<Pote />
				<h1 className="pp-texto-contorno font-titulo text-numero leading-none text-ouro-claro">
					Pixel Pot
				</h1>
			</header>

			<div className="grid items-start gap-x-6 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
				<div className="flex flex-col gap-4">
					<Painel titulo="Convite">
						<Moldura
							aneis={ANEIS.carta}
							raio={2}
							fundo="var(--color-marfim)"
							interior="flex flex-col gap-1 text-contorno"
						>
							<span className="text-detalhe">Mande o link para o grupo</span>
							<span className="break-all text-detalhe text-vermelho-sombra">
								pixel-pot.enzomurayama.workers.dev/s/LKKhbKY59J2zqfg3sLQJlg
							</span>
						</Moldura>
						<Botao>Copiar link</Botao>
					</Painel>
					<Painel titulo="Seu apelido">
						<input
							defaultValue={lista[0]?.apelido}
							aria-label="Apelido"
							className="pp-campo"
						/>
						<Botao cor="azul">Trocar apelido</Botao>
					</Painel>
					<Painel titulo="Configuração">
						<Item icone={<IconeSaldo />} rotulo="saldo inicial">
							{dinheiro(1000)}
						</Item>
						<Item icone={<IconeAposta />} rotulo="valor mínimo">
							{dinheiro(10)}
						</Item>
						<Item icone={<Ampulheta />} rotulo="prazo do turno">
							60 s
						</Item>
					</Painel>
				</div>

				<Painel titulo={`Jogadores · ${lista.length} de 10`}>
					<ol className="flex flex-col gap-2">
						{lista.map((a) => (
							<li key={a.apelido} className="flex items-center gap-3">
								<Medalhao apelido={a.apelido} cor={a.cor} />
								<span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 break-words">
									{a.apelido}
									{a.voce && (
										<span className="text-detalhe text-marfim-sombra">
											(você)
										</span>
									)}
									{a.lider && <Coroa />}
								</span>
							</li>
						))}
					</ol>
				</Painel>

				<div className="flex flex-col gap-4 md:col-span-2 lg:col-span-1">
					<Painel titulo="Aprimoramentos">
						<div className="grid gap-3 md:grid-cols-2 lg:grid-cols-1">
							{APRIMORAMENTOS.map((a, i) => (
								<Moldura
									key={a.nome}
									aneis={ANEIS.carta}
									raio={2}
									fundo="var(--color-marfim)"
									interior="flex flex-col gap-1 text-contorno"
								>
									<span className="flex items-center gap-2">
										<Naipe tipo={i % 2 === 0 ? "copas" : "espadas"} />
										<span className="flex-1 font-titulo text-corpo text-vermelho-sombra">
											{a.nome}
										</span>
										<Moeda />
										{dinheiro(a.preco)}
									</span>
									<p className="text-detalhe">{a.descricao}</p>
								</Moldura>
							))}
						</div>
					</Painel>
				</div>
			</div>

			<Botao cor="verde" className="self-center px-10">
				Começar jogo
			</Botao>
		</div>
	);
}

/** Um bloco do lobby: uma mesinha com o título numa placa de ouro. */
function Painel({ titulo, children }: { titulo: string; children: ReactNode }) {
	return (
		<Moldura
			aneis={ANEIS.painel}
			raio={6}
			feltro
			titulo={<Placa>{titulo}</Placa>}
			interior="flex flex-col gap-3"
		>
			{children}
		</Moldura>
	);
}

function Item({
	icone,
	rotulo,
	children,
}: {
	icone: ReactNode;
	rotulo: string;
	children: ReactNode;
}) {
	return (
		<span className="flex items-center gap-3">
			<span className="flex w-[calc(var(--u)*14)] justify-center">{icone}</span>
			<span className="flex-1">{rotulo}</span>
			<span className="font-numero text-titulo leading-none text-ouro-claro">
				{children}
			</span>
		</span>
	);
}
