import { type ReactNode, useEffect, useState } from "react";
import "./prototipo.css";
import {
	assentos,
	FONTES,
	type Fonte,
	PALETAS,
	type Paleta,
	QUANTIDADES,
	type Quantidade,
	type Tela,
	VERSOES,
	type Versao,
} from "./dados.ts";
import { LobbyFalso } from "./LobbyFalso.tsx";
import { VersaoFeltro } from "./VersaoFeltro.tsx";
import { VersaoPlacar } from "./VersaoPlacar.tsx";
import { VersaoTaverna } from "./VersaoTaverna.tsx";

type Escolha = {
	versao: Versao;
	paleta: Paleta;
	fonte: Fonte;
	tela: Tela;
	jogadores: Quantidade;
	longos: boolean;
	suaVez: boolean;
};

function de<T extends string | number>(
	lista: readonly T[],
	valor: string | null,
): T | undefined {
	return lista.find((item) => String(item) === valor);
}

/** A escolha fica na URL, para mandar a mesma combinação aos amigos. */
function lerEscolha(): Escolha {
	const p = new URLSearchParams(location.search);
	return {
		versao:
			de(
				VERSOES.map((v) => v.id),
				p.get("versao"),
			) ?? "placar",
		paleta:
			de(
				PALETAS.map((x) => x.id),
				p.get("paleta"),
			) ?? "lospec500",
		fonte:
			de(
				FONTES.map((x) => x.id),
				p.get("fonte"),
			) ?? "placar",
		tela: p.get("tela") === "lobby" ? "lobby" : "mesa",
		jogadores: de(QUANTIDADES, p.get("jogadores")) ?? 6,
		longos: p.get("apelidos") === "longos",
		suaVez: p.get("vez") !== "outro",
	};
}

function gravarEscolha(e: Escolha): void {
	const p = new URLSearchParams({
		versao: e.versao,
		paleta: e.paleta,
		fonte: e.fonte,
		tela: e.tela,
		jogadores: String(e.jogadores),
		apelidos: e.longos ? "longos" : "curtos",
		vez: e.suaVez ? "sua" : "outro",
	});
	history.replaceState(null, "", `${location.pathname}?${p}`);
}

const FUNDO: Record<Versao, string> = {
	placar: "bg-fundo",
	taverna: "pp-fundo-taverna",
	feltro: "bg-fundo",
};

/** Protótipo visual (E-06): três versões da mesa e o lobby, com dados falsos. */
export function Prototipo() {
	const [escolha, setEscolha] = useState(lerEscolha);
	const mudar = (parte: Partial<Escolha>) =>
		setEscolha((atual) => ({ ...atual, ...parte }));

	useEffect(() => {
		const raiz = document.documentElement;
		raiz.dataset.paleta = escolha.paleta;
		raiz.dataset.fonte = escolha.fonte;
		gravarEscolha(escolha);
	}, [escolha]);

	const lista = assentos(escolha.jogadores, escolha.longos, escolha.suaVez);
	const Versao = {
		placar: VersaoPlacar,
		taverna: VersaoTaverna,
		feltro: VersaoFeltro,
	}[escolha.versao];

	return (
		<main
			className={`prototipo flex min-h-dvh flex-col gap-4 p-3 text-texto md:p-6 ${FUNDO[escolha.versao]}`}
		>
			<Controles escolha={escolha} mudar={mudar} />
			{escolha.tela === "mesa" ? (
				<Versao lista={lista} />
			) : (
				<LobbyFalso lista={lista} versao={escolha.versao} />
			)}
		</main>
	);
}

function Controles({
	escolha,
	mudar,
}: {
	escolha: Escolha;
	mudar: (parte: Partial<Escolha>) => void;
}) {
	const nome = <T extends { id: string; nome: string }>(
		lista: readonly T[],
		id: string,
	) => lista.find((x) => x.id === id)?.nome;

	return (
		<details className="bg-escuro p-2 text-detalhe">
			<summary className="cursor-pointer">
				Protótipo: {nome(VERSOES, escolha.versao)} ·{" "}
				{nome(PALETAS, escolha.paleta)} · {nome(FONTES, escolha.fonte)}
			</summary>
			<div className="mt-3 flex flex-col gap-3">
				<Grupo titulo="Versão">
					{VERSOES.map((v) => (
						<Opcao
							key={v.id}
							ativa={escolha.versao === v.id}
							ao={() => mudar({ versao: v.id })}
						>
							{v.nome}
						</Opcao>
					))}
				</Grupo>
				<Grupo titulo="Paleta">
					{PALETAS.map((p) => (
						<Opcao
							key={p.id}
							ativa={escolha.paleta === p.id}
							ao={() => mudar({ paleta: p.id })}
						>
							{p.nome}
						</Opcao>
					))}
				</Grupo>
				<Grupo titulo="Fontes">
					{FONTES.map((f) => (
						<Opcao
							key={f.id}
							ativa={escolha.fonte === f.id}
							ao={() => mudar({ fonte: f.id })}
						>
							{f.nome}
						</Opcao>
					))}
				</Grupo>
				<Grupo titulo="Tela">
					<Opcao
						ativa={escolha.tela === "mesa"}
						ao={() => mudar({ tela: "mesa" })}
					>
						Mesa
					</Opcao>
					<Opcao
						ativa={escolha.tela === "lobby"}
						ao={() => mudar({ tela: "lobby" })}
					>
						Lobby
					</Opcao>
				</Grupo>
				<Grupo titulo="Jogadores">
					{QUANTIDADES.map((n) => (
						<Opcao
							key={n}
							ativa={escolha.jogadores === n}
							ao={() => mudar({ jogadores: n })}
						>
							{n}
						</Opcao>
					))}
				</Grupo>
				<Grupo titulo="Apelidos">
					<Opcao ativa={!escolha.longos} ao={() => mudar({ longos: false })}>
						Curtos
					</Opcao>
					<Opcao ativa={escolha.longos} ao={() => mudar({ longos: true })}>
						16 letras
					</Opcao>
				</Grupo>
				<Grupo titulo="Vez">
					<Opcao ativa={escolha.suaVez} ao={() => mudar({ suaVez: true })}>
						Sua
					</Opcao>
					<Opcao ativa={!escolha.suaVez} ao={() => mudar({ suaVez: false })}>
						De outro
					</Opcao>
				</Grupo>
			</div>
		</details>
	);
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
	return (
		<fieldset className="flex flex-wrap items-center gap-2">
			<legend className="mb-1 text-texto-suave">{titulo}</legend>
			{children}
		</fieldset>
	);
}

function Opcao({
	ativa,
	ao,
	children,
}: {
	ativa: boolean;
	ao: () => void;
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			aria-pressed={ativa}
			onClick={ao}
			className={`px-2 py-1 ${ativa ? "bg-ouro text-escuro" : "bg-painel-claro text-texto"}`}
		>
			{children}
		</button>
	);
}
