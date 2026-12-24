/*
 * Sprites do protótipo visual (E-06), desenhados em código (VIS-04). Cada
 * pixel da arte tem o tamanho --u, então a escala é sempre inteira e a
 * mesma para tudo na tela. O estilo segue as referências do dono: contorno
 * escuro de 1 pixel, rampa de cores por material (a sombra puxa para o
 * vermelho ou o roxo, a luz para o amarelo), brilho especular e, com a
 * classe pp-sombra, a sombra projetada no tom escuro da superfície.
 *
 * Tamanhos: todos os ícones ocupam o mesmo bloco de 10×10 (cabe num bloco
 * de 16×16 da grade, VIS-04) e preenchem o bloco por igual, para ficarem
 * com o mesmo peso ao lado do número. Os valores dos outros jogadores usam
 * a bolsa e a pilha num bloco de 8×8 (pedido do dono). O medalhão tem
 * 20×20 (o seu e o do lobby) ou 16×16 (os outros, na mesa).
 */

type Mapa = (string | null)[][];

const v = (nome: string) => `var(--color-${nome})`;

const CONTORNO = v("contorno");

/** As 10 cores de ficha, uma por jogador, sorteadas ao entrar na sala. */
export const CORES_FICHA = [
	"vermelho",
	"ouro",
	"lima",
	"verde",
	"ciano",
	"azul",
	"roxo",
	"rosa",
	"marrom",
	"branco",
] as const;

export type CorFicha = (typeof CORES_FICHA)[number];

type Rampa = { profundo: string; sombra: string; base: string; claro: string };

function rampa(cor: CorFicha): Rampa {
	const t = (tom: string) => v(`ficha-${cor}-${tom}`);
	return {
		profundo: t("profundo"),
		sombra: t("sombra"),
		base: t("base"),
		claro: t("claro"),
	};
}

/** As listras da borda: marfim; na ficha branca, vermelhas. */
function listras(cor: CorFicha) {
	return cor === "branco"
		? { luz: v("ficha-vermelho-base"), sombra: v("ficha-vermelho-sombra") }
		: { luz: v("marfim"), sombra: v("marfim-escuro") };
}

/** O cinza de quem foi eliminado: liso, sem listras. */
const APAGADA: Rampa = {
	profundo: v("cinza-profundo"),
	sombra: v("cinza-sombra"),
	base: v("cinza"),
	claro: v("cinza-claro"),
};

function novoMapa(largura: number, altura: number): Mapa {
	return Array.from({ length: altura }, () =>
		Array.from({ length: largura }, () => null),
	);
}

function pintar(m: Mapa, x: number, y: number, cor: string): void {
	const linha = m[y];
	if (linha && x >= 0 && x < linha.length) linha[x] = cor;
}

/** Um pixel de contorno em volta de tudo o que foi pintado (vizinhos em cruz). */
function contornar(m: Mapa, cor: string | null = CONTORNO): Mapa {
	const altura = m.length + 2;
	const largura = (m[0]?.length ?? 0) + 2;
	const saida = novoMapa(largura, altura);
	const em = (x: number, y: number) => m[y - 1]?.[x - 1] ?? null;
	for (let y = 0; y < altura; y++) {
		for (let x = 0; x < largura; x++) {
			const proprio = em(x, y);
			if (proprio) pintar(saida, x, y, proprio);
			else if (
				cor &&
				(em(x - 1, y) || em(x + 1, y) || em(x, y - 1) || em(x, y + 1))
			)
				pintar(saida, x, y, cor);
		}
	}
	return saida;
}

/** Converte linhas de texto num mapa: cada letra é uma cor da legenda. */
function deTexto(linhas: string[], legenda: Record<string, string>): Mapa {
	return linhas.map((linha) =>
		[...linha].map((letra) => legenda[letra] ?? null),
	);
}

