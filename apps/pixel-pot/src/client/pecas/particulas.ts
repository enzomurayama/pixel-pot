import { naGrade, type Ponto } from "./movimento.ts";

/*
 * O voo das partículas, adaptado do efeito "collect burst" da biblioteca
 * pixelfx (licença MIT, em public/licencas.txt): elas saem em volta, com força,
 * fazem uma curva, freiam e param no ar.
 */

/** Quantos instantes do voo são desenhados. */
const INSTANTES = 14;

/** Um número entre 0 e 1 que parece sorteado, sempre o mesmo para cada `i`. */
const sorteio = (i: number, semente: number) => {
	const x = Math.sin((i + 1) * 12.9898 + semente * 78.233) * 43758.5453;
	return x - Math.floor(x);
};

/**
 * Por onde passa a partícula `i` de um grupo, do meio para fora, em pixels da
 * arte. O `alcance` é o mais longe que uma delas chega.
 */
export function vooDaParticula(
	i: number,
	quantas: number,
	alcance: number,
): Ponto[] {
	const saida = ((i + (sorteio(i, 1) - 0.5) * 0.6) / quantas) * Math.PI * 2;
	const curva = (i % 2 === 0 ? 1 : -1) * (0.3 + sorteio(i, 2) * 0.5);
	const longe = alcance * (0.6 + sorteio(i, 3) * 0.4);
	return Array.from({ length: INSTANTES }, (_, instante) => {
		const t = instante / (INSTANTES - 1);
		// Rápido no começo e devagar no fim.
		const parte = 1 - (1 - t) ** 3;
		const angulo = saida + curva * parte;
		return {
			x: naGrade(Math.cos(angulo) * longe * parte, 1),
			y: naGrade(Math.sin(angulo) * longe * parte, 1),
		};
	});
}
