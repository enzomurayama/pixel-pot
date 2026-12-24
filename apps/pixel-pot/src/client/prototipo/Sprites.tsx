/*
 * Sprites do protótipo visual (E-06), desenhados em código na grade de 16×16
 * (VIS-04). Cada pixel tem o tamanho --u, então a escala é sempre inteira:
 * 2x no celular, 3x no tablet e 4x no notebook. Só cores do tema.
 */

type Pixel = { x: number; y: number; cor: string };

const C = {
	escuro: "var(--color-escuro)",
	texto: "var(--color-texto)",
	ouro: "var(--color-ouro)",
	ouroClaro: "var(--color-ouro-claro)",
	ouroEscuro: "var(--color-ouro-escuro)",
} as const;

export type CorFicha = "vermelho" | "azul" | "verde" | "ouro" | "neutro";

const FICHA: Record<CorFicha, { base: string; escura: string }> = {
	vermelho: {
		base: "var(--color-vermelho)",
		escura: "var(--color-vermelho-escuro)",
	},
	azul: { base: "var(--color-azul)", escura: "var(--color-azul-escuro)" },
	verde: { base: "var(--color-verde)", escura: "var(--color-verde-escuro)" },
	ouro: { base: "var(--color-ouro)", escura: "var(--color-ouro-escuro)" },
	neutro: {
		base: "var(--color-painel-claro)",
		escura: "var(--color-painel)",
	},
};

/** Desenha uma lista de pixels num SVG de largura × altura pixels da arte. */
function Grade({
	largura,
	altura,
	pixels,
	className = "",
	rotulo,
}: {
	largura: number;
	altura: number;
	pixels: Pixel[];
	className?: string;
	rotulo?: string;
}) {
	return (
		<svg
			viewBox={`0 0 ${largura} ${altura}`}
			shapeRendering="crispEdges"
			role={rotulo ? "img" : undefined}
			aria-label={rotulo}
			aria-hidden={rotulo ? undefined : true}
			className={`shrink-0 ${className}`}
			style={{
				width: `calc(var(--u) * ${largura})`,
				height: `calc(var(--u) * ${altura})`,
			}}
		>
			{pixels.map(({ x, y, cor }) => (
				<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={cor} />
			))}
		</svg>
	);
}

/** Converte linhas de texto em pixels: cada letra é uma cor da legenda. */
function deTexto(linhas: string[], legenda: Record<string, string>): Pixel[] {
	const pixels: Pixel[] = [];
	linhas.forEach((linha, y) => {
		[...linha].forEach((letra, x) => {
			const cor = legenda[letra];
			if (cor) pixels.push({ x, y, cor });
		});
	});
	return pixels;
}

