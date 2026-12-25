import { useEffect, useState } from "react";
import { useSala } from "./loja.ts";

/**
 * O tempo que corre: o das compras, o do turno, ou o da votação que o pausou
 * (INA-01, INA-02).
 */
export type QualPrazo = "compras" | "turno" | "votacao";

/** O horário em que ele acaba no relógio deste aparelho; null se não corre. */
export function usePrazo(qual: QualPrazo): number | null {
	return useSala(({ visao, desvio }) => {
		const mesa = visao?.mesa;
		const prazo =
			(qual === "turno" ? mesa?.prazo : mesa?.[qual]?.prazo) ?? null;
		return prazo === null ? null : prazo - desvio;
	});
}

/** Os segundos inteiros que faltam para um horário; 0 depois dele. */
export function segundosAte(horario: number, agora: number): number {
	return Math.max(0, Math.ceil((horario - agora) / 1_000));
}

/**
 * Se esse prazo já acabou, sem esperar a visão do servidor (INA-03):
 * dali em diante ele recusa qualquer ação (INA-01).
 */
export function useTempoEsgotado(qual: QualPrazo): boolean {
	const prazo = usePrazo(qual);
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

/** Um modal que se fecha quando o tempo acaba (INA-03). */
export function useModalComPrazo<T>(qual: QualPrazo) {
	const [aberto, setAberto] = useState<T | null>(null);
	const esgotado = useTempoEsgotado(qual);
	useEffect(() => {
		if (esgotado) {
			setAberto(null);
		}
	}, [esgotado]);
	return { aberto, setAberto, esgotado, fechar: () => setAberto(null) };
}