/** Copia um mapa sobre outro, a partir de (dx, dy). */
function colar(destino: Mapa, origem: Mapa, dx: number, dy: number): void {
	origem.forEach((linha, y) => {
		linha.forEach((cor, x) => {
			if (cor) pintar(destino, x + dx, y + dy, cor);
		});
	});
}

/** Desenha um mapa num SVG; pixels vizinhos da mesma cor viram um retângulo. */
export function Grade({
	mapa,
	className = "",
	rotulo,
}: {
	mapa: Mapa;
	className?: string;
	rotulo?: string;
}) {
	const altura = mapa.length;
	const largura = mapa[0]?.length ?? 0;
	const retangulos: { x: number; y: number; w: number; cor: string }[] = [];
	mapa.forEach((linha, y) => {
		let x = 0;
		while (x < linha.length) {
			const cor = linha[x];
			let w = 1;
			while (cor && linha[x + w] === cor) w++;
			if (cor) retangulos.push({ x, y, w, cor });
			x += w;
		}
	});
	return (
		<svg
			viewBox={`0 0 ${largura} ${altura}`}
			shapeRendering="crispEdges"
			role={rotulo ? "img" : undefined}
			aria-label={rotulo}
			aria-hidden={rotulo ? undefined : true}
			className={`block shrink-0 ${className}`}
			style={{
				width: `calc(var(--u) * ${largura})`,
				height: `calc(var(--u) * ${altura})`,
			}}
		>
			{rotulo && <title>{rotulo}</title>}
			{retangulos.map(({ x, y, w, cor }) => (
				<rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} fill={cor} />
			))}
		</svg>
	);
}

/*
 * Fichas em perspectiva: o topo é uma elipse com listras na borda, e cada
 * ficha embaixo mostra só a lateral, com listras e uma linha escura de
 * separação. A luz vem de cima e da esquerda, então a direita escurece.
 */
function mapaPilha(
	cor: CorFicha,
	quantas: number,
	largura: number,
	espessura: number,
): Mapa {
	const r = rampa(cor);
	const l = listras(cor);
	const a = largura / 2;
	const b = largura / 4;
	const altura = Math.round(b * 2) + quantas * espessura;
	const m = novoMapa(largura, altura);
	const posicao = (x: number, y: number, oy: number) => ({
		nx: (x + 0.5 - a) / a,
		ny: (y + 0.5 - oy - b) / b,
	});
	for (let i = 0; i < quantas; i++) {
		const oy = (quantas - 1 - i) * espessura;
		// A lateral: as elipses deslocadas para baixo, da mais baixa (a linha
		// escura de separação) para a mais alta, cada uma por cima da anterior.
		for (let s = espessura; s >= 1; s--) {
			for (let y = 0; y < altura; y++) {
				for (let x = 0; x < largura; x++) {
					const { nx, ny } = posicao(x, y, oy + s);
					if (nx * nx + ny * ny > 1) continue;
					const direita = nx > 0.45;
					let pinta: string;
					if (s === espessura) pinta = r.profundo;
					else if ((x + i * 3) % 6 < 2) pinta = direita ? l.sombra : l.luz;
					else pinta = direita ? r.sombra : nx < -0.6 ? r.claro : r.base;
					pintar(m, x, y, pinta);
				}
			}
		}
		// O topo, pintado por cima da lateral.
		for (let y = 0; y < altura; y++) {
			for (let x = 0; x < largura; x++) {
				const { nx, ny } = posicao(x, y, oy);
				const d = Math.hypot(nx, ny);
				if (d > 1) continue;
				let pinta = r.base;
				if (d > 0.7) {
					const setor = Math.floor(
						((Math.atan2(ny, nx) + Math.PI) / (2 * Math.PI)) * 8,
					);
					pinta = setor % 2 === 0 ? l.luz : nx + ny > 0.4 ? r.sombra : r.base;
				} else if (d > 0.45) pinta = r.sombra;
				if (d <= 0.45 && nx + ny < -0.2) pinta = r.claro;
				pintar(m, x, y, pinta);
			}
		}
	}
	return m;
}

