/*
 * Sprites do protótipo visual (E-06), desenhados em código (VIS-04). Cada
 * pixel da arte tem o tamanho --u, então a escala é sempre inteira: 2x no
 * celular, 3x no tablet e 4x no notebook. O estilo segue as referências do
 * dono: contorno escuro de 1 pixel, rampa de cores por material (a sombra
 * puxa para o vermelho ou o roxo, a luz para o amarelo), brilho especular e,
 * com a classe pp-sombra, a sombra projetada no tom escuro da superfície.
 */

type Mapa = (string | null)[][];

const v = (nome: string) => `var(--color-${nome})`;

const CONTORNO = v("contorno");

export type CorFicha =
	"vermelho" | "azul" | "verde" | "roxo" | "ouro" | "cinza";

type Rampa = { profundo: string; sombra: string; base: string; claro: string };

const rampa = (cor: CorFicha): Rampa => ({
	profundo: v(`${cor}-profundo`),
	sombra: v(`${cor}-sombra`),
	base: v(cor),
	claro: v(`${cor}-claro`),
});

/** As listras das fichas: marfim, ou cinza claro nas apagadas. */
function listras(cor: CorFicha) {
	return cor === "cinza"
		? { luz: v("cinza-brilho"), sombra: v("cinza-claro") }
		: { luz: v("marfim"), sombra: v("marfim-escuro") };
}

function novoMapa(largura: number, altura: number): Mapa {
	return Array.from({ length: altura }, () =>
		Array.from({ length: largura }, () => null),
	);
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
			const linha = saida[y];
			if (!linha) continue;
			if (proprio) linha[x] = proprio;
			else if (
				cor &&
				(em(x - 1, y) || em(x + 1, y) || em(x, y - 1) || em(x, y + 1))
			)
				linha[x] = cor;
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
			const alvo = destino[y + dy];
			if (cor && alvo && x + dx >= 0 && x + dx < alvo.length)
				alvo[x + dx] = cor;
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
	cores: CorFicha[],
	largura: number,
	espessura: number,
): Mapa {
	const a = largura / 2;
	const b = largura / 4;
	const altura = Math.round(b * 2) + cores.length * espessura;
	const m = novoMapa(largura, altura);
	const posicao = (x: number, y: number, oy: number) => ({
		nx: (x + 0.5 - a) / a,
		ny: (y + 0.5 - oy - b) / b,
	});
	cores.forEach((cor, i) => {
		const r = rampa(cor);
		const l = listras(cor);
		const moeda = cor === "ouro";
		const oy = (cores.length - 1 - i) * espessura;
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
					else if (!moeda && (x + i * 3) % 6 < 2)
						pinta = direita ? l.sombra : l.luz;
					else pinta = direita ? r.sombra : nx < -0.6 ? r.claro : r.base;
					const linha = m[y];
					if (linha) linha[x] = pinta;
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
					if (moeda) pinta = nx + ny > 0.3 ? r.sombra : r.claro;
					else {
						const setor = Math.floor(
							((Math.atan2(ny, nx) + Math.PI) / (2 * Math.PI)) * 8,
						);
						pinta = setor % 2 === 0 ? l.luz : nx + ny > 0.4 ? r.sombra : r.base;
					}
				} else if (d > 0.45) pinta = moeda ? r.base : r.sombra;
				if (d <= 0.45 && nx + ny < -0.2) pinta = r.claro;
				const linha = m[y];
				if (linha) linha[x] = pinta;
			}
		}
	});
	return m;
}

type Monte = { cores: CorFicha[]; x: number; base: number; largura?: number };

