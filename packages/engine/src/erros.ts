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
	/** Do servidor: a mensagem do cliente não segue o protocolo. */
	| "MENSAGEM_INVALIDA"
	/** Do servidor: o token do RECONECTAR não é de um assento desta sala. */
	| "SESSAO_INVALIDA";