/**
 * Centraliza um desenho no bloco dos ícones: 10×10, ou 8×8 nos pequenos
 * (os valores dos outros jogadores). Um desenho maior aumenta o bloco.
 */
function noBloco(m: Mapa, lado = 10): Mapa {
	const largura = Math.max(lado, m[0]?.length ?? 0);
	const altura = Math.max(lado, m.length);
	const bloco = novoMapa(largura, altura);
	const dx = Math.floor((largura - (m[0]?.length ?? 0)) / 2);
	const dy = Math.floor((altura - m.length) / 2);
	colar(bloco, m, dx, dy);
	return bloco;
}

/** O ícone da aposta: uma pilha de fichas da cor do jogador. */
export function IconeAposta({
	cor,
	pequeno = false,
}: {
	cor: CorFicha;
	pequeno?: boolean;
}) {
	return (
		<Grade
			mapa={
				pequeno
					? noBloco(contornar(mapaPilha(cor, 2, 6, 2)), 8)
					: noBloco(contornar(mapaPilha(cor, 2, 8, 2)))
			}
			rotulo="aposta"
			className="pp-sombra"
		/>
	);
}

/*
 * O pote: uma pilha por jogador que apostou, da cor da ficha dele, com
 * altura pela aposta. As pilhas alternam entre a fileira de trás e a da
 * frente, para caberem 10 sem ficar largo demais.
 */
export function Pote({
	apostas,
	baixo = false,
	className = "",
}: {
	apostas: { cor: CorFicha; valor: number }[];
	/** Pilhas pequenas e baixas, para caber numa linha ao lado do valor. */
	baixo?: boolean;
	className?: string;
}) {
	const maior = Math.max(1, ...apostas.map((a) => a.valor));
	const pilhas = apostas
		.filter((a) => a.valor > 0)
		.map((a, i) => {
			if (baixo) {
				const quantas = Math.max(1, Math.round((a.valor / maior) * 3));
				const mapa = contornar(mapaPilha(a.cor, quantas, 10, 2));
				return { mapa, x: i * 7, base: i % 2 === 1 ? 0 : 3 };
			}
			const quantas = Math.max(2, Math.round((a.valor / maior) * 7));
			const mapa = contornar(mapaPilha(a.cor, quantas, 14, 3));
			return { mapa, x: i * 9, base: i % 2 === 1 ? 0 : 6 };
		})
		// As de trás (mais altas na tela) primeiro, as da frente por cima.
		.sort((p, q) => q.base - p.base);
	if (pilhas.length === 0) return null;
	const largura = Math.max(
		...pilhas.map((p) => p.x + (p.mapa[0]?.length ?? 0)),
	);
	const altura = Math.max(...pilhas.map((p) => p.mapa.length + p.base));
	const m = novoMapa(largura, altura);
	for (const p of pilhas)
		colar(m, p.mapa, p.x, altura - p.base - p.mapa.length);
	return <Grade mapa={m} className={`pp-sombra ${className}`} />;
}

const LEGENDA: Record<string, string> = {
	O: CONTORNO,
	B: v("ouro-brilho"),
	Y: v("ouro-claro"),
	G: v("ouro"),
	R: v("ouro-sombra"),
	P: v("couro-sombra"),
	M: v("couro"),
	L: v("couro-claro"),
	H: v("couro-brilho"),
	C: v("vermelho"),
	c: v("vermelho-sombra"),
	V: v("vidro"),
	W: v("marfim"),
	A: v("azul"),
	T: v("azul-claro"),
	K: v("cinza-sombra"),
	k: v("cinza"),
	J: v("cinza-claro"),
	I: v("cinza-brilho"),
	E: v("verde"),
	e: v("verde-profundo"),
	D: v("verde-claro"),
};

const icone = (linhas: string[]) => deTexto(linhas, LEGENDA);

