import type { Configuracao } from "./configuracao.ts";
import type { IdJogador } from "./estado.ts";

/**
 * Comandos dos jogadores. O servidor preenche o idJogador de quem enviou (no
 * ENTRAR, o id novo do assento), e a versao é a do estado que o cliente via
 * (CONF-04). O ENTRAR vale mesmo com uma antiga, para várias pessoas entrarem
 * ao mesmo tempo.
 */
export type ComandoJogador = { idJogador: IdJogador; versao: number } & (
	| { tipo: "ENTRAR"; apelido: string }
	| { tipo: "TROCAR_APELIDO"; apelido: string }
	| { tipo: "CONFIGURAR_SALA"; configuracao: Configuracao }
	| { tipo: "COMECAR_JOGO" }
	/** Da sala, e não da rodada, que é o SAIR (SALA-16). */
	| { tipo: "SAIR_DA_SALA" }
	/**
	 * O alvo é null, a não ser que o aprimoramento atinja um jogador (APR-02).
	 * As duas escolhas dizem de qual fase de compras são, e valem enquanto ela
	 * estiver aberta, mesmo com uma versao antiga (CONF-04).
	 */
	| {
			tipo: "COMPRAR";
			compras: number;
			aprimoramento: string;
			alvo: IdJogador | null;
	  }
	| { tipo: "NAO_COMPRAR"; compras: number }
	| { tipo: "PASSAR" }
	| { tipo: "COBRIR" }
	/** O total apostado na fase depois da ação, sem o ante (APO-12). */
	| { tipo: "AUMENTAR"; novoTotal: number }
	| { tipo: "MAXIMO" }
	| { tipo: "SAIR" }
	/** Contra o jogador da vez (INA-02). */
	| { tipo: "ABRIR_VOTACAO" }
	/**
	 * Diz de qual votação é, e vale enquanto ela estiver aberta, mesmo com uma
	 * versao antiga (CONF-04).
	 */
	| { tipo: "VOTAR"; votacao: number; sim: boolean }
	| { tipo: "INICIAR_RODADA_REAL" }
	/** Mais de um é um empate (VEN-04). */
	| { tipo: "DECLARAR_VENCEDORES"; vencedores: readonly IdJogador[] }
	| { tipo: "ANULAR_RODADA" }
	| { tipo: "NOVA_PARTIDA" }
	| { tipo: "ELIMINAR_JOGADOR"; jogador: IdJogador }
	| { tipo: "DECLARAR_VENCEDOR_PARTIDA"; jogador: IdJogador }
	| { tipo: "REMOVER_JOGADOR"; jogador: IdJogador }
	| { tipo: "PASSAR_LIDERANCA"; jogador: IdJogador }
	/** De um líder offline há 2 min (LID-02). */
	| { tipo: "ASSUMIR_LIDERANCA" }
);

/**
 * Comandos do servidor, sem jogador: um prazo do estado que acabou (ARQ-08).
 * A versao é a do estado em que ele acabou.
 */
export type ComandoSistema = { versao: number } & (
	| { tipo: "TEMPO_ESGOTADO" }
	/** O líder está offline há 2 min: outro pode assumir (LID-02). */
	| { tipo: "LIDER_OFFLINE" }
	/** Só atualiza quem está conectado, pelo contexto (ARQ-09). */
	| { tipo: "VERIFICAR_PRESENCA" }
);

/** O próprio comando aplicado é o evento do log (ARQ-04). */
export type Comando = ComandoJogador | ComandoSistema;

/**
 * O que só o servidor sabe e passa em todo comando: o horário, quem está
 * conectado e, quando houver sorteio, a semente (ARQ-02).
 */
export type Contexto = {
	agora: number;
	conectados: readonly IdJogador[];
	semente?: number;
};
