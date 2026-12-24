/*
 * Onde cada um dos outros se senta em volta da mesa (guia visual, seções 5 e
 * 8), só a conta, sem a tela: quem mede e aplica é o aperto.ts.
 */

export type Ponto = { x: number; y: number };

export type MedidasDaBorda = {
	/** A área dos outros e do pote, em px. */
	largura: number;
	altura: number;
	/**
	 * Quanto os assentos dos lados entram, para ficarem à mesma distância da
	 * borda que os do alto, que têm o espaço da seta.
	 */
	recuo: number;
	/** O maior assento: todos têm uma vaga deste tamanho. */
	assento: { largura: number; altura: number };
	/** O espaço da seta da vez, em cima de cada assento. */
	seta: number;
	/** O menor espaço aceito entre dois assentos, e até o pote. */
	folga: number;
	/** O menor lugar do pote; null se ele não fica no meio da mesa. */
	pote: { largura: number; altura: number } | null;
};

export type Borda = {
	/** O canto de cima e da esquerda de cada vaga, na ordem dos turnos. */
	vagas: Ponto[];
	/** O lugar do pote, no meio. */
	centro: Ponto & { largura: number; altura: number };
};

/**
 * Senta os outros num U aberto embaixo, onde você fica: a partir de você, eles
 * sobem pela esquerda, cruzam o alto e descem pela direita. Com dois ou mais
 * no alto, os das pontas ficam nos cantos e os lados começam embaixo deles;
 * com um ou nenhum, os lados se espalham pela altura toda.
 *
 * Quantos vão no alto: a conta tenta cada divisão e fica com a de espaços mais
 * parecidos. Devolve null se nenhuma cabe.
 */
export function sentarNaBorda(
	quantos: number,
	medidas: MedidasDaBorda,
): Borda | null {
	const { largura, altura, recuo, assento, folga, pote } = medidas;
	const entreOsLados = largura - (recuo + assento.largura) * 2;
	let melhor: Borda | null = null;
	let menorNota = Number.POSITIVE_INFINITY;
	// Os lados têm sempre o mesmo número: o alto muda de dois em dois.
	for (let noAlto = quantos % 2; noAlto <= quantos; noAlto += 2) {
		const porLado = (quantos - noAlto) / 2;
		const vagas = vagasDoU(noAlto, porLado, medidas);
		if (vagas === null || (porLado > 0 && entreOsLados < folga)) {
			continue;
		}
		const espacos = espacosEntre(vagas, medidas);
		if (espacos.some((espaco) => espaco < folga)) {
			continue;
		}
		const x = porLado > 0 ? recuo + assento.largura + folga : 0;
		const y = noAlto > 0 ? assento.altura + folga : 0;
		const centro = { x, y, largura: largura - x * 2, altura: altura - y };
		if (
			pote !== null &&
			(centro.largura < pote.largura || centro.altura < pote.altura)
		) {
			continue;
		}
		const nota =
			espacos.length > 0 ? Math.max(...espacos) / Math.min(...espacos) : 1;
		if (nota < menorNota) {
			menorNota = nota;
			melhor = { vagas, centro };
		}
	}
	return melhor;
}

/** As vagas de uma divisão; null se ela deixa a fileira do alto torta. */
function vagasDoU(
	noAlto: number,
	porLado: number,
	{ largura, altura, recuo, assento, seta }: MedidasDaBorda,
): Ponto[] | null {
	// A vaga de um assento na altura: ele e a seta em cima.
	const passo = assento.altura + seta;
	const comCantos = noAlto >= 2;
	/*
	 * O espaço entre os dos lados. Com cantos, um inteiro embaixo do canto e
	 * meio no fim; sem cantos, meio em cima (a seta do primeiro fica no espaço
	 * do alto da mesa) e meio no fim.
	 */
	const espaco = comCantos
		? (altura - assento.altura - porLado * passo) / (porLado + 0.5)
		: (altura + seta - porLado * passo) / Math.max(porLado, 1);
	const alturaDoLado = (k: number) =>
		(comCantos ? assento.altura + espaco + seta : espaco / 2) +
		k * (passo + espaco);
	/*
	 * Com um só no alto, o primeiro de cada lado não pode subir até a altura
	 * dele: ficaria quase na mesma linha, e a fileira pareceria torta.
	 */
	if (noAlto === 1 && porLado > 0 && alturaDoLado(0) < assento.altura) {
		return null;
	}
	const lado = (x: number): Ponto[] =>
		Array.from({ length: porLado }, (_, k) => ({ x, y: alturaDoLado(k) }));
	const vao = largura - recuo * 2 - assento.largura;
	const alto = Array.from({ length: noAlto }, (_, i) => ({
		x:
			noAlto === 1
				? (largura - assento.largura) / 2
				: recuo + (i * vao) / (noAlto - 1),
		y: 0,
	}));
	return [
		...lado(recuo).reverse(),
		...alto,
		...lado(largura - recuo - assento.largura),
	];
}

/**
 * Os espaços em volta do U: entre cada um e o seguinte, na direção em que se
 * afastam, e o vão de baixo, até o seu cartão, que vale meio espaço e por isso
 * conta em dobro.
 */
function espacosEntre(
	vagas: readonly Ponto[],
	{ altura, assento, seta }: MedidasDaBorda,
): number[] {
	const espacos: number[] = [];
	for (const [i, vaga] of vagas.entries()) {
		const antes = vagas[i - 1];
		if (antes !== undefined) {
			espacos.push(
				Math.max(
					Math.abs(vaga.x - antes.x) - assento.largura,
					Math.abs(vaga.y - antes.y) - assento.altura - seta,
				),
			);
		}
	}
	const primeira = vagas[0];
	if (primeira !== undefined && vagas.length > 1) {
		espacos.push((altura - primeira.y - assento.altura) * 2);
	}
	return espacos;
}