/** A seta circular do "Gira a mesa", sombreada pela posição. */
function mapaGira(): Mapa {
	const forma = [
		"..XXXX.X",
		".XX..XXX",
		"XX...XXX",
		"X.......",
		"X......X",
		"XX....XX",
		".XX..XX.",
		"..XXXX..",
	];
	const m = forma.map((linha, y) =>
		[...linha].map((c, x) =>
			c === "X"
				? x + y < 5
					? v("azul-claro")
					: x + y > 9
						? v("azul-sombra")
						: v("azul")
				: null,
		),
	);
	return contornar(m);
}

const ICONES = {
	saldo: icone([
		"..OOOOOO..",
		".OYBYYGRO.",
		".OOMLMPOO.",
		"..OCCCcO..",
		".OLMMMMPO.",
		"OLHLMMMMPO",
		"OLHMMMMMPO",
		"OLMMMMMMPO",
		"OMMMMMMPPO",
		".OOOOOOOO.",
	]),
	moeda: icone([
		"...OOOO...",
		".OOYYYGOO.",
		".OYBYYGGO.",
		"OYBYGGGGRO",
		"OYYGYYGGRO",
		"OYYGYYGGRO",
		"OGGGGGGRRO",
		".OGGGGRRO.",
		".OORRRROO.",
		"...OOOO...",
	]),
	// A chave do líder: argola vazada, haste fina e dentes (decisão do dono).
	chave: icone([
		"..OOO.....",
		".OYBYO....",
		"OYOOOGOOO.",
		"OBO.OGYYGO",
		"OGOOORORRO",
		".OGRROORO.",
		"..OOO..O..",
	]),
	prazo: icone([
		".OOOOOOOO.",
		".OMLLLLPO.",
		"..OVVVVO..",
		"..OYYYYO..",
		"...OYYO...",
		"...OVVO...",
		"..OVYYVO..",
		"..OYYYYO..",
		".OMLLLLPO.",
		".OOOOOOOO.",
	]),
	espelho: icone([
		"..OOOOOO..",
		".OYYYYYGO.",
		"OYWVVVVTRO",
		"OYVWVVVTRO",
		"OYVVVVTTRO",
		"OGVVVTTTRO",
		".OGRRRRRO.",
		"..OOGROO..",
		"...OGRO...",
		"...OOOO...",
	]),
	gira: mapaGira(),
	// O saldo menor, para os assentos dos outros: 8×8.
	saldoPequeno: icone([
		".OOOOOO.",
		".OYBYGO.",
		"..OCcO..",
		".OLMMPO.",
		"OLHMMMPO",
		"OLMMMMPO",
		"OMMMMPPO",
		".OOOOOO.",
	]),
} as const;

export type NomeIcone = keyof typeof ICONES;

const ROTULO: Record<NomeIcone, string> = {
	saldo: "saldo",
	saldoPequeno: "saldo",
	moeda: "preço",
	chave: "líder",
	prazo: "prazo do turno",
	espelho: "Espelho",
	gira: "Gira a mesa",
};

/**
 * Um ícone do bloco de 10×10, com a sombra na superfície embaixo. O
 * pequeno, no bloco de 8×8, só existe para o saldo (saldoPequeno).
 */
export function Icone({
	nome,
	pequeno = false,
}: {
	nome: NomeIcone;
	pequeno?: boolean;
}) {
	return (
		<Grade
			mapa={noBloco(ICONES[nome], pequeno ? 8 : 10)}
			rotulo={ROTULO[nome]}
			className="pp-sombra"
		/>
	);
}

/** A chave do líder da sala. */
export function IconeLider() {
	return <Icone nome="chave" />;
}

const SETA = icone([
	"OOOOOOOOOO",
	"OBYYYYYYRO",
	".OYYYYYRO.",
	"..OYYYRO..",
	"...OYRO...",
	"....OO....",
]);

/** A seta menor, para a placa "sua vez" (o dono achou a outra grande). */
const SETA_PEQUENA = icone([
	"OOOOOOO",
	"OBYYYRO",
	".OYYRO.",
	"..ORO..",
	"...O...",
]);

