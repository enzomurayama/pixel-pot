import { type ReactNode, useEffect, useRef, useState } from "react";
import { type Assento, dinheiro, maiorAposta } from "./dados.ts";
import { Coroa, Medalhao, Ornamentos } from "./Sprites.tsx";

/*
 * As peças comuns das três versões do protótipo (E-06). Só usam as classes
 * do prototipo.css e as variáveis do tema.css.
 */

export function Caixa({
	tipo = "escura",
	className = "",
	children,
}: {
	tipo?: "escura" | "clara" | "mesa";
	className?: string;
	children: ReactNode;
}) {
	const classe = {
		escura: "pp-caixa",
		clara: "pp-caixa pp-caixa-clara",
		mesa: "pp-caixa pp-caixa-mesa",
	}[tipo];
	return <div className={`${classe} ${className}`}>{children}</div>;
}

export function Moldura({
	brasao = false,
	className = "",
	children,
}: {
	brasao?: boolean;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div className={`pp-moldura ${className}`}>
			<Ornamentos brasao={brasao} />
			{children}
		</div>
	);
}

export type CorBotao = "ouro" | "azul" | "vermelho" | "verde" | "neutro";

export function Botao({
	cor = "ouro",
	className = "",
	disabled = false,
	onClick,
	children,
}: {
	cor?: CorBotao;
	className?: string;
	disabled?: boolean;
	onClick?: () => void;
	children: ReactNode;
}) {
	const classe = cor === "ouro" ? "" : `pp-${cor}`;
	return (
		<button
			type="button"
			className={`pp-botao ${classe} text-center leading-none ${className}`}
			disabled={disabled}
			onClick={onClick}
		>
			{children}
		</button>
	);
}

/** Um número grande com o rótulo em cima, como um placar. */
export function Numero({
	rotulo,
	valor,
	cor = "text-ouro",
	className = "",
}: {
	rotulo: string;
	valor: string;
	cor?: string;
	className?: string;
}) {
	return (
		<div className={`flex flex-col items-center ${className}`}>
			<span className="text-detalhe text-texto-suave">{rotulo}</span>
			<span className={`font-numero text-numero leading-none ${cor}`}>
				{valor}
			</span>
		</div>
	);
}

/** Marca de quem joga agora, que pula se o aparelho permitir movimento. */
export function SetaVez() {
	return (
		<span aria-hidden="true" className="pp-pulo inline-block text-ouro">
			▼
		</span>
	);
}

/** Uma linha da lista de jogadores, com tudo o que se sabe de cada um. */
export function LinhaJogador({ assento }: { assento: Assento }) {
	const fora = assento.situacao !== "jogando";
	return (
		<li
			className={`flex items-center gap-3 ${assento.situacao === "saiu" ? "opacity-60" : ""}`}
		>
			<Medalhao
				apelido={assento.apelido}
				cor={assento.cor}
				destaque={assento.vez}
			/>
			<span className="flex min-w-0 flex-1 flex-col">
				<span className="flex items-center gap-2 break-words">
					{assento.apelido}
					{assento.voce && <span className="text-texto-suave">(você)</span>}
					{assento.lider && <Coroa />}
				</span>
				<span className="flex flex-wrap gap-x-3 text-detalhe">
					{assento.situacao === "eliminado" ? (
						<span className="bg-vermelho-escuro px-1 text-texto">
							✕ eliminado
						</span>
					) : (
						<span className="text-ouro">saldo {dinheiro(assento.saldo)}</span>
					)}
					{!fora && assento.aposta > 0 && (
						<span>aposta {dinheiro(assento.aposta)}</span>
					)}
					{assento.situacao === "saiu" && <span>saiu da rodada</span>}
					{assento.vez && <span className="text-ouro">▶ jogando</span>}
				</span>
			</span>
		</li>
	);
}

/**
 * A mesa inteira sob demanda: uma gaveta que sobe do rodapé no celular e
 * entra pela direita em telas largas.
 */
export function GavetaMesa({
	lista,
	aberta,
	aoFechar,
	moldura,
}: {
	lista: Assento[];
	aberta: boolean;
	aoFechar: () => void;
	moldura: boolean;
}) {
	if (!aberta) return null;
	const conteudo = (
		<div className="flex max-h-[75dvh] flex-col gap-3 overflow-y-auto p-4">
			<div className="flex items-center justify-between gap-3">
				<h2 className="font-titulo text-titulo text-ouro">A mesa</h2>
				<Botao cor="neutro" onClick={aoFechar}>
					Fechar
				</Botao>
			</div>
			<ol aria-label="Ordem da mesa" className="flex flex-col gap-3">
				{lista.map((a) => (
					<LinhaJogador key={a.apelido} assento={a} />
				))}
			</ol>
		</div>
	);
	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label="A mesa"
			className="fixed inset-0 z-30 flex items-end justify-center bg-escuro/70 md:items-stretch md:justify-end"
			onClick={(e) => e.target === e.currentTarget && aoFechar()}
			onKeyDown={(e) => e.key === "Escape" && aoFechar()}
		>
			<div className="w-full md:w-[28rem] md:p-4">
				{moldura ? (
					<Moldura brasao>{conteudo}</Moldura>
				) : (
					<Caixa>{conteudo}</Caixa>
				)}
			</div>
		</div>
	);
}

