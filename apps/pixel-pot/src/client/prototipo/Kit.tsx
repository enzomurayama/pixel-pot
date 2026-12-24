import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { type Assento, dinheiro, maiorAposta } from "./dados.ts";
import {
	espelhar,
	Grade,
	Icone,
	IconeAposta,
	inicioDoCanto,
	Medalhao,
	mapaCanto,
	Seta,
} from "./Sprites.tsx";

/*
 * As peças comuns da mesa e do lobby do protótipo (E-06). Só usam as
 * classes do prototipo.css e as variáveis do tema.css.
 */

const v = (nome: string) => `var(--color-${nome})`;

/**
 * Os anéis de cada moldura, de fora para dentro, um pixel cada. A mesa e os
 * painéis do lobby são a mesma peça: borda de mogno, filete de ouro e
 * feltro, para as telas conversarem entre si.
 */
export const ANEIS = {
	mesa: [
		"contorno",
		"madeira-luz",
		"madeira",
		"madeira",
		"madeira",
		"madeira-sombra",
		"ouro",
		"feltro-sombra",
	].map(v),
	painel: [
		"contorno",
		"madeira-luz",
		"madeira",
		"madeira-sombra",
		"ouro",
		"feltro-sombra",
	].map(v),
	placa: ["contorno", "ouro-claro"].map(v),
	placaVermelha: ["contorno", "vermelho"].map(v),
	placaCinza: ["contorno", "cinza-claro"].map(v),
	linha: ["feltro-linha"].map(v),
	carta: ["contorno", "papel-sombra"].map(v),
};

/** O caminho do clip-path com os cantos em degraus de pixel. */
function recorte(raio: number): string {
	const inicio = inicioDoCanto(raio);
	const u = (n: number) => `calc(var(--u) * ${n})`;
	const fim = (n: number) => `calc(100% - var(--u) * ${n})`;
	const pontos: string[] = [];
	for (let y = 0; y < raio; y++) {
		const x = inicio[y] ?? 0;
		pontos.push(`${fim(x)} ${u(y)}`, `${fim(x)} ${u(y + 1)}`);
	}
	for (let k = raio - 1; k >= 0; k--) {
		const x = inicio[k] ?? 0;
		pontos.push(`${fim(x)} ${fim(k + 1)}`, `${fim(x)} ${fim(k)}`);
	}
	for (let k = 0; k < raio; k++) {
		const x = inicio[k] ?? 0;
		pontos.push(`${u(x)} ${fim(k)}`, `${u(x)} ${fim(k + 1)}`);
	}
	for (let y = raio - 1; y >= 0; y--) {
		const x = inicio[y] ?? 0;
		pontos.push(`${u(x)} ${u(y + 1)}`, `${u(x)} ${u(y)}`);
	}
	return `polygon(${pontos.join(", ")})`;
}

const CANTOS = [
	{ lugar: "left-0 top-0", h: false, v: false },
	{ lugar: "right-0 top-0", h: true, v: false },
	{ lugar: "bottom-0 left-0", h: false, v: true },
	{ lugar: "right-0 bottom-0", h: true, v: true },
];

/**
 * Moldura de cantos arredondados em pixel: os anéis retos são sombras
 * internas, os cantos são sprites com os mesmos anéis no arco, e o
 * clip-path corta o que fica de fora do arco. A sombra projetada fica no
 * invólucro, porque o clip-path cortaria a dela.
 */
