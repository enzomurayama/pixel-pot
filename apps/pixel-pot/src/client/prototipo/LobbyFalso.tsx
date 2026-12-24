import type { ReactNode } from "react";
import {
	APRIMORAMENTOS,
	type Assento,
	dinheiro,
	type Versao,
} from "./dados.ts";
import { Botao, Caixa, LinhaJogador, Moldura } from "./Kit.tsx";
import { Ficha } from "./Sprites.tsx";

/**
 * O lobby nas três versões: uma coluna no celular, duas no tablet (md) e
 * três no notebook (lg). Na Taverna, os blocos ganham a moldura dourada.
 */
export function LobbyFalso({
	lista,
	versao,
}: {
	lista: Assento[];
	versao: Versao;
}) {
	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
			<header className="flex items-center gap-3">
				<Ficha cor="vermelho" />
				<h1 className="font-titulo text-numero leading-none text-ouro">
					Pixel Pot
				</h1>
			</header>

			<div className="grid items-start gap-3 md:grid-cols-2 lg:grid-cols-3">
				<div className="flex flex-col gap-3">
					<Bloco versao={versao} titulo="Convite">
						<label htmlFor="convite" className="text-texto-suave">
							Mande o link para o grupo
						</label>
						<input
							id="convite"
							readOnly
							value="pixel-pot.enzomurayama.workers.dev/s/LKKhbKY59J2zqfg3sLQJlg"
							className="w-full truncate bg-escuro px-2 py-1 text-detalhe text-texto"
						/>
						<Botao>Copiar link</Botao>
					</Bloco>
					<Bloco versao={versao} titulo="Seu apelido">
						<input
							defaultValue={lista[0]?.apelido}
							aria-label="Apelido"
							className="w-full bg-escuro px-2 py-1 text-texto"
						/>
						<Botao cor="azul">Trocar apelido</Botao>
					</Bloco>
					<Bloco versao={versao} titulo="Configuração">
						<span>saldo inicial {dinheiro(1000)}</span>
						<span>valor mínimo {dinheiro(10)}</span>
						<span>prazo do turno 60 s</span>
					</Bloco>
				</div>

				<Bloco versao={versao} titulo={`Jogadores (${lista.length} de 10)`}>
					<ol className="flex flex-col gap-3">
						{lista.map((a) => (
							<LinhaJogador key={a.apelido} assento={{ ...a, vez: false }} />
						))}
					</ol>
				</Bloco>

				<div className="flex flex-col gap-3 md:col-span-2 lg:col-span-1">
					{APRIMORAMENTOS.map((a) => (
						<Bloco
							versao={versao}
							key={a.nome}
							titulo={`${a.nome} · ${dinheiro(a.preco)}`}
						>
							<p>{a.descricao}</p>
						</Bloco>
					))}
					<Bloco versao={versao} titulo="Amostra da fonte">
						<span>ã õ á é í ó ú â ê ô à ç</span>
						<span>Ã Õ Á É Í Ó Ú Â Ê Ô À Ç</span>
						<span className="font-numero text-numero leading-none">
							0123456789
						</span>
					</Bloco>
				</div>
			</div>

			<Botao cor="verde" className="self-center px-10">
				Começar jogo
			</Botao>
		</div>
	);
}

/** Um bloco do lobby: caixa chanfrada ou, na Taverna, moldura dourada. */
function Bloco({
	versao,
	titulo,
	children,
	className = "",
}: {
	versao: Versao;
	titulo: string;
	children: ReactNode;
	className?: string;
}) {
	const conteudo = (
		<div className="flex flex-col gap-3 p-4">
			<h2 className="font-titulo text-titulo text-ouro">{titulo}</h2>
			{children}
		</div>
	);
	return versao === "taverna" ? (
		<Moldura className={className}>{conteudo}</Moldura>
	) : (
		<Caixa className={className}>{conteudo}</Caixa>
	);
}
