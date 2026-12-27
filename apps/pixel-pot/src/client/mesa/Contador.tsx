import { useEffect, useState } from "react";
import { Sprite } from "../pecas/Sprite.tsx";
import { type QualPrazo, segundosAte, usePrazo } from "../sala/prazo.ts";

/**
 * Quanto falta do turno (INA-01), das compras ou da votação; nada, se não corre.
 * Fica sempre junto de quem precisa agir (INA-06): em destaque, para ele, e no
 * lugar dele ou ao lado do nome, para os outros.
 */
export function Contador({
	qual = "turno",
	comIcone = true,
}: {
	qual?: QualPrazo;
	comIcone?: boolean;
}) {
	const prazo = usePrazo(qual);
	const [agora, setAgora] = useState(Date.now);
	useEffect(() => {
		// Mais vezes que um por segundo, para nenhum número demorar a mudar.
		const relogio = setInterval(() => setAgora(Date.now()), 200);
		return () => clearInterval(relogio);
	}, []);
	return (
		prazo !== null && (
			<span
				role="timer"
				className="flex shrink-0 items-center gap-1 whitespace-nowrap tabular-nums"
			>
				{comIcone && <Sprite nome="ampulheta" caixa={10} className="sombra" />}
				<span className="sr-only">Faltam </span>
				{segundosAte(prazo, agora)} s
			</span>
		)
	);
}
