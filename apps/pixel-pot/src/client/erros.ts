import {
	type CodigoErro,
	MINIMO_CONECTADOS,
	TAMANHO_MAXIMO_APELIDO,
} from "@pixel-pot/engine";

/**
 * O texto de cada código de erro. É um Record: um código novo sem tradução
 * quebra o tsc.
 */
export const mensagensDeErro: Record<CodigoErro, string> = {
	VERSAO_ANTIGA: "A sala mudou antes do seu pedido. Confira e tente de novo.",
	APELIDO_INVALIDO: `O apelido precisa ter de 1 a ${TAMANHO_MAXIMO_APELIDO} caracteres, sem espaço no começo nem no fim e sem caracteres invisíveis.`,
	APELIDO_EM_USO: "Já tem alguém com esse apelido na sala.",
	SALA_CHEIA: "A sala está cheia: são no máximo 10 jogadores.",
	JOGADOR_JA_SENTADO: "Você já tem um assento nesta sala.",
	JOGADOR_INEXISTENTE: "Você ainda não tem um assento nesta sala.",
	SALA_TRAVADA:
		"A partida já começou. O link volta a aceitar jogadores no lobby.",
	FORA_DA_FASE: "Isso não dá para fazer agora: a partida está em outra fase.",
	SO_O_LIDER: "Só o líder da sala pode fazer isso.",
	CONFIGURACAO_INVALIDA:
		"A configuração tem um valor fora da faixa. Confira os campos.",
	POUCOS_CONECTADOS: `Faltam jogadores: o jogo começa com pelo menos ${MINIMO_CONECTADOS} conectados.`,
	NAO_E_SUA_VEZ: "Não é a sua vez.",
	ACAO_INDISPONIVEL: "Essa ação não vale mais nesta rodada.",
	AUMENTO_INVALIDO:
		"O novo total precisa ficar entre o aumento mínimo e o teto da rodada.",
	AUMENTO_BLOQUEADO: "Um aprimoramento impede você de aumentar nesta rodada.",
	PRAZO_ESGOTADO: "O tempo do turno acabou.",
	PRAZO_ABERTO: "O tempo do turno ainda não acabou.",
	VENCEDOR_INVALIDO:
		"Escolha pelo menos um vencedor, entre quem continua na rodada.",
	VOTACAO_ABERTA: "O turno está pausado até a votação acabar.",
	VOTACAO_JA_FEITA: "Já houve uma votação neste turno.",
	SALDO_NAO_COBRE_VOTACAO:
		"Seu saldo, depois do custo da votação, não cobriria o teto da rodada.",
	ALVO_NAO_ABRE_VOTACAO: "A votação é contra o jogador da vez.",
	VOTACAO_ENCERRADA: "Essa votação já acabou.",
	NAO_E_ELEITOR: "Você não estava conectado quando esta votação abriu.",
	VOTO_JA_DADO: "Você já votou.",
	COMPRAS_ENCERRADAS: "As compras desta rodada já fecharam.",
	JA_ESCOLHEU: "Você já escolheu nesta rodada.",
	APRIMORAMENTO_INDISPONIVEL: "Esse aprimoramento não está ligado nesta sala.",
	SALDO_NAO_COBRE_COMPRA:
		"Depois da compra, seu saldo precisa continuar maior ou igual ao valor mínimo.",
	ALVO_INVALIDO: "Escolha como alvo outro jogador que ainda está na partida.",
	JOGADOR_FORA_DA_PARTIDA: "Esse jogador não está mais na partida.",
	JOGADOR_FORA_DA_SALA: "Esse jogador não está mais na sala.",
	LIDER_NAO_SE_REMOVE: "Para sair, use o botão “Sair da sala”.",
	NOVO_LIDER_DESCONECTADO:
		"Esse jogador está desconectado. A liderança só passa a quem está conectado.",
	LIDER_PRESENTE: "O líder voltou, ou ainda não está fora há 2 minutos.",
	MENSAGEM_INVALIDA: "O servidor não entendeu o pedido. Recarregue a página.",
	SESSAO_INVALIDA:
		"Seu assento nesta sala não foi encontrado. Entre de novo com um apelido.",
	CODIGO_INVALIDO:
		"Esse link de assento não vale mais: já foi usado ou trocado por outro. Peça um novo a quem lidera a sala.",
	APARELHO_COM_ASSENTO:
		"Este aparelho já tem outro lugar nesta sala. Abra o link em outro; ele ainda vale.",
	LINK_BLOQUEADO:
		"Esse link de assento ainda vale, mas só abre quando as apostas da rodada fecharem.",
};
