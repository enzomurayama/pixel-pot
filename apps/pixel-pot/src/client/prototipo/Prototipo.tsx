import { type ReactNode, useEffect, useState } from "react";
import { Badge } from "@/components/ui/8bit/badge.tsx";
import { Button } from "@/components/ui/8bit/button.tsx";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/components/ui/8bit/card.tsx";
import { Input } from "@/components/ui/8bit/input.tsx";
import { Label } from "@/components/ui/8bit/label.tsx";
import {
	APRIMORAMENTOS,
	type Assento,
	assentos,
	dinheiro,
	FONTES,
	type Fonte,
	type Layout,
	PALETAS,
	type Paleta,
	pote,
	QUANTIDADES,
	type Quantidade,
	type Tela,
} from "./dados.ts";
import { Ficha } from "./Ficha.tsx";
import { Mesa } from "./Mesa.tsx";

type Escolha = {
	paleta: Paleta;
	fonte: Fonte;
	jogadores: Quantidade;
	tela: Tela;
	layout: Layout;
	longos: boolean;
};

/** A escolha fica na URL, para mandar a mesma combinação aos amigos. */
function lerEscolha(): Escolha {
	const p = new URLSearchParams(location.search);
	const de = <T extends string | number>(
		lista: readonly T[],
		valor: string | null,
	): T | undefined => lista.find((item) => String(item) === valor);
	return {
		paleta:
			de(
				PALETAS.map((x) => x.id),
				p.get("paleta"),
			) ?? "endesga-32",
		fonte:
			de(
				FONTES.map((x) => x.id),
				p.get("fonte"),
			) ?? "pixelify-sans",
		jogadores: de(QUANTIDADES, p.get("jogadores")) ?? 6,
		tela: p.get("tela") === "lobby" ? "lobby" : "mesa",
		layout: de(["auto", "mesa", "lista"] as const, p.get("layout")) ?? "auto",
		longos: p.get("apelidos") === "longos",
	};
}

function gravarEscolha(e: Escolha): void {
	const p = new URLSearchParams({
		paleta: e.paleta,
		fonte: e.fonte,
		jogadores: String(e.jogadores),
		tela: e.tela,
		layout: e.layout,
		apelidos: e.longos ? "longos" : "curtos",
	});
	history.replaceState(null, "", `${location.pathname}?${p}`);
}

/** Protótipo visual (E-06): a mesa e o lobby com dados falsos. */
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

	const lista = assentos(escolha.jogadores, escolha.longos);

	return (
		<main className="flex min-h-dvh flex-col gap-4 bg-mesa p-3 text-texto md:p-6">
			<Controles escolha={escolha} mudar={mudar} />
			{escolha.tela === "mesa" ? (
				<Mesa lista={lista} layout={escolha.layout} pote={pote(lista)} />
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
	const paleta = PALETAS.find((p) => p.id === escolha.paleta)?.nome;
	const fonte = FONTES.find((f) => f.id === escolha.fonte)?.nome;

	return (
		<details className="border-4 border-escuro bg-superficie p-2">
			<summary className="cursor-pointer">
				Protótipo: {paleta} · {fonte} · {escolha.jogadores} jogadores
			</summary>
			<div className="mt-3 flex flex-col gap-3">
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
				<Grupo titulo="Fonte">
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
				<Grupo titulo="Mesa">
					<Opcao
						ativa={escolha.layout === "auto"}
						ao={() => mudar({ layout: "auto" })}
					>
						Automática
					</Opcao>
					<Opcao
						ativa={escolha.layout === "mesa"}
						ao={() => mudar({ layout: "mesa" })}
					>
						Desenhada
					</Opcao>
					<Opcao
						ativa={escolha.layout === "lista"}
						ao={() => mudar({ layout: "lista" })}
					>
						Lista compacta
					</Opcao>
				</Grupo>
				<Grupo titulo="Apelidos">
					<Opcao ativa={!escolha.longos} ao={() => mudar({ longos: false })}>
						Curtos
					</Opcao>
					<Opcao ativa={escolha.longos} ao={() => mudar({ longos: true })}>
						16 letras
					</Opcao>
				</Grupo>
			</div>
		</details>
	);
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
	return (
		<fieldset className="flex flex-wrap items-center gap-3">
			<legend className="mb-1">{titulo}</legend>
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
		<Button
			variant={ativa ? "default" : "secondary"}
			aria-pressed={ativa}
			onClick={ao}
		>
			{children}
		</Button>
	);
}

/**
 * O lobby em telas largas: duas colunas no tablet (md) e três no notebook
 * (lg), em vez da coluna estreita de celular da E-11.
 */
function LobbyFalso({ lista }: { lista: Assento[] }) {
	return (
		<div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
			<header className="flex items-center gap-3">
				<Ficha />
				<h1 className="text-2xl text-destaque">Lobby</h1>
			</header>

			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
				<div className="flex flex-col gap-4">
					<div className="flex flex-col gap-2">
						<Label htmlFor="convite">Link de convite</Label>
						<div className="flex gap-2">
							<Input
								id="convite"
								readOnly
								value="pixel-pot.enzomurayama.workers.dev/s/LKKhbKY59J2zqfg3sLQJlg"
							/>
							<Button>Copiar</Button>
						</div>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="apelido">Trocar apelido</Label>
						<div className="flex gap-2">
							<Input id="apelido" defaultValue={lista[0]?.apelido} />
							<Button>Trocar</Button>
						</div>
					</div>
					<Card>
						<CardHeader>
							<CardTitle>Configuração</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-col gap-1">
							<span>Saldo inicial: {dinheiro(1000)}</span>
							<span>Valor mínimo: {dinheiro(10)}</span>
							<span>Prazo do turno: 60 s</span>
						</CardContent>
					</Card>
				</div>

				<Card>
					<CardHeader>
						<CardTitle>Jogadores ({lista.length} de 10)</CardTitle>
					</CardHeader>
					<CardContent>
						<ul aria-label="Jogadores" className="flex flex-col gap-3">
							{lista.map((assento) => (
								<li key={assento.apelido} className="flex items-center gap-2">
									<span className="flex-1 break-words">{assento.apelido}</span>
									{assento.lider && <Badge>líder</Badge>}
									{assento.voce && <Badge>você</Badge>}
								</li>
							))}
						</ul>
					</CardContent>
				</Card>

				<div className="flex flex-col gap-4 md:col-span-2 lg:col-span-1">
					{APRIMORAMENTOS.map((a) => (
						<Card key={a.nome}>
							<CardHeader>
								<CardTitle>
									{a.nome} · {dinheiro(a.preco)}
								</CardTitle>
							</CardHeader>
							<CardContent>{a.descricao}</CardContent>
						</Card>
					))}
					<Card>
						<CardHeader>
							<CardTitle>Amostra da fonte</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-col gap-1">
							<span>ã õ á é í ó ú â ê ô à ç</span>
							<span>Ã Õ Á É Í Ó Ú Â Ê Ô À Ç</span>
							<span>0 1 2 3 4 5 6 7 8 9 · 1.250</span>
						</CardContent>
					</Card>
				</div>
			</div>

			<Button className="self-center">Começar jogo</Button>
		</div>
	);
}
