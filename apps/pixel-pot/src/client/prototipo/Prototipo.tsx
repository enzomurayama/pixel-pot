import { type ReactNode, useEffect, useState } from "react";
import "./prototipo.css";
import { assentos, QUANTIDADES, type Quantidade, type Tela } from "./dados.ts";
import { LobbyFalso } from "./LobbyFalso.tsx";
import { VersaoFeltro } from "./VersaoFeltro.tsx";

type Escolha = {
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
		tela: p.get("tela") === "lobby" ? "lobby" : "mesa",
		jogadores: de(QUANTIDADES, p.get("jogadores")) ?? 6,
		longos: p.get("apelidos") === "longos",
		suaVez: p.get("vez") !== "outro",
	};
}

function gravarEscolha(e: Escolha): void {
	const p = new URLSearchParams({
		tela: e.tela,
		jogadores: String(e.jogadores),
		apelidos: e.longos ? "longos" : "curtos",
		vez: e.suaVez ? "sua" : "outro",
	});
	history.replaceState(null, "", `${location.pathname}?${p}`);
}

/**
 * Protótipo visual (E-06): a mesa na versão Feltro, com a paleta AAP-64 e a
 * fonte Jersey 10 escolhidas pelo dono, e o lobby, com dados falsos.
 */
export function Prototipo() {
	const [escolha, setEscolha] = useState(lerEscolha);
	const mudar = (parte: Partial<Escolha>) =>
		setEscolha((atual) => ({ ...atual, ...parte }));

	useEffect(() => {
		document.documentElement.dataset.prototipo = "";
		gravarEscolha(escolha);
	}, [escolha]);

	const lista = assentos(escolha.jogadores, escolha.longos, escolha.suaVez);

	return (
		<main className="prototipo pp-tapete flex min-h-dvh flex-col gap-4 p-3 text-texto md:p-6">
			<Controles escolha={escolha} mudar={mudar} />
			{escolha.tela === "mesa" ? (
				<VersaoFeltro lista={lista} />
			) : (
				<LobbyFalso lista={lista} />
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
	return (
		<details className="bg-contorno p-2 text-detalhe">
			<summary className="cursor-pointer">
				Protótipo: Feltro · AAP-64 · Jersey 10
			</summary>
			<div className="mt-3 flex flex-col gap-3">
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
			className={`px-2 py-1 ${ativa ? "bg-ouro text-contorno" : "bg-cinza text-marfim"}`}
		>
			{children}
		</button>
	);
}