/** Vários montes num desenho só: os de trás primeiro, cada um contornado. */
function mapaMontes(montes: Monte[]): Mapa {
	const pecas = montes
		.map((monte) => ({
			...monte,
			mapa: contornar(
				mapaPilha(
					monte.cores,
					monte.largura ?? 14,
					monte.cores[0] === "ouro" ? 2 : 3,
				),
			),
		}))
		.sort((p, q) => p.base - q.base);
	const topo = Math.min(...pecas.map((p) => p.base - p.mapa.length));
	const largura = Math.max(...pecas.map((p) => p.x + (p.mapa[0]?.length ?? 0)));
	const altura = Math.max(...pecas.map((p) => p.base)) - topo;
	const m = novoMapa(largura, altura);
	for (const p of pecas) colar(m, p.mapa, p.x, p.base - p.mapa.length - topo);
	return m;
}

const POTE = mapaMontes([
	{
		cores: ["azul", "azul", "azul", "azul", "azul", "azul", "azul"],
		x: 13,
		base: 26,
	},
	{
		cores: ["vermelho", "vermelho", "vermelho", "vermelho", "vermelho"],
		x: 1,
		base: 28,
	},
	{ cores: ["roxo", "roxo", "roxo", "roxo"], x: 23, base: 31 },
	{ cores: ["verde", "verde", "verde"], x: 8, base: 33 },
	{ cores: ["ouro", "ouro", "ouro"], x: 0, base: 36, largura: 10 },
	{ cores: ["ouro", "ouro"], x: 21, base: 37, largura: 10 },
]);

/** O pote no centro da mesa: montes de fichas e moedas soltas. */
export function Pote({ className = "" }: { className?: string }) {
	return <Grade mapa={POTE} className={`pp-sombra ${className}`} />;
}

const APOSTA = contornar(
	mapaPilha(["vermelho", "vermelho", "vermelho"], 12, 3),
);
const APOSTA_PEQUENA = contornar(
	mapaPilha(["vermelho", "vermelho", "vermelho"], 10, 2),
);

/** O ícone da aposta: uma pilha de fichas, as que o jogador já pôs na mesa. */
export function IconeAposta({ pequeno = false }: { pequeno?: boolean }) {
	return (
		<Grade
			mapa={pequeno ? APOSTA_PEQUENA : APOSTA}
			rotulo="aposta"
			className="pp-sombra"
		/>
	);
}

const COURO = {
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
};

const BOLSA = deTexto(
	[
		"....OOOO....",
		"..OOBYYGOO..",
		".OYYGYBGGRO.",
		".OMLLLMMMPO.",
		"..OPMMMMPO..",
		"...OCCCcO...",
		"..OLMMMMPO..",
		".OLHLMMMMPO.",
		"OLHLMMMMMMPO",
		"OLLMMMMMMMPO",
		"OMMMMMMMMPPO",
		".OPMMMMMPPO.",
		"..OOOOOOOO..",
	],
	COURO,
);

const BOLSA_PEQUENA = deTexto(
	[
		"..OOOO..",
		".OYBYGO.",
		".OMLMPO.",
		"..OCcO..",
		".OLMMPO.",
		"OLHMMMPO",
		"OLMMMMPO",
		"OMMMMPPO",
		".OOOOOO.",
	],
	COURO,
);

/** O ícone do saldo: a bolsa de moedas, o dinheiro que o jogador ainda tem. */
export function IconeSaldo({ pequeno = false }: { pequeno?: boolean }) {
	return (
		<Grade
			mapa={pequeno ? BOLSA_PEQUENA : BOLSA}
			rotulo="saldo"
			className="pp-sombra"
		/>
	);
}

const MOEDA = deTexto(
	[
		"..OOOO..",
		".OYYYGO.",
		"OYBGGGRO",
		"OYGYYGRO",
		"OYGYYGRO",
		"OGGGGRRO",
		".ORRRRO.",
		"..OOOO..",
	],
	COURO,
);

/** Uma moeda, para preços. */
export function Moeda() {
	return <Grade mapa={MOEDA} className="pp-sombra" />;
}

