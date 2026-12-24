import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useId,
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
	carta: ["contorno", "papel-sombra"].map(v),
};

/**
 * A linha da costura do seu cartão, de couro (decisão do dono). O dono
 * quer a costura perto da cor do couro, quase se fundindo, como uma
 * costura de verdade. Da mais visível à mais fundida.
 */
export const COSTURAS = [
	{ id: "marfim", nome: "Marfim (antiga)", linha: "linha-marfim" },
	{ id: "caramelo", nome: "Caramelo (atual)", linha: "linha-caramelo" },
	{ id: "couro", nome: "Couro", linha: "linha-couro" },
	{ id: "rosada", nome: "Rosada", linha: "linha-rosada" },
	{ id: "fundida", nome: "Quase fundida", linha: "linha-fundida" },
] as const;

export type Costura = (typeof COSTURAS)[number]["id"];

/** O seu cartão: a almofada de couro da beira da mesa, com costura. */
export function estiloCartao(costura: Costura): {
	aneis: string[];
	fundo: string;
	costura: string;
} {
	const escolhida = COSTURAS.find((c) => c.id === costura) ?? COSTURAS[1];
	return {
		aneis: ["contorno", "couro-claro", "couro"].map(v),
		fundo: v("couro-sombra"),
		costura: v(escolhida.linha),
	};
}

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
 * A placa de título tem a altura da linha de texto (28 px) mais 2 anéis e
 * 2 pixels de espaço de cada lado. Fica centrada na borda de cima da
 * moldura: metade fora, metade dentro, e o conteúdo começa logo abaixo.
 */
const ALTURA_PLACA = "(var(--text-corpo) + var(--u) * 8)";

/** A placa pequena do lobby: 8 pixels de texto e 3 de cada lado. */
export const ALTURA_PLACA_PEQUENA = "(var(--u) * 14)";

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
	alturaTitulo = ALTURA_PLACA,
	espaco = aneis.length + 2,
	preenchimento,
	costura,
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
	/** A altura da placa do título, em CSS, para o conteúdo começar abaixo. */
	alturaTitulo?: string;
	espaco?: number;
	/** O espaço interno, em CSS; sem ele, "espaco" pixels de cada lado. */
	preenchimento?: string;
	/** A cor de uma costura tracejada logo dentro dos anéis. */
	costura?: string | undefined;
	className?: string;
	interior?: string;
	children: ReactNode;
}) {
	const canto = mapaCanto(aneis, raio);
	const lado = preenchimento ?? `calc(var(--u) * ${espaco})`;
	const estilo: CSSProperties & Record<`--${string}`, string> = {
		clipPath: recorte(raio),
		background: fundo ?? (feltro ? v("feltro") : "transparent"),
		boxShadow: aneis
			.map((cor, i) => `inset 0 0 0 calc(var(--u) * ${i + 1}) ${cor}`)
			.join(", "),
		// Com título, "preenchimento" tem de ser um valor só.
		padding: titulo
			? `max(${lado}, calc(${alturaTitulo} / 2 + var(--u) * 3)) ${lado} ${lado}`
			: lado,
	};
	if (feltro) estilo["--sombra"] = v("feltro-sombra");
	return (
		<div
			className={`relative flex flex-col ${sombra ? "pp-sombra-grande" : ""} ${className}`}
			style={titulo ? { marginTop: `calc(${alturaTitulo} / 2)` } : undefined}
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
				{costura && (
					<span
						aria-hidden
						className="pointer-events-none absolute"
						style={{
							inset: `calc(var(--u) * ${aneis.length + 2})`,
							border: `var(--u) dashed ${costura}`,
						}}
					/>
				)}
				{children}
			</div>
			{titulo && (
				<div
					className="absolute inset-x-0 flex justify-center"
					style={{ top: `calc(${alturaTitulo} / -2)` }}
				>
					{titulo}
				</div>
			)}
		</div>
	);
}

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
	/*
	 * As placas da sua vez, para a seta de ouro aparecer: cores que não são
	 * de nenhuma ação (o azul é Passar, o verde Cobrir, o vermelho Sair).
	 * Roxa: o complemento do ouro, texto em ouro (5,4:1). Marfim: o papel
	 * das cartas, texto escuro (16,9:1); a seta se destaca pelo contorno.
	 * Turquesa: o azul-claro com aro de vidro, texto escuro (10,3:1).
	 */
	roxa: {
		aneis: ["contorno", "ficha-roxo-claro"].map(v),
		fundo: v("ficha-roxo-base"),
		texto: "text-ouro-claro",
	},
	marfim: {
		aneis: ["contorno", "marfim-escuro"].map(v),
		fundo: v("marfim"),
		texto: "text-contorno",
	},
	turquesa: {
		aneis: ["contorno", "vidro"].map(v),
		fundo: v("azul-claro"),
		texto: "text-contorno",
	},
};

