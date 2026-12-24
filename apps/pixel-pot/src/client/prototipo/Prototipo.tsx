import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import "./prototipo.css";
import { Cartas } from "./Cartas.tsx";
import { assentos, QUANTIDADES, type Quantidade, type Tela } from "./dados.ts";
import { CARTOES, type Cartao, PLACAS_VEZ, type PlacaVez } from "./Kit.tsx";
import { LobbyFalso } from "./LobbyFalso.tsx";
import { ICONES_LIDER, type IconeDoLider, LiderContexto } from "./Sprites.tsx";
import {
	AJUSTES,
	type Ajuste,
	DISPOSICOES,
	type Disposicao,
	POTES_CELULAR,
	type PoteCelular,
	VersaoFeltro,
} from "./VersaoFeltro.tsx";

type Escolha = {
	tela: Tela;
	jogadores: Quantidade;
	longos: boolean;
	suaVez: boolean;
	voceLider: boolean;
	disposicao: Disposicao;
	ajuste: Ajuste;
	cartao: Cartao;
	placaVez: PlacaVez;
	pote: PoteCelular;
	lider: IconeDoLider;
	brilho: Brilho;
};

/** O tom dos brilhos do tapete, para o dono comparar (prototipo.css). */
const BRILHOS = [
	{ id: "ameixa", nome: "Ameixa" },
	{ id: "grafite", nome: "Grafite" },
	{ id: "atual", nome: "Anterior" },
] as const;

type Brilho = (typeof BRILHOS)[number]["id"];

const TELAS: { id: Tela; nome: string }[] = [
	{ id: "mesa", nome: "Mesa" },
	{ id: "lobby", nome: "Lobby" },
	{ id: "cartas", nome: "Cartas" },
];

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
		tela:
			de(
				TELAS.map((t) => t.id),
				p.get("tela"),
			) ?? "mesa",
		jogadores: de(QUANTIDADES, p.get("jogadores")) ?? 6,
		longos: p.get("apelidos") === "longos",
		suaVez: p.get("vez") !== "outro",
		voceLider: p.get("lider") === "voce",
		disposicao:
			de(
				DISPOSICOES.map((d) => d.id),
				p.get("disposicao"),
			) ?? "fileiras",
		ajuste:
			de(
				AJUSTES.fileiras.map((a) => a.id),
				p.get("ajuste"),
			) ?? "atual",
		cartao:
			de(
				CARTOES.map((c) => c.id),
				p.get("cartao"),
			) ?? "couro",
		placaVez:
			de(
				PLACAS_VEZ.map((c) => c.id),
				p.get("placa"),
			) ?? "vermelho",
		pote:
			de(
				POTES_CELULAR.map((c) => c.id),
				p.get("pote"),
			) ?? "centro",
		lider:
			de(
				ICONES_LIDER.map((c) => c.id),
				p.get("icone"),
			) ?? "chave",
		brilho:
			de(
				BRILHOS.map((c) => c.id),
				p.get("brilho"),
			) ?? "ameixa",
	};
}

function gravarEscolha(e: Escolha): void {
	const p = new URLSearchParams({
		tela: e.tela,
		jogadores: String(e.jogadores),
		apelidos: e.longos ? "longos" : "curtos",
		vez: e.suaVez ? "sua" : "outro",
		lider: e.voceLider ? "voce" : "outro",
		disposicao: e.disposicao,
		ajuste: e.ajuste,
		cartao: e.cartao,
		placa: e.placaVez,
		pote: e.pote,
		icone: e.lider,
		brilho: e.brilho,
	});
	history.replaceState(null, "", `${location.pathname}?${p}`);
}

/**
 * Protótipo visual (E-06): a mesa na versão Feltro, com a paleta AAP-64 e a
 * fonte Jersey 10 escolhidas pelo dono, o lobby e uma amostra das cartas,
 * com dados falsos. A mesa ocupa a altura da tela do aparelho, sem
 * rolagem; o lobby e as cartas podem rolar quando precisam. O painel do
 * protótipo flutua num botão, fora do layout.
 */
