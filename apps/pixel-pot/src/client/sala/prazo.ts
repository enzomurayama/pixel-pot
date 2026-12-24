import { useEffect, useState } from "react";
import { useSala } from "./loja.ts";

/** O prazo do turno no relógio deste aparelho; null se não há turno. */
export function usePrazo(): number | null {
	return useSala(({ visao, desvio }) => {
		const prazo = visao?.mesa?.prazo ?? null;
		return prazo === null ? null : prazo - desvio;
	});
}

/** Os segundos inteiros que faltam para um horário; 0 depois dele. */
export function segundosAte(horario: number, agora: number): number {
	return Math.max(0, Math.ceil((horario - agora) / 1_000));
}

/**
 * Se o prazo do turno já acabou, sem esperar a visão do servidor (INA-03):
 * dali em diante ele recusa qualquer ação (INA-01).
 */
export function useTempoEsgotado(): boolean {
	const prazo = usePrazo();
	const [esgotado, setEsgotado] = useState<number | null>(null);
	useEffect(() => {
		if (prazo === null) {
			return;
		}
		const espera = setTimeout(
			() => setEsgotado(prazo),
			Math.max(0, prazo - Date.now()),
		);
		return () => clearTimeout(espera);
	}, [prazo]);
	return prazo !== null && esgotado === prazo;
}
