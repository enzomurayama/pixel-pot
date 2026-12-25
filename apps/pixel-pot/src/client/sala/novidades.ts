import type { VisaoJogador } from "@pixel-pot/engine";

/**
 * O que mudou para quem olha entre uma visão e a seguinte, e que a tela
 * sozinha não explica: uma frase, ou null.
 */
export function novidade(
	antes: VisaoJogador | null,
	depois: VisaoJogador,
	/** Nenhuma visão se perdeu entre as duas: a conexão não caiu. */
	seguidas: boolean,
): string | null {
	const eu = antes?.eu ?? null;
	if (antes === null || eu === null) {
		return null;
	}
	if (depois.eu === null) {
		// A mesma pessoa pode ter saído por outra aba (SALA-16).
		return "Você não está mais na sala: saiu por outra aba, ou o líder tirou você.";
	}
	if (antes.idLider !== eu && depois.idLider === eu) {
		return "Agora a liderança da sala é sua.";
	}
	const lugar = ({ mesa }: VisaoJogador) =>
		mesa?.lugares.find(({ id }) => id === eu);
	const agora = lugar(depois);
	if (
		depois.idLider === eu ||
		antes.mesa === null ||
		lugar(antes)?.situacao === "ELIMINADO" ||
		agora?.situacao !== "ELIMINADO"
	) {
		return null;
	}
	// Por saldo (ELI-01), quem conta é o resultado da rodada. Se ela passou com
	// este aparelho desconectado, só um saldo que daria para jogar diz a causa.
	const porSaldo = depois.mesa?.ultimaRodada?.eliminados.includes(eu) ?? false;
	const podiaJogar = agora.saldo >= depois.configuracao.valorMinimo;
	return podiaJogar || (seguidas && !porSaldo)
		? "O líder eliminou você da partida."
		: null;
}