/** Ficha vista de cima: aro com listras claras, anel interno e um losango. */
function pixelsDaFicha(cor: CorFicha): Pixel[] {
	const { base, escura } = FICHA[cor];
	const lista: Pixel[] = [];
	for (let y = 0; y < 16; y++) {
		for (let x = 0; x < 16; x++) {
			const dx = x - 7.5;
			const dy = y - 7.5;
			const d = Math.hypot(dx, dy);
			if (d > 7.7) continue;
			let pinta: string = base;
			if (d > 6.7) pinta = C.escuro;
			else if (d > 5.1) {
				const setor = Math.floor(
					((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 12,
				);
				pinta = setor % 2 === 0 ? C.texto : base;
			} else if (d > 4.1) pinta = escura;
			else if (Math.abs(dx) + Math.abs(dy) <= 2.6) pinta = C.texto;
			lista.push({ x, y, cor: pinta });
		}
	}
	return lista;
}

export function Ficha({
	cor = "vermelho",
	className,
}: {
	cor?: CorFicha;
	className?: string;
}) {
	return (
		<Grade
			largura={16}
			altura={16}
			pixels={pixelsDaFicha(cor)}
			{...(className ? { className } : {})}
		/>
	);
}

/** Uma pilha de fichas vistas de lado, de baixo para cima. */
export function Pilha({ cores }: { cores: CorFicha[] }) {
	const altura = 2 + cores.length * 3;
	const pixels: Pixel[] = [];
	cores.forEach((cor, i) => {
		const { base, escura } = FICHA[cor];
		const topo = altura - 5 - i * 3;
		for (let x = 0; x < 14; x++) {
			const borda = x === 0 || x === 13;
			// Topo da ficha, as listras na lateral e a sombra de baixo.
			pixels.push({ x, y: topo, cor: borda ? C.escuro : base });
			pixels.push({
				x,
				y: topo + 1,
				cor: borda ? C.escuro : x % 4 === 1 ? C.texto : base,
			});
			pixels.push({ x, y: topo + 2, cor: borda ? C.escuro : escura });
		}
	});
	for (let x = 1; x < 13; x++) {
		pixels.push({ x, y: altura - 2, cor: C.escuro });
	}
	return <Grade largura={14} altura={altura} pixels={pixels} />;
}

const COROA = [
	"O...O...O",
	"OYO.Y.OYO",
	"OYYOYOYYO",
	"OYYYYYYYO",
	"ODDDDDDDO",
	"OOOOOOOOO",
];

/** A coroa do líder. */
export function Coroa() {
	return (
		<Grade
			largura={9}
			altura={6}
			rotulo="líder"
			pixels={deTexto(COROA, { O: C.escuro, Y: C.ouro, D: C.ouroEscuro })}
		/>
	);
}

const CANTO = [
	"OOOOO...",
	"OYYYYO..",
	"OYDDYO..",
	"OYDOOO..",
	"OYYO....",
	".OO.....",
	"........",
	"........",
];

/** Ornamento de canto da moldura dourada, espelhado para cada canto. */
export function Canto({
	posicao,
}: {
	posicao: "cima-esq" | "cima-dir" | "baixo-esq" | "baixo-dir";
}) {
	const espelhaX = posicao.endsWith("dir");
	const espelhaY = posicao.startsWith("baixo");
	const pixels = deTexto(CANTO, {
		O: C.escuro,
		Y: C.ouroClaro,
		D: C.ouroEscuro,
	}).map(({ x, y, cor }) => ({
		x: espelhaX ? 7 - x : x,
		y: espelhaY ? 7 - y : y,
		cor,
	}));
	const lugar = {
		"cima-esq": "left-0 top-0",
		"cima-dir": "right-0 top-0",
		"baixo-esq": "bottom-0 left-0",
		"baixo-dir": "right-0 bottom-0",
	}[posicao];
	return (
		<span
			className={`pointer-events-none absolute ${lugar}`}
			style={{ margin: "calc(var(--u) * -3)" }}
		>
			<Grade largura={8} altura={8} pixels={pixels} />
		</span>
	);
}

const BRASAO = [
	"........OO........",
	".......OYYO.......",
	"......OYDDYO......",
	".OO..OYDYYDYO..OO.",
	"OYYOOYDYOOYDYOOYYO",
	"OYDYYDYO..OYDYYDYO",
	".OYDDYO....OYDDYO.",
	"..OOOO......OOOO..",
];

/** O brasão em cima das molduras principais. */
export function Brasao() {
	return (
		<span
			className="pointer-events-none absolute left-1/2 -translate-x-1/2"
			style={{ top: "calc(var(--u) * -9)" }}
		>
			<Grade
				largura={18}
				altura={8}
				pixels={deTexto(BRASAO, {
					O: C.escuro,
					Y: C.ouroClaro,
					D: C.ouroEscuro,
				})}
			/>
		</span>
	);
}

/** Os quatro cantos e, se pedido, o brasão de uma moldura dourada. */
export function Ornamentos({ brasao = false }: { brasao?: boolean }) {
	return (
		<>
			<Canto posicao="cima-esq" />
			<Canto posicao="cima-dir" />
			<Canto posicao="baixo-esq" />
			<Canto posicao="baixo-dir" />
			{brasao && <Brasao />}
		</>
	);
}

/** Medalhão do jogador: uma ficha lisa da cor do assento, com a inicial. */
export function Medalhao({
	apelido,
	cor,
	destaque = false,
}: {
	apelido: string;
	cor: CorFicha;
	destaque?: boolean;
}) {
	const { base, escura } = FICHA[cor];
	const pixels: Pixel[] = [];
	for (let y = 0; y < 16; y++) {
		for (let x = 0; x < 16; x++) {
			const d = Math.hypot(x - 7.5, y - 7.5);
			if (d > 7.7) continue;
			const pinta =
				d > 6.7
					? destaque
						? C.ouro
						: C.escuro
					: d > 5.7
						? escura
						: x + y < 10 && d > 4.5
							? C.texto
							: base;
			pixels.push({ x, y, cor: pinta });
		}
	}
	return (
		<span className="relative inline-flex items-center justify-center">
			<Grade largura={16} altura={16} pixels={pixels} />
			<span className="absolute font-numero text-corpo text-texto [text-shadow:var(--u)_var(--u)_0_var(--color-escuro)]">
				{[...apelido][0]}
			</span>
		</span>
	);
}
