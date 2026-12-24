import { type ReactNode, useId, useState } from "react";
import { type Assento, dinheiro } from "./dados.ts";
import {
	ALTURA_PLACA_PEQUENA,
	ANEIS,
	Botao,
	Dialogo,
	Moldura,
	Placa,
} from "./Kit.tsx";
import { Icone, IconeLider, Medalhao } from "./Sprites.tsx";

/**
 * O lobby feito das mesmas peças da mesa: cada bloco é uma mesinha de mogno
 * com filete de ouro e feltro, com o título numa placa pequena. Pode rolar
 * quando precisar (só a mesa do jogo nunca rola): uma coluna no celular,
 * duas a partir do tablet. A chave do líder vem sempre com a palavra
 * "líder", para o significado ficar claro. O apelido se troca tocando no
 * seu nome; a configuração completa do líder abre à parte (fora deste
 * protótipo).
 */
export function LobbyFalso({ lista }: { lista: Assento[] }) {
	const [trocando, setTrocando] = useState(false);
	const eu = lista[0];
	const lider = lista.find((a) => a.lider);
	if (!eu) return null;

	return (
		<div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-2 md:justify-center">
			<h1 className="pp-texto-contorno text-center font-titulo text-titulo leading-none text-ouro-claro md:text-numero">
				Pixel Pot
			</h1>

			<div className="grid min-h-0 flex-1 grid-cols-1 content-start items-start gap-x-6 gap-y-1 md:flex-none md:grid-cols-2">
				<Painel titulo="Sala">
					<div className="flex items-center gap-2">
						<Moldura
							aneis={ANEIS.carta}
							raio={2}
							fundo="var(--color-papel)"
							espaco={2}
							className="min-w-0 flex-1"
							interior="text-contorno"
						>
							<span className="block truncate text-legenda">
								pixel-pot.enzomurayama.workers.dev/s/LKKhbKY59J2zqfg3sLQJlg
							</span>
						</Moldura>
						<Botao>Copiar link</Botao>
					</div>
					<div className="grid grid-cols-3 gap-2">
						<Regra icone={<Icone nome="saldo" />} rotulo="saldo inicial">
							{dinheiro(1000)}
						</Regra>
						<Regra icone={<Icone nome="moeda" />} rotulo="valor mínimo">
							{dinheiro(10)}
						</Regra>
						<Regra icone={<Icone nome="prazo" />} rotulo="prazo">
							60 s
						</Regra>
					</div>
				</Painel>

				<Painel titulo={`Jogadores · ${lista.length} de 10`}>
					<ol className="grid grid-cols-2 gap-x-3 gap-y-2 md:grid-cols-1 lg:grid-cols-2">
						{lista.map((a) => (
							<li key={a.apelido} className="flex min-w-0 items-center gap-2">
								<Medalhao apelido={a.apelido} cor={a.cor} />
								<span className="flex min-w-0 flex-col gap-1 leading-none">
									{a.voce ? (
										<button
											type="button"
											onClick={() => setTrocando(true)}
											className="line-clamp-2 break-words text-left text-legenda text-ouro-claro underline md:text-corpo"
										>
											{a.apelido}
										</button>
									) : (
										<span className="line-clamp-2 break-words text-legenda md:text-corpo">
											{a.apelido}
										</span>
									)}
									{(a.lider || a.voce) && (
										<span className="flex items-center gap-1 whitespace-nowrap text-legenda text-marfim-sombra">
											{a.lider && (
												<>
													<IconeLider /> líder
												</>
											)}
											{a.lider && a.voce && " · "}
											{a.voce && "você"}
										</span>
									)}
								</span>
							</li>
						))}
					</ol>
				</Painel>
			</div>

			{/* Numa tela de 320 px os dois botões não cabem lado a lado: o
			    "Começar jogo" desce para uma linha sua. */}
			<div className="flex shrink-0 flex-wrap justify-center gap-3">
				{eu.lider ? (
					<>
						<Botao cor="cinza">Configurar</Botao>
						<Botao cor="verde" className="px-8">
							Começar jogo
						</Botao>
					</>
				) : (
					<Placa cor="cinza" pequena>
						esperando
						<span className="min-w-0 truncate">{lider?.apelido}</span>
						começar
					</Placa>
				)}
			</div>

			{trocando && (
				<TrocarApelido
					apelido={eu.apelido}
					aoFechar={() => setTrocando(false)}
				/>
			)}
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
			titulo={<Placa pequena>{titulo}</Placa>}
			alturaTitulo={ALTURA_PLACA_PEQUENA}
			interior="flex flex-col gap-3"
		>
			{children}
		</Moldura>
	);
}

function Regra({
	icone,
	rotulo,
	children,
}: {
	icone: ReactNode;
	rotulo: string;
	children: ReactNode;
}) {
	return (
		<span className="flex flex-col items-center gap-1 text-center leading-none">
			<span className="flex items-center gap-1 font-numero text-corpo text-ouro-claro">
				{icone}
				{children}
			</span>
			<span className="whitespace-nowrap text-legenda text-marfim-sombra">
				{rotulo}
			</span>
		</span>
	);
}

function TrocarApelido({
	apelido,
	aoFechar,
}: {
	apelido: string;
	aoFechar: () => void;
}) {
	const titulo = useId();
	const ajuda = useId();
	return (
		<Dialogo rotulo={titulo} aoFechar={aoFechar}>
			<Moldura
				aneis={ANEIS.painel}
				raio={6}
				feltro
				titulo={
					<Placa pequena>
						<span id={titulo}>Seu apelido</span>
					</Placa>
				}
				alturaTitulo={ALTURA_PLACA_PEQUENA}
				interior="flex flex-col gap-3"
			>
				{/* O campo vem primeiro: é ele que recebe o foco ao abrir. */}
				<input
					defaultValue={apelido}
					aria-labelledby={titulo}
					aria-describedby={ajuda}
					maxLength={12}
					className="pp-campo"
				/>
				<p id={ajuda} className="-mt-1 text-legenda text-marfim-sombra">
					Até 12 caracteres
				</p>
				<div className="grid grid-cols-2 gap-3">
					<Botao cor="cinza" onClick={aoFechar}>
						Voltar
					</Botao>
					<Botao cor="azul" onClick={aoFechar}>
						Trocar
					</Botao>
				</div>
			</Moldura>
		</Dialogo>
	);
}
