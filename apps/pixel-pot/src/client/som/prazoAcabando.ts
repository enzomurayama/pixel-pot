import type { VisaoJogador, VisaoMesa } from "@pixel-pot/engine";
import { useEffect, useRef } from "react";
import { usePrazo } from "../sala/prazo.ts";
import { tocarSom } from "./tocar.ts";

/** Quanto falta do turno quando o som avisa, em ms. */
const AVISO = 10_000;

/** Avisa o jogador da vez, uma vez por turno, de que o tempo está no fim. */
export function usePrazoAcabando(
	{ eu }: Pick<VisaoJogador, "eu">,
	{ vez, partida, rodada }: Pick<VisaoMesa, "vez" | "partida" | "rodada">,
): void {
	const prazo = usePrazo("turno");
	const turno = eu !== null && vez === eu ? `${partida}.${rodada}` : null;
	const avisado = useRef<string | null>(null);
	useEffect(() => {
		if (turno === null) {
			avisado.current = null;
			return;
		}
		// Uma votação pausa o turno (INA-02), e o prazo dele volta depois.
		if (prazo === null || avisado.current === turno) {
			return;
		}
		const espera = setTimeout(
			() => {
				// Uma página parada no fundo acorda depois do fim.
				if (Date.now() < prazo) {
					avisado.current = turno;
					tocarSom("prazo-acabando");
				}
			},
			Math.max(0, prazo - AVISO - Date.now()),
		);
		return () => clearTimeout(espera);
	}, [prazo, turno]);
}