/** A seta de quem joga agora; pula se o aparelho permitir movimento. */
export function Seta({ pequena = false }: { pequena?: boolean }) {
	return (
		<Grade mapa={pequena ? SETA_PEQUENA : SETA} className="pp-pulo pp-sombra" />
	);
}

/**
 * Medalhão do jogador: a ficha dele vista de cima, com a inicial. Na vez
 * dele, o contorno vira ouro. Eliminado, a ficha fica cinza e lisa.
 */
export function Medalhao({
	apelido,
	cor,
	vez = false,
	eliminado = false,
	pequeno = false,
}: {
	apelido: string;
	cor: CorFicha;
	vez?: boolean;
	eliminado?: boolean;
	pequeno?: boolean;
}) {
	// 16 pixels de diâmetro (o seu e o lobby) ou 12 (os outros na mesa).
	const n = pequeno ? 12 : 16;
	const k = n / 16;
	const r = eliminado ? APAGADA : rampa(cor);
	const l = listras(cor);
	const m = novoMapa(n, n);
	for (let y = 0; y < n; y++) {
		for (let x = 0; x < n; x++) {
			const dx = x + 0.5 - n / 2;
			const dy = y + 0.5 - n / 2;
			const d = Math.hypot(dx, dy);
			if (d > n / 2 - 0.1) continue;
			const escuro = dx + dy > 3 * k;
			let pinta: string;
			if (d > n / 2 - 2) {
				const setor = Math.floor(
					((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 8,
				);
				const listra = !eliminado && setor % 2 === 0;
				if (listra) pinta = escuro ? l.sombra : l.luz;
				else pinta = escuro ? r.sombra : r.base;
			} else if (d > n / 2 - 3) pinta = r.profundo;
			else if (dx + dy < -4.5 * k && d > 3 * k) pinta = r.claro;
			else if (dx + dy > 5 * k) pinta = r.sombra;
			else pinta = r.base;
			pintar(m, x, y, pinta);
		}
	}
	const mapa = contornar(
		contornar(m, vez ? v("ouro-claro") : CONTORNO),
		vez ? CONTORNO : null,
	);
	return (
		<span className="relative inline-flex shrink-0 items-center justify-center">
			<Grade mapa={mapa} className="pp-sombra" />
			{/* A inicial repete o nome, que vem ao lado: o leitor de tela pula. */}
			<span
				aria-hidden
				className={`pp-texto-contorno absolute font-numero ${pequeno ? "text-legenda" : "text-corpo"} ${eliminado ? "text-cinza-brilho" : "text-marfim"}`}
			>
				{[...apelido][0]}
			</span>
		</span>
	);
}

/*
 * Cantos arredondados das molduras: os mesmos anéis das bordas retas, mas
 * seguindo um arco de raio "raio". O canto é desenhado para o de cima, à
 * esquerda, e espelhado para os outros.
 */
export function mapaCanto(aneis: string[], raio: number): Mapa {
	const m = novoMapa(raio, raio);
	for (let y = 0; y < raio; y++) {
		for (let x = 0; x < raio; x++) {
			const d = raio - Math.hypot(raio - x - 0.5, raio - y - 0.5);
			const anel = d >= 0 ? aneis[Math.floor(d)] : undefined;
			if (anel) pintar(m, x, y, anel);
		}
	}
	return m;
}

/** Em cada linha do canto, onde a moldura começa (para o clip-path). */
export function inicioDoCanto(raio: number): number[] {
	return Array.from({ length: raio }, (_, y) => {
		for (let x = 0; x < raio; x++) {
			if (Math.hypot(raio - x - 0.5, raio - y - 0.5) <= raio) return x;
		}
		return raio;
	});
}

export function espelhar(
	m: Mapa,
	horizontal: boolean,
	vertical: boolean,
): Mapa {
	const linhas = vertical ? [...m].reverse() : m;
	return linhas.map((linha) => (horizontal ? [...linha].reverse() : linha));
}
