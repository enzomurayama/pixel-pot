import type { VisaoJogador } from "@pixel-pot/engine";
import { nomes } from "../mesa/resultado.ts";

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
		return "Você não está mais na sala: saiu por outra aba, o líder tirou você, ou o seu assento foi para outro aparelho.";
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

/** Se o servidor dá quem olha como offline (ARQ-09). */
export function estaOffline({ eu, jogadores }: VisaoJogador): boolean {
	return jogadores.some(({ id, conectado }) => id === eu && !conectado);
}

/** Um recado, e se ele não pode se perder atrás de um modal. */
export type Recado = { texto: string; semFalta: boolean };

/**
 * LID-02: dá para assumir a liderança, que a tela só mostra pela chave, ou ela
 * passou a outro enquanto quem olha estava fora.
 */
export function novidadeDaLideranca(
	antes: VisaoJogador | null,
	depois: VisaoJogador,
	/** Nenhuma visão se perdeu entre as duas: a conexão não caiu. */
	seguidas: boolean,
): Recado | null {
	const { eu, idLider, jogadores, podeAssumirLideranca } = depois;
	const lider = jogadores.find(({ id }) => id === idLider)?.apelido;
	if (podeAssumirLideranca && !antes?.podeAssumirLideranca) {
		return {
			texto: `${lider} está offline há mais de 2 minutos. Toque na chave para assumir a liderança.`,
			// Quem abre um modal é quem tocou na chave, e ela continua ali.
			semFalta: false,
		};
	}
	// Uma página escondida recebe as visões com o jogador já offline (ARQ-09).
	const ausente = !seguidas || (antes !== null && estaOffline(antes));
	return ausente && eu !== null && antes?.idLider === eu && idLider !== eu
		? {
				texto: `Enquanto você estava offline, a liderança passou para ${lider}.`,
				semFalta: true,
			}
		: null;
}

/**
 * O que mudou na votação para tirar da rodada (INA-02) entre uma visão e a
 * seguinte: abriu, ou acabou. A quem a abriu, só o fim é novidade.
 */
export function novidadeDaVotacao(
	antes: VisaoJogador | null,
	depois: VisaoJogador,
	/** Nenhuma visão se perdeu entre as duas: a conexão não caiu. */
	seguidas: boolean,
): Recado | null {
	const { mesa } = depois;
	if (antes?.mesa == null || mesa === null) {
		return null;
	}
	const { votacao, ultimaVotacao } = mesa;
	if (votacao !== null && votacao.id !== antes.mesa.votacao?.id) {
		return votacao.votou
			? null
			: {
					texto: `Abriram uma votação para tirar ${nomes(depois, mesa, [votacao.alvo])} da rodada.`,
					semFalta: false,
				};
	}
	if (
		ultimaVotacao === null ||
		ultimaVotacao.id === antes.mesa.ultimaVotacao?.id
	) {
		return null;
	}
	const { alvo, resultado } = ultimaVotacao;
	const nome = nomes(depois, mesa, [alvo]);
	const outraRodada = antes.mesa.rodada !== mesa.rodada;
	return { texto: comoAcabou(), semFalta: true };

	function comoAcabou(): string {
		switch (resultado) {
			case "PASSOU": {
				// Se só restou um ativo, a rodada seguinte já começou (APO-09), e o
				// alvo está nela de novo. Só quem viu a votação sabe em qual foi.
				const viu = seguidas || antes?.mesa?.votacao?.id === ultimaVotacao?.id;
				const qual = outraRodada && viu ? ` ${antes?.mesa?.rodada}` : "";
				return `A votação passou: ${nome} saiu da rodada${qual}, com as apostas de volta.`;
			}
			case "FALHOU":
				// Com a conexão caída, a vez pode já ter passado.
				if (outraRodada || mesa?.vez !== alvo) {
					return `A votação para tirar ${nome} falhou.`;
				}
				return `A votação falhou: o turno ainda é ${alvo === depois.eu ? "seu" : `de ${nome}`}.`;
			case "CANCELADA":
				return `A votação para tirar ${nome} foi cancelada.`;
		}
	}
}