export function Moldura({
	aneis,
	raio,
	fundo,
	feltro = false,
	sombra = true,
	titulo,
	espaco = aneis.length + 2,
	className = "",
	interior = "",
	children,
}: {
	aneis: string[];
	raio: number;
	fundo?: string;
	feltro?: boolean;
	sombra?: boolean;
	titulo?: ReactNode;
	espaco?: number;
	className?: string;
	interior?: string;
	children: ReactNode;
}) {
	const canto = mapaCanto(aneis, raio);
	const estilo: CSSProperties & Record<`--${string}`, string> = {
		clipPath: recorte(raio),
		background: fundo ?? (feltro ? v("feltro") : "transparent"),
		boxShadow: aneis
			.map((cor, i) => `inset 0 0 0 calc(var(--u) * ${i + 1}) ${cor}`)
			.join(", "),
		// Com placa de título, o conteúdo começa logo abaixo da metade de dentro
		// dela (a placa tem ALTURA_PLACA e fica centrada na borda de cima).
		padding: `calc(var(--u) * ${titulo ? Math.max(espaco, ALTURA_PLACA / 2 + 1) : espaco}) calc(var(--u) * ${espaco + 1}) calc(var(--u) * ${espaco})`,
	};
	if (feltro) estilo["--sombra"] = v("feltro-sombra");
	return (
		<div
			className={`relative flex flex-col ${sombra ? "pp-sombra-grande" : ""} ${titulo ? "mt-[calc(var(--u)*9)]" : ""} ${className}`}
		>
			<div className={`relative min-h-0 flex-1 ${interior}`} style={estilo}>
				{CANTOS.map((c) => (
					<span
						key={c.lugar}
						className={`pointer-events-none absolute ${c.lugar}`}
					>
						<Grade mapa={espelhar(canto, c.h, c.v)} />
					</span>
				))}
				{children}
			</div>
			{titulo && (
				<div
					className="absolute inset-x-0 flex justify-center"
					style={{ top: "calc(var(--u) * -7)" }}
				>
					{titulo}
				</div>
			)}
		</div>
	);
}

/**
 * Altura da placa de título, em pixels da arte: 2 anéis e 3 de espaço de
 * cada lado, mais 8 de texto. A placa fica metade fora, metade dentro da
 * moldura, e o conteúdo começa logo abaixo dela.
 */
const ALTURA_PLACA = 18;

const PLACAS = {
	ouro: { aneis: ANEIS.placa, fundo: v("ouro"), texto: "text-contorno" },
	vermelho: {
		aneis: ANEIS.placaVermelha,
		fundo: v("vermelho-sombra"),
		texto: "text-marfim",
	},
	cinza: {
		aneis: ANEIS.placaCinza,
		fundo: v("cinza-sombra"),
		texto: "text-marfim",
	},
};

/**
 * Placa de metal com texto: títulos dos painéis e seu nome, com altura fixa;
 * "livre" deixa a altura seguir o conteúdo, como no pote. A vermelha marca a
 * sua vez; a cinza, a vez de outro.
 */
export function Placa({
	cor = "ouro",
	livre = false,
	className = "",
	children,
}: {
	cor?: keyof typeof PLACAS;
	livre?: boolean;
	className?: string;
	children: ReactNode;
}) {
	const placa = PLACAS[cor];
	return (
		<Moldura
			aneis={placa.aneis}
			raio={2}
			fundo={placa.fundo}
			espaco={3}
			className={className}
			interior={`flex items-center gap-2 whitespace-nowrap leading-none ${placa.texto}`}
		>
			<div
				className={`flex items-center gap-2 ${livre ? "" : "text-detalhe md:text-corpo"}`}
				style={{
					[livre ? "minHeight" : "height"]: "calc(var(--u) * 8)",
				}}
			>
				{children}
			</div>
		</Moldura>
	);
}

export type CorBotao = "ouro" | "azul" | "vermelho" | "verde" | "cinza";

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
			className={`pp-botao ${classe} whitespace-nowrap text-center leading-none ${className}`}
			disabled={disabled}
			onClick={onClick}
		>
			{children}
		</button>
	);
}

/**
 * O medalhão do jogador. A seta da vez fica por cima, fora do fluxo, no
 * espaço entre as linhas (que a mesa reserva): nunca fica embaixo do
 * medalhão nem empurra o layout. No seu lugar não há seta: a placa "sua
 * vez" e o aro de ouro já marcam a vez.
 */
export function Lugar({
	assento,
	seta = true,
}: {
	assento: Assento;
	seta?: boolean;
}) {
	return (
		<span className="relative inline-flex shrink-0">
			{seta && assento.vez && (
				<span
					className="absolute bottom-full z-10"
					style={{ left: "calc(var(--u) * 5)" }}
				>
					<Seta />
				</span>
			)}
			<Medalhao
				apelido={assento.apelido}
				cor={assento.cor}
				vez={assento.vez}
				eliminado={assento.situacao === "eliminado"}
			/>
		</span>
	);
}

