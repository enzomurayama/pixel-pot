import { type CodigoErro, TAMANHO_MAXIMO_APELIDO } from "@pixel-pot/engine";

/**
 * O texto de cada código de erro. É um Record: um código novo sem tradução
 * quebra o tsc.
 */
export const mensagensDeErro: Record<CodigoErro, string> = {
	VERSAO_ANTIGA: "A sala mudou antes do seu pedido. Confira e tente de novo.",
	APELIDO_INVALIDO: `O apelido precisa ter de 1 a ${TAMANHO_MAXIMO_APELIDO} caracteres, sem espaço no começo nem no fim.`,
	APELIDO_EM_USO: "Já tem alguém com esse apelido na sala.",
	SALA_CHEIA: "A sala está cheia: são no máximo 10 jogadores.",
	JOGADOR_JA_SENTADO: "Você já tem um assento nesta sala.",
	JOGADOR_INEXISTENTE: "Você ainda não tem um assento nesta sala.",
	MENSAGEM_INVALIDA: "O servidor não entendeu o pedido. Recarregue a página.",
	SESSAO_INVALIDA:
		"Seu assento nesta sala não foi encontrado. Entre de novo com um apelido.",
};
