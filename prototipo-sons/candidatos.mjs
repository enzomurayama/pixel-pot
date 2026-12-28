/*
 * Os candidatos do protótipo dos sons (E-40). Cada um é uma lista de toques do
 * jsfxr, com o instante em que começam: um som de várias notas é a soma deles.
 */

/** As ondas do jsfxr. */
const QUADRADA = 0;
const SERRA = 1;
const SENOIDE = 2;
const RUIDO = 3;

/* A escala, em Hz. */
const N = {
	C3: 130.8,
	E3: 164.8,
	G3: 196,
	A3: 220,
	C4: 261.6,
	D4: 293.7,
	E4: 329.6,
	F4: 349.2,
	G4: 392,
	A4: 440,
	B4: 493.9,
	C5: 523.3,
	D5: 587.3,
	E5: 659.3,
	F5: 698.5,
	G5: 784,
	A5: 880,
	B5: 987.8,
	C6: 1046.5,
	D6: 1174.7,
	E6: 1318.5,
	G6: 1568,
	A6: 1760,
	C7: 2093,
};

/** Um toque: a onda, a altura, quanto dura parado e quanto demora a sumir. */
const toque = (em, onda, hz, sustenta, some, mais = {}) => ({
	em,
	onda,
	hz,
	sustenta,
	some,
	volume: 1,
	...mais,
});
/** A mesma nota em sequência: uma melodia. */
const melodia = (onda, notas, passo, sustenta, some, mais = {}) =>
	notas.map((hz, i) => toque(i * passo, onda, hz, sustenta, some, mais));