type Pedido = { titulo: string; texto: string; rotulo: string; cor: CorBotao };

/**
 * As ações da vez (APO), cada uma com o modal de confirmação (CONF-02).
 * Fora da vez, os botões ficam apagados e dizem de quem é a vez.
 */
export function Acoes({
	lista,
	moldura,
	colunas = "grid-cols-2",
}: {
	lista: Assento[];
	moldura: boolean;
	colunas?: string;
}) {
	const eu = lista[0];
	const daVez = lista.find((a) => a.vez);
	const minhaVez = eu?.vez ?? false;
	const maior = maiorAposta(lista);
	const cobrir = maior - (eu?.aposta ?? 0);
	const aumentar = maior * 2;
	const [pedido, setPedido] = useState<Pedido | null>(null);

	return (
		<div className="flex flex-col gap-2">
			{!minhaVez && daVez && (
				<p className="text-center text-texto-suave">
					Vez de <span className="text-ouro">{daVez.apelido}</span>
				</p>
			)}
			<div className={`grid gap-x-3 gap-y-1 ${colunas}`}>
				<Botao cor="azul" disabled={!minhaVez}>
					Passar
				</Botao>
				<Botao
					cor="verde"
					disabled={!minhaVez}
					onClick={() =>
						setPedido({
							titulo: `Cobrir ${dinheiro(cobrir)}?`,
							texto: `Você põe mais ${dinheiro(cobrir)} no pote e fica com ${dinheiro((eu?.saldo ?? 0) - cobrir)}. Não dá para desfazer.`,
							rotulo: `Cobrir ${dinheiro(cobrir)}`,
							cor: "verde",
						})
					}
				>
					Cobrir {dinheiro(cobrir)}
				</Botao>
				<Botao
					disabled={!minhaVez}
					onClick={() =>
						setPedido({
							titulo: `Aumentar para ${dinheiro(aumentar)}?`,
							texto: `Você põe mais ${dinheiro(aumentar - (eu?.aposta ?? 0))} no pote. Não dá para desfazer.`,
							rotulo: "Aumentar",
							cor: "ouro",
						})
					}
				>
					Aumentar
				</Botao>
				<Botao
					cor="vermelho"
					disabled={!minhaVez}
					onClick={() =>
						setPedido({
							titulo: "Sair da rodada?",
							texto: `Você perde os ${dinheiro(eu?.aposta ?? 0)} que já pôs no pote. Não dá para desfazer.`,
							rotulo: "Sair",
							cor: "vermelho",
						})
					}
				>
					Sair
				</Botao>
			</div>
			{pedido && (
				<Confirmacao
					pedido={pedido}
					moldura={moldura}
					aoFechar={() => setPedido(null)}
				/>
			)}
		</div>
	);
}

function Confirmacao({
	pedido,
	moldura,
	aoFechar,
}: {
	pedido: Pedido;
	moldura: boolean;
	aoFechar: () => void;
}) {
	const voltar = useRef<HTMLDivElement>(null);
	useEffect(() => {
		voltar.current?.querySelector("button")?.focus();
	}, []);
	const conteudo = (
		<div className="flex flex-col gap-4 p-5 text-center">
			<h2 className="font-titulo text-titulo text-ouro">{pedido.titulo}</h2>
			<p>{pedido.texto}</p>
			<div ref={voltar} className="grid grid-cols-2 gap-3">
				<Botao cor="neutro" onClick={aoFechar}>
					Voltar
				</Botao>
				<Botao cor={pedido.cor} onClick={aoFechar}>
					{pedido.rotulo}
				</Botao>
			</div>
		</div>
	);
	return (
		<div
			role="alertdialog"
			aria-modal="true"
			aria-label={pedido.titulo}
			className="fixed inset-0 z-40 flex items-center justify-center bg-escuro/70 p-4"
			onKeyDown={(e) => e.key === "Escape" && aoFechar()}
		>
			<div className="w-full max-w-md">
				{moldura ? (
					<Moldura brasao>{conteudo}</Moldura>
				) : (
					<Caixa>{conteudo}</Caixa>
				)}
			</div>
		</div>
	);
}