export function Prototipo() {
	const [escolha, setEscolha] = useState(lerEscolha);
	const mudar = (parte: Partial<Escolha>) =>
		setEscolha((atual) => ({ ...atual, ...parte }));

	useEffect(() => {
		document.documentElement.dataset.prototipo = "";
		gravarEscolha(escolha);
	}, [escolha]);

	const lista = assentos(
		escolha.jogadores,
		escolha.longos,
		escolha.suaVez,
		escolha.voceLider,
	);

	return (
		<main
			className={`prototipo pp-tapete pp-padrao-estrelas flex flex-col text-texto ${escolha.tela === "mesa" ? "h-dvh overflow-hidden p-3" : "min-h-dvh p-2 md:p-4"}`}
			style={
				{
					"--brilho": `var(--color-brilho-${escolha.brilho})`,
				} as CSSProperties
			}
		>
			<LiderContexto value={escolha.lider}>
				<Controles escolha={escolha} mudar={mudar} />
				{escolha.tela === "mesa" && (
					<VersaoFeltro
						lista={lista}
						visual={{
							disposicao: escolha.disposicao,
							ajuste: escolha.ajuste,
							cartao: escolha.cartao,
							placaVez: escolha.placaVez,
							pote: escolha.pote,
						}}
					/>
				)}
				{escolha.tela === "lobby" && <LobbyFalso lista={lista} />}
				{escolha.tela === "cartas" && <Cartas />}
			</LiderContexto>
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
		<details className="fixed top-0 right-0 z-50 max-h-dvh max-w-[22rem] overflow-auto overscroll-contain bg-contorno/90 px-1 text-legenda open:p-2 open:text-corpo">
			<summary className="cursor-pointer">protótipo</summary>
			<div className="mt-3 flex flex-col gap-3">
				<Grupo titulo="Tela">
					{TELAS.map((t) => (
						<Opcao
							key={t.id}
							ativa={escolha.tela === t.id}
							ao={() => mudar({ tela: t.id })}
						>
							{t.nome}
						</Opcao>
					))}
				</Grupo>
				<Grupo titulo="Disposição dos outros">
					{DISPOSICOES.map((d) => (
						<Opcao
							key={d.id}
							ativa={escolha.disposicao === d.id}
							ao={() => mudar({ disposicao: d.id })}
						>
							{d.nome}
						</Opcao>
					))}
				</Grupo>
				{AJUSTES[escolha.disposicao].length > 0 && (
					<Grupo titulo="Ajuste da disposição">
						{AJUSTES[escolha.disposicao].map((a) => (
							<Opcao
								key={a.id}
								ativa={escolha.ajuste === a.id}
								ao={() => mudar({ ajuste: a.id })}
							>
								{a.nome}
							</Opcao>
						))}
					</Grupo>
				)}
				<Grupo titulo="Seu lugar">
					{CARTOES.map((c) => (
						<Opcao
							key={c.id}
							ativa={escolha.cartao === c.id}
							ao={() => mudar({ cartao: c.id })}
						>
							{c.nome}
						</Opcao>
					))}
				</Grupo>
				<Grupo titulo="Placa da sua vez">
					{PLACAS_VEZ.map((c) => (
						<Opcao
							key={c.id}
							ativa={escolha.placaVez === c.id}
							ao={() => mudar({ placaVez: c.id })}
						>
							{c.nome}
						</Opcao>
					))}
				</Grupo>
				<Grupo titulo="Pote no celular em pé">
					{POTES_CELULAR.map((c) => (
						<Opcao
							key={c.id}
							ativa={escolha.pote === c.id}
							ao={() => mudar({ pote: c.id })}
						>
							{c.nome}
						</Opcao>
					))}
				</Grupo>
				<Grupo titulo="Ícone do líder">
					{ICONES_LIDER.map((c) => (
						<Opcao
							key={c.id}
							ativa={escolha.lider === c.id}
							ao={() => mudar({ lider: c.id })}
						>
							{c.nome}
						</Opcao>
					))}
				</Grupo>
				<Grupo titulo="Brilho do tapete">
					{BRILHOS.map((c) => (
						<Opcao
							key={c.id}
							ativa={escolha.brilho === c.id}
							ao={() => mudar({ brilho: c.id })}
						>
							{c.nome}
						</Opcao>
					))}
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
						12 letras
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
				<Grupo titulo="Líder">
					<Opcao
						ativa={escolha.voceLider}
						ao={() => mudar({ voceLider: true })}
					>
						Você
					</Opcao>
					<Opcao
						ativa={!escolha.voceLider}
						ao={() => mudar({ voceLider: false })}
					>
						Outro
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