/**
 * Saldo e aposta, cada um com o seu ícone, do mesmo tamanho: a bolsa é o
 * dinheiro que o jogador ainda tem; a pilha, da cor da ficha dele, é o que
 * ele já pôs na mesa nesta rodada. O seu leva rótulo e número grande; o dos
 * outros, só ícone e número, numa linha.
 */
export function Valores({
	assento,
	grande = false,
}: {
	assento: Assento;
	grande?: boolean;
}) {
	if (assento.situacao === "eliminado")
		return (
			<span className="text-detalhe text-marfim-sombra md:text-corpo">
				eliminado
			</span>
		);
	const aposta =
		assento.situacao === "saiu" ? "saiu" : dinheiro(assento.aposta);
	if (!grande)
		return (
			<span className="flex items-center gap-x-1 text-detalhe leading-none md:text-corpo">
				<Icone nome="saldo" />
				<span className="mr-2 text-ouro-claro">{dinheiro(assento.saldo)}</span>
				<IconeAposta cor={assento.cor} />
				<span>{aposta}</span>
			</span>
		);
	return (
		<span className="flex flex-wrap items-end gap-x-6 gap-y-1">
			<span className="flex flex-col">
				<span className="flex items-center gap-1 text-detalhe">
					<Icone nome="saldo" /> saldo
				</span>
				<span className="font-numero text-numero leading-none text-ouro-claro">
					{dinheiro(assento.saldo)}
				</span>
			</span>
			<span className="flex flex-col">
				<span className="flex items-center gap-1 text-detalhe">
					<IconeAposta cor={assento.cor} /> aposta
				</span>
				<span className="font-numero text-numero leading-none">{aposta}</span>
			</span>
		</span>
	);
}

type Pedido = { titulo: string; texto: string; rotulo: string; cor: CorBotao };

/**
 * As ações da vez (APO), cada uma com o modal de confirmação (CONF-02).
 * Fora da vez, os botões ficam apagados; de quem é a vez, a placa do seu
 * lugar diz.
 */
export function Acoes({ lista }: { lista: Assento[] }) {
	const eu = lista[0];
	const minhaVez = eu?.vez ?? false;
	const maior = maiorAposta(lista);
	const cobrir = maior - (eu?.aposta ?? 0);
	const aumentar = maior * 2;
	const [pedido, setPedido] = useState<Pedido | null>(null);

	return (
		<div className="flex flex-col gap-2">
			<div className="grid grid-cols-2 gap-x-3 gap-y-1 md:grid-cols-4">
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
				<Confirmacao pedido={pedido} aoFechar={() => setPedido(null)} />
			)}
		</div>
	);
}

function Confirmacao({
	pedido,
	aoFechar,
}: {
	pedido: Pedido;
	aoFechar: () => void;
}) {
	const voltar = useRef<HTMLDivElement>(null);
	useEffect(() => {
		voltar.current?.querySelector("button")?.focus();
	}, []);
	return (
		<div
			role="alertdialog"
			aria-modal="true"
			aria-label={pedido.titulo}
			className="fixed inset-0 z-40 flex items-center justify-center bg-contorno/70 p-4"
			onKeyDown={(e) => e.key === "Escape" && aoFechar()}
		>
			<Moldura
				aneis={ANEIS.painel}
				raio={6}
				feltro
				className="w-full max-w-md"
				titulo={<Placa>Confirmar</Placa>}
				interior="flex flex-col gap-4 text-center"
			>
				<h2 className="pp-texto-contorno font-titulo text-titulo text-ouro-claro">
					{pedido.titulo}
				</h2>
				<p>{pedido.texto}</p>
				<div ref={voltar} className="grid grid-cols-2 gap-3">
					<Botao cor="cinza" onClick={aoFechar}>
						Voltar
					</Botao>
					<Botao cor={pedido.cor} onClick={aoFechar}>
						{pedido.rotulo}
					</Botao>
				</div>
			</Moldura>
		</div>
	);
}
