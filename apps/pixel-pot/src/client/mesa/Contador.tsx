import { useEffect, useState } from "react";
import { Sprite } from "../pecas/Sprite.tsx";
import { segundosAte, usePrazo } from "../sala/prazo.ts";

/** Quanto falta para o turno acabar (INA-01); nada, se não há turno. */
export function Contador({ comIcone = true }: { comIcone?: boolean }) {
	const prazo = usePrazo();
	const [agora, setAgora] = useState(Date.now);
	useEffect(() => {
		// Mais vezes que um por segundo, para nenhum número demorar a mudar.
		const relogio = setInterval(() => setAgora(Date.now()), 200);
		return () => clearInterval(relogio);
	}, []);
	return (
		prazo !== null && (
			<span role="timer" className="flex items-center gap-1 tabular-nums">
				{comIcone && <Sprite nome="ampulheta" caixa={10} className="sombra" />}
				<span className="sr-only">Faltam </span>
				{segundosAte(prazo, agora)} s
			</span>
		)
	);
}