const COROA = deTexto(
	[
		".O...O...O.",
		"OBO.OYO.OYO",
		"OYYOYBYOYGO",
		"OYYYYYYYYGO",
		"OYCYYAYYCGO",
		"ORRRRRRRRRO",
		"OOOOOOOOOOO",
	],
	{ ...COURO, A: v("azul") },
);

/** A coroa do líder. */
export function Coroa() {
	return <Grade mapa={COROA} rotulo="líder" className="pp-sombra" />;
}

const SETA = deTexto(
	[
		"OOOOOOOOO",
		"OBYYYYYRO",
		".OYYYYRO.",
		"..OYYRO..",
		"...ORO...",
		"....O....",
	],
	COURO,
);

/** A seta de quem joga agora; pula se o aparelho permitir movimento. */
export function Seta() {
	return <Grade mapa={SETA} className="pp-pulo pp-sombra" />;
}

const AMPULHETA = deTexto(
	[
		"OOOOOOO",
		"OMLLLPO",
		".OVVVO.",
		".OYYYO.",
		"..OYO..",
		"..OVO..",
		".OVYVO.",
		".OYYYO.",
		"OMLLLPO",
		"OOOOOOO",
	],
	{ ...COURO, V: v("vidro") },
);

/** O prazo do turno. */
export function Ampulheta() {
	return <Grade mapa={AMPULHETA} className="pp-sombra" />;
}

const COPAS = deTexto(
	[".OO.OO.", "OLROSRO", "ORRSRRO", ".ORRSO.", "..OSO..", "...O..."],
	{
		O: CONTORNO,
		L: v("vermelho-claro"),
		R: v("vermelho"),
		S: v("vermelho-sombra"),
	},
);

const ESPADAS = deTexto(
	[
		"...O...",
		"..OLO..",
		".OLKKO.",
		"OLKKKSO",
		"OKKOKSO",
		".OOKOO.",
		"..OSO..",
		"..OOO..",
	],
	{ O: CONTORNO, L: v("cinza-claro"), K: v("cinza"), S: v("cinza-sombra") },
);

/** Naipes, para as cartas do catálogo. */
export function Naipe({ tipo }: { tipo: "copas" | "espadas" }) {
	return <Grade mapa={tipo === "copas" ? COPAS : ESPADAS} />;
}

/**
 * Medalhão do jogador: uma ficha vista de cima, da cor do assento, com a
 * inicial. Na vez dele, o contorno vira ouro.
 */
export function Medalhao({
	apelido,
	cor,
	vez = false,
}: {
	apelido: string;
	cor: CorFicha;
	vez?: boolean;
}) {
	const r = rampa(cor);
	const l = listras(cor);
	const m = novoMapa(16, 16);
	for (let y = 0; y < 16; y++) {
		for (let x = 0; x < 16; x++) {
			const dx = x + 0.5 - 8;
			const dy = y + 0.5 - 8;
			const d = Math.hypot(dx, dy);
			if (d > 7.9) continue;
			const escuro = dx + dy > 3;
			let pinta: string;
			if (d > 6) {
				const setor = Math.floor(
					((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 8,
				);
				pinta =
					setor % 2 === 0
						? escuro
							? l.sombra
							: l.luz
						: escuro
							? r.sombra
							: r.base;
			} else if (d > 5) pinta = r.profundo;
			else if (dx + dy < -4.5 && d > 3) pinta = r.claro;
			else if (dx + dy > 5) pinta = r.sombra;
			else pinta = r.base;
			const linha = m[y];
			if (linha) linha[x] = pinta;
		}
	}
	const mapa = contornar(
		contornar(m, vez ? v("ouro-claro") : CONTORNO),
		vez ? CONTORNO : null,
	);
	return (
		<span className="relative inline-flex shrink-0 items-center justify-center">
			<Grade mapa={mapa} className="pp-sombra" />
			<span className="pp-texto-contorno absolute font-numero text-detalhe text-marfim md:text-corpo">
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
			const linha = m[y];
			if (linha && anel) linha[x] = anel;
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
