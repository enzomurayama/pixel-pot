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
	| "NAO_E_SUA_VEZ"
	/** A ação existe, mas não agora: passar depois de um aumento, por exemplo. */
	| "ACAO_INDISPONIVEL"
	/** O novo total está fora dos limites do aumento (APO-07, APO-12). */
	| "AUMENTO_INVALIDO"
	/** Um aprimoramento impede de aumentar e de apostar o máximo (EFE-03). */
	| "AUMENTO_BLOQUEADO"
	/** A ação chegou depois do prazo do turno (INA-01). */
	| "PRAZO_ESGOTADO"
	/** Do servidor: o TEMPO_ESGOTADO só vale a partir do prazo. */
	| "PRAZO_ABERTO"
	/** Vencedor que não está na rodada, repetido, ou nenhum (VEN-03). */
	| "VENCEDOR_INVALIDO"
	/** O turno está pausado por uma votação (INA-02). */
	| "VOTACAO_ABERTA"
	/** Já houve uma votação neste turno. */
	| "VOTACAO_JA_FEITA"
	/** Depois do custo, o saldo não cobriria o teto da rodada. */
	| "SALDO_NAO_COBRE_VOTACAO"
	/** A votação é contra o jogador da vez, e ele não pode abri-la. */
	| "ALVO_NAO_ABRE_VOTACAO"
	/** O voto é de uma votação que já acabou. */
	| "VOTACAO_ENCERRADA"
	/** O jogador não era eleitor quando a votação abriu. */
	| "NAO_E_ELEITOR"
	| "VOTO_JA_DADO"
	/** A escolha é de uma fase de compras que já fechou (CONF-04). */
	| "COMPRAS_ENCERRADAS"
	/** Uma escolha por rodada (APR-04), ou sem saldo para escolher. */
	| "JA_ESCOLHEU"
	/** O aprimoramento não está ligado na sala. */
	| "APRIMORAMENTO_INDISPONIVEL"
	/** Depois do preço, o saldo ficaria abaixo do valor mínimo (APR-18). */
	| "SALDO_NAO_COBRE_COMPRA"
	/** Falta o alvo, sobra um, ou ele não é outro jogador da partida (APR-02). */
	| "ALVO_INVALIDO"
	/** O jogador do comando já foi eliminado ou não está na mesa. */
	| "JOGADOR_FORA_DA_PARTIDA"
	/** O jogador do comando não tem assento na sala. */
	| "JOGADOR_FORA_DA_SALA"
	/** Para sair, o líder usa o SAIR_DA_SALA (INA-04, SALA-16). */
	| "LIDER_NAO_SE_REMOVE"
	/** A liderança só passa a quem está na sala e conectado (LID-03). */
	| "NOVO_LIDER_DESCONECTADO"
	/** O líder voltou, ou ainda não está offline há 2 min (LID-02). */
	| "LIDER_PRESENTE"
	/** Do servidor: a mensagem do cliente não segue o protocolo. */
	| "MENSAGEM_INVALIDA"
	/** Do servidor: o token do RECONECTAR não é de um assento desta sala. */
	| "SESSAO_INVALIDA"
	/** Do servidor: o link de reatribuição já foi usado ou anulado (SALA-09). */
	| "CODIGO_INVALIDO"
	/** Do servidor: o aparelho que abriu o link já tem outro assento na sala. */
	| "APARELHO_COM_ASSENTO"
	/** Do servidor: o link vale, mas não abre antes da revelação (SALA-09). */
	| "LINK_BLOQUEADO";