/**
 * A placa "sua vez", para o dono escolher. "Sem placa" é o mesmo sinal da
 * vez dos outros: a seta e o texto em ouro, sem retângulo.
 */
export const PLACAS_VEZ = [
	{ id: "sem", nome: "Sem placa" },
	{ id: "roxa", nome: "Roxa" },
	{ id: "marfim", nome: "Marfim" },
	{ id: "turquesa", nome: "Turquesa" },
] as const;

export type PlacaVez = (typeof PLACAS_VEZ)[number]["id"];

/**
 * Placa de metal com texto em 28 px: o seu nome e a sua vez na mesa. A
 * vermelha fica para perigo (o guia visual reserva o vermelho para perdas);
 * a sua vez tem a seta de ouro numa placa de outra cor. A pequena (títulos
 * do lobby) tem 8 pixels de texto: 18,7 px no celular, 28 px a partir do
 * tablet.
 */
export function Placa({
	cor = "ouro",
	pequena = false,
	className = "",
	children,
}: {
	cor?: keyof typeof PLACAS;
	pequena?: boolean;
	className?: string;
	children: ReactNode;
}) {
	const placa = PLACAS[cor];
	if (pequena)
		return (
			<Moldura
				aneis={placa.aneis}
				raio={2}
				fundo={placa.fundo}
				preenchimento="calc(var(--u) * 3) calc(var(--u) * 4)"
				className={`min-w-0 ${className}`}
				interior={`flex min-w-0 items-center whitespace-nowrap leading-none ${placa.texto}`}
			>
				<div
					className="flex min-w-0 items-center gap-2 text-legenda md:text-corpo"
					style={{ height: "calc(var(--u) * 8)" }}
				>
					{children}
				</div>
			</Moldura>
		);
	return (
		<Moldura
			aneis={placa.aneis}
			raio={2}
			fundo={placa.fundo}
			espaco={4}
			className={`min-w-0 ${className}`}
			interior={`flex min-w-0 items-center gap-1 whitespace-nowrap text-corpo leading-none ${placa.texto}`}
		>
			{children}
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

/** O medalhão de um assento: a ficha dele, com o aro de ouro na vez. */
export function MedalhaoDe({
	assento,
	pequeno = false,
}: {
	assento: Assento;
	pequeno?: boolean;
}) {
	return (
		<Medalhao
			apelido={assento.apelido}
			cor={assento.cor}
			vez={assento.vez}
			eliminado={assento.situacao === "eliminado"}
			pequeno={pequeno}
		/>
	);
}

/**
 * Saldo e aposta, cada um com o seu ícone, os dois do mesmo tamanho: a
 * bolsa é o dinheiro que o jogador ainda tem; a pilha, da cor da ficha
 * dele, é o que ele já pôs na mesa nesta rodada.
 *
 * Espaçamento na grade de 4 px do celular (que cresce com a escala): 4 px
 * entre o ícone e o número, 16 px entre os dois grupos. Os ícones ficam
 * numa coluna e os números noutra, alinhados à esquerda, com o centro do
 * ícone no centro dos algarismos (a Jersey 10 centraliza os algarismos na
 * linha de altura 1).
 */
export function Valores({
	assento,
	grande = false,
	linha = false,
}: {
	assento: Assento;
	grande?: boolean;
	/** Os dois valores lado a lado, numa linha só (o assento em linha). */
	linha?: boolean;
}) {
	if (assento.situacao === "eliminado")
		return <span className="text-corpo text-marfim-sombra">eliminado</span>;
	// Quem saiu da rodada fica em marfim-sombra, que passa no contraste do
	// feltro; só a arte (ícones e medalhão) é apagada.
	const saiu = assento.situacao === "saiu";
	const aposta = saiu ? "saiu" : dinheiro(assento.aposta);
	const corSaldo = saiu ? "text-marfim-sombra" : "text-ouro-claro";
	const corAposta = saiu ? "text-marfim-sombra" : "";
	const icones = saiu ? "opacity-60" : "";
	if (linha)
		return (
			<span className="pp-valor-outro flex flex-wrap items-center gap-x-(--e-item) gap-y-1 leading-none tabular-nums">
				<span className="flex items-center gap-1">
					<span className={`flex ${icones}`}>
						<Icone nome="saldo" />
					</span>
					<span className={corSaldo}>{dinheiro(assento.saldo)}</span>
				</span>
				<span className="flex items-center gap-1">
					<span className={`flex ${icones}`}>
						<IconeAposta cor={assento.cor} />
					</span>
					<span className={corAposta}>{aposta}</span>
				</span>
			</span>
		);
	if (!grande)
		return (
			<span className="pp-valor-outro grid grid-cols-[auto_auto] items-center justify-start gap-x-1 gap-y-1 leading-none tabular-nums">
				<span className={`flex ${icones}`}>
					<Icone nome="saldo" />
				</span>
				<span className={corSaldo}>{dinheiro(assento.saldo)}</span>
				<span className={`flex ${icones}`}>
					<IconeAposta cor={assento.cor} />
				</span>
				<span className={corAposta}>{aposta}</span>
			</span>
		);
	return (
		<span className="flex flex-wrap items-end gap-x-4 gap-y-1 leading-none tabular-nums">
			<span className="pp-grupo-voce">
				<span className="flex items-center gap-1 text-corpo">
					<span className={`flex ${icones}`}>
						<Icone nome="saldo" />
					</span>
					<span className="pp-rotulo-voce">saldo</span>
				</span>
				<span className={`pp-numero-voce font-numero ${corSaldo}`}>
					{dinheiro(assento.saldo)}
				</span>
			</span>
			<span className="pp-grupo-voce">
				<span className="flex items-center gap-1 text-corpo">
					<span className={`flex ${icones}`}>
						<IconeAposta cor={assento.cor} />
					</span>
					<span className="pp-rotulo-voce">aposta</span>
				</span>
				<span className={`pp-numero-voce font-numero ${corAposta}`}>
					{aposta}
				</span>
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
		<div>
			<div className="grid grid-cols-2 gap-3 md:grid-cols-4 deitado:grid-cols-2">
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
	const titulo = useId();
	return (
		<Dialogo alerta rotulo={titulo} aoFechar={aoFechar}>
			<Moldura
				aneis={ANEIS.painel}
				raio={6}
				feltro
				titulo={<Placa>Confirmar</Placa>}
				interior="flex flex-col gap-4 text-center"
			>
				<h2
					id={titulo}
					className="pp-texto-contorno font-titulo text-titulo text-ouro-claro"
				>
					{pedido.titulo}
				</h2>
				<p>{pedido.texto}</p>
				{/* Voltar vem primeiro: é ele que recebe o foco ao abrir. */}
				<div className="grid grid-cols-2 gap-3">
					<Botao cor="cinza" onClick={aoFechar}>
						Voltar
					</Botao>
					<Botao cor={pedido.cor} onClick={aoFechar}>
						{pedido.rotulo}
					</Botao>
				</div>
			</Moldura>
		</Dialogo>
	);
}

/**
 * Um modal do navegador (<dialog> com showModal): o fundo fica inerte, o
 * Tab não sai dele, o Esc fecha e o foco vai para o primeiro controle. Ao
 * fechar, o foco volta para quem o abriu.
 */
export function Dialogo({
	rotulo,
	alerta = false,
	aoFechar,
	children,
}: {
	/** O id do título do modal, que dá o nome dele. */
	rotulo: string;
	alerta?: boolean;
	aoFechar: () => void;
	children: ReactNode;
}) {
	const dialogo = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const el = dialogo.current;
		const antes =
			document.activeElement instanceof HTMLElement
				? document.activeElement
				: null;
		el?.showModal();
		return () => {
			el?.close();
			antes?.focus();
		};
	}, []);
	return (
		<dialog
			ref={dialogo}
			role={alerta ? "alertdialog" : undefined}
			aria-labelledby={rotulo}
			onCancel={(e) => {
				e.preventDefault();
				aoFechar();
			}}
			className="m-auto w-full max-w-[calc(28rem+var(--spacing)*8)] overflow-visible overscroll-contain bg-transparent p-4 text-texto backdrop:bg-contorno/70"
		>
			{children}
		</dialog>
	);
}
