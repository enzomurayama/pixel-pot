import type { VisaoJogador } from "@pixel-pot/engine";

/**
 * O que o líder fez com quem olha entre uma visão e a seguinte, e que a tela
 * sozinha não explica: uma frase, ou null.
 */
export function novidade(
	antes: VisaoJogador | null,
	depois: VisaoJogador,
): string | null {
	const eu = antes?.eu ?? null;
	if (antes === null || eu === null) {
		return null;
	}
	if (depois.eu === null) {
		return "Você não está mais na sala: o líder tirou você.";
	}
	if (antes.idLider !== eu && depois.idLider === eu) {
		return "Agora a liderança da sala é sua.";
	}
	const eliminado = ({ mesa }: VisaoJogador) =>
		mesa?.lugares.find(({ id }) => id === eu)?.situacao === "ELIMINADO";
	// Por saldo (ELI-01), quem conta é o resultado da rodada.
	const porSaldo = depois.mesa?.ultimaRodada?.eliminados.includes(eu) ?? false;
	return depois.idLider !== eu &&
		antes.mesa !== null &&
		!eliminado(antes) &&
		eliminado(depois) &&
		!porSaldo
		? "O líder eliminou você da partida."
		: null;
}
