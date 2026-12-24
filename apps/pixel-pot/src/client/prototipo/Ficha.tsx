/*
 * Uma ficha em pixel art, na grade de 16×16 (VIS-04), desenhada em código só
 * para o protótipo. Escala só por inteiros: 2x no celular, 3x no tablet e 4x
 * no notebook (guia visual, seção 4). Luz de cima e da esquerda.
 */

type Pixel = { x: number; y: number; cor: string };

const PIXELS: Pixel[] = (() => {
	const lista: Pixel[] = [];
	for (let y = 0; y < 16; y++) {
		for (let x = 0; x < 16; x++) {
			const d = Math.hypot(x - 7.5, y - 7.5);
			if (d > 7.6) continue;
			let cor = "var(--color-destaque)";
			if (d > 6.4) cor = "var(--color-escuro)";
			else if (d > 4 && d <= 5) cor = "var(--color-texto)";
			else if (d > 5 && x + y < 9) cor = "var(--color-texto)";
			lista.push({ x, y, cor });
		}
	}
	return lista;
})();

export function Ficha({ className = "" }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 16 16"
			shapeRendering="crispEdges"
			aria-hidden="true"
			className={`size-8 shrink-0 md:size-12 lg:size-16 ${className}`}
		>
			{PIXELS.map(({ x, y, cor }) => (
				<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={cor} />
			))}
		</svg>
	);
}
