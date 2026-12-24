/**
 * Códigos estáveis dos erros de um comando recusado. O engine não tem texto
 * para o jogador: o cliente traduz cada código (Record<CodigoErro, string>).
 */
export type CodigoErro =
	| "VERSAO_ANTIGA"
	| "APELIDO_INVALIDO"
	| "APELIDO_EM_USO"
	| "SALA_CHEIA"
	| "JOGADOR_JA_SENTADO"
	| "JOGADOR_INEXISTENTE"
	/** A sala está em partida e não aceita entradas (SALA-07). */
	| "SALA_TRAVADA"
	/** O comando não vale na fase atual. */
	| "FORA_DA_FASE"
	/** O comando é só do líder. */
	| "SO_O_LIDER"
	| "CONFIGURACAO_INVALIDA"
	/** Faltam jogadores conectados para começar o jogo (SALA-11). */
	| "POUCOS_CONECTADOS"
	/** Do servidor: a mensagem do cliente não segue o protocolo. */
	| "MENSAGEM_INVALIDA"
	/** Do servidor: o token do RECONECTAR não é de um assento desta sala. */
	| "SESSAO_INVALIDA";