export const candidatos = {
	aposta: [
		[
			"duas fichas batendo",
			[
				toque(0, QUADRADA, 2100, 0.005, 0.05, { duty: 0.6 }),
				toque(0.06, QUADRADA, 2700, 0.005, 0.09, { duty: 0.6 }),
			],
		],
		[
			"três fichas caindo",
			[
				toque(0, SENOIDE, 2600, 0.004, 0.05),
				toque(0.05, SENOIDE, 2300, 0.004, 0.05),
				toque(0.1, SENOIDE, 3000, 0.004, 0.1),
			],
		],
		[
			"uma ficha na mesa",
			[
				toque(0, RUIDO, 2400, 0.004, 0.03, { volume: 0.5 }),
				toque(0.01, QUADRADA, 1568, 0.01, 0.1, { duty: 0.4 }),
			],
		],
	],
	passar: [
		[
			"dois toques na mesa",
			[
				toque(0, SENOIDE, 420, 0.01, 0.08, { desce: -0.25 }),
				toque(0.13, SENOIDE, 420, 0.01, 0.1, { desce: -0.25 }),
			],
		],
		["um toque seco", [toque(0, QUADRADA, 330, 0.01, 0.07, { grave: 0.35 })]],
		["um sopro", [toque(0, RUIDO, 900, 0.03, 0.12, { grave: 0.4 })]],
	],
	sair: [
		[
			"três notas descendo",
			melodia(QUADRADA, [N.E4, N.C4, N.A3], 0.09, 0.03, 0.1, { duty: 0.3 }),
		],
		[
			"um escorregão",
			[toque(0, SERRA, 480, 0.08, 0.2, { desce: -0.22, grave: 0.6 })],
		],
		[
			"cartas largadas",
			[toque(0, RUIDO, 1400, 0.03, 0.08), toque(0.1, RUIDO, 900, 0.03, 0.14)],
		],
	],
	"sua-vez": [
		[
			"campainha de duas notas",
			[
				toque(0, SENOIDE, N.G5, 0.06, 0.2),
				toque(0.14, SENOIDE, N.C6, 0.08, 0.4),
			],
		],
		[
			"chamada de três notas",
			melodia(QUADRADA, [N.C5, N.E5, N.G5], 0.1, 0.04, 0.16, { duty: 0.5 }),
		],
		[
			"dois bipes iguais",
			melodia(QUADRADA, [N.A5, N.A5], 0.16, 0.05, 0.12, { duty: 0.2 }),
		],
	],
	compra: [
		[
			"moeda no caixa",
			[
				toque(0, QUADRADA, N.C6, 0.03, 0.05),
				toque(0.07, QUADRADA, N.G6, 0.05, 0.28),
			],
		],
		[
			"caixa registradora",
			[
				toque(0, RUIDO, 2600, 0.02, 0.04, { volume: 0.6 }),
				toque(0.07, SENOIDE, N.E6, 0.04, 0.3),
				toque(0.07, SENOIDE, N.C7, 0.04, 0.3, { volume: 0.6 }),
			],
		],
		[
			"carta puxada",
			[toque(0, SERRA, 500, 0.03, 0.12, { desce: 0.35, grave: 0.6 })],
		],
	],
	revelacao: [
		[
			"escala subindo com brilho",
			[
				...melodia(QUADRADA, [N.C5, N.D5, N.E5, N.G5, N.A5], 0.06, 0.03, 0.08, {
					duty: 0.4,
				}),
				toque(0.32, SENOIDE, N.C7, 0.05, 0.4),
			],
		],
		[
			"cortina abrindo",
			[
				toque(0, SERRA, 200, 0.25, 0.15, { desce: 0.2, grave: 0.6 }),
				toque(0.38, QUADRADA, N.C6, 0.05, 0.3),
			],
		],
		[
			"explosão pequena",
			[
				toque(0, RUIDO, 700, 0.08, 0.35),
				toque(0.05, QUADRADA, N.C5, 0.05, 0.25, { volume: 0.6 }),
			],
		],
	],
	efeito: [
		[
			"feitiço que treme",
			[
				toque(0, QUADRADA, N.E4, 0.15, 0.3, {
					desce: 0.12,
					vibra: 0.4,
					velocidade: 0.6,
					duty: 0.4,
				}),
			],
		],
		[
			"poder ligado",
			melodia(SERRA, [N.C4, N.G4, N.C5], 0.07, 0.04, 0.14, { grave: 0.6 }),
		],
		["bolha", [toque(0, SENOIDE, 300, 0.05, 0.2, { desce: 0.35 })]],
	],
	votacao: [
		[
			"sirene curta",
			melodia(QUADRADA, [N.A4, N.E5, N.A4, N.E5], 0.14, 0.09, 0.05, {
				duty: 0.4,
			}),
		],
		[
			"sino de assembleia",
			[
				toque(0, SENOIDE, N.D5, 0.04, 0.6),
				toque(0, SENOIDE, N.A5 * 1.01, 0.04, 0.4, { volume: 0.5 }),
				toque(0.3, SENOIDE, N.D5, 0.04, 0.6),
			],
		],
		[
			"tambor de aviso",
			[
				toque(0, SENOIDE, 380, 0.03, 0.12, { desce: -0.15 }),
				toque(0.15, SENOIDE, 380, 0.03, 0.12, { desce: -0.15 }),
				toque(0.3, QUADRADA, N.D5, 0.06, 0.25),
			],
		],
	],
	"prazo-acabando": [
		[
			"três tiques",
			melodia(QUADRADA, [N.B5, N.B5, N.B5], 0.14, 0.015, 0.05, { duty: 0.2 }),
		],
		[
			"relógio",
			[
				toque(0, RUIDO, 2800, 0.004, 0.03),
				toque(0.18, RUIDO, 1800, 0.004, 0.03),
				toque(0.36, RUIDO, 2800, 0.004, 0.03),
				toque(0.54, RUIDO, 1800, 0.004, 0.03),
			],
		],
		[
			"dois bipes que sobem",
			melodia(QUADRADA, [N.E5, N.F5], 0.15, 0.06, 0.08, { duty: 0.4 }),
		],
	],
	"vitoria-rodada": [
		[
			"quatro notas subindo",
			melodia(QUADRADA, [N.G4, N.C5, N.E5, N.G5], 0.09, 0.05, 0.18, {
				duty: 0.5,
			}),
		],
		[
			"chuva de moedas",
			melodia(
				QUADRADA,
				[N.C6, N.G6, N.D6, N.A6, N.E6, N.C7],
				0.06,
				0.015,
				0.12,
			),
		],
		[
			"acorde curto",
			[N.C5, N.E5, N.G5].map((hz, i) =>
				toque(i * 0.02, QUADRADA, hz, 0.12, 0.4, { duty: 0.5 }),
			),
		],
	],
	eliminacao: [
		[
			"estrondo caindo",
			[
				toque(0, RUIDO, 500, 0.12, 0.5, { desce: -0.08 }),
				toque(0, SERRA, 220, 0.1, 0.45, {
					desce: -0.16,
					grave: 0.5,
					volume: 0.7,
				}),
			],
		],
		[
			"quatro notas tristes",
			melodia(QUADRADA, [N.G4, N.F4, N.E4, N.C4], 0.16, 0.08, 0.2, {
				duty: 0.4,
			}),
		],
		[
			"queda longa",
			[
				toque(0, QUADRADA, 700, 0.3, 0.35, {
					desce: -0.14,
					vibra: 0.3,
					velocidade: 0.5,
				}),
			],
		],
	],
	"vitoria-partida": [
		[
			"fanfarra",
			[
				...melodia(
					QUADRADA,
					[N.C5, N.C5, N.C5, N.E5, N.G5, N.E5],
					0.13,
					0.06,
					0.1,
					{ duty: 0.5 },
				),
				...[N.C5, N.E5, N.G5, N.C6].map((hz) =>
					toque(0.8, QUADRADA, hz, 0.35, 0.7, { duty: 0.5, volume: 0.6 }),
				),
			],
		],
		[
			"subida em dois acordes",
			[
				...melodia(QUADRADA, [N.F4, N.A4, N.C5, N.F5], 0.08, 0.04, 0.2, {
					duty: 0.4,
				}),
				...melodia(QUADRADA, [N.G4, N.B4, N.D5, N.G5], 0.08, 0.04, 0.2, {
					duty: 0.4,
				}).map((t) => ({ ...t, em: t.em + 0.38 })),
				...[N.C5, N.E5, N.G5].map((hz) =>
					toque(0.78, QUADRADA, hz, 0.3, 0.7, { duty: 0.4 }),
				),
			],
		],
		[
			"caixa de música",
			melodia(
				SENOIDE,
				[N.C6, N.E6, N.G6, N.E6, N.C7, N.G6, N.C7],
				0.13,
				0.04,
				0.35,
			),
		],
	],
	erro: [
		[
			"zumbido duplo",
			melodia(SERRA, [N.C3, N.C3], 0.13, 0.07, 0.04, { grave: 0.6 }),
		],
		[
			"duas notas para baixo",
			melodia(QUADRADA, [N.E4, N.C4 * 0.945], 0.12, 0.06, 0.12, { duty: 0.4 }),
		],
		[
			"um bloqueio surdo",
			[toque(0, QUADRADA, 110, 0.08, 0.1, { grave: 0.35 })],
		],
	],
};

/** O candidato que o app usa até o dono escolher (roteiro, seção 2.12): o 1. */
export const provisorio = Object.fromEntries(
	Object.keys(candidatos).map((nome) => [nome, 1]),
);
