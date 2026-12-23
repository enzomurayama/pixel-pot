import type { IdJogador } from "./estado.ts";

/**
 * Comandos dos jogadores. O servidor preenche o idJogador de quem enviou (no
 * ENTRAR, o id novo do assento), e a versao é a do estado que o cliente via
 * (CONF-04). O próprio comando aplicado é o evento do log (ARQ-04).
 */
export type Comando =
	| { tipo: "ENTRAR"; idJogador: IdJogador; apelido: string; versao: number }
	| {
			tipo: "TROCAR_APELIDO";
			idJogador: IdJogador;
			apelido: string;
			versao: number;
	  };

/**
 * O que só o servidor sabe e passa em todo comando: o horário, quem está
 * conectado e, quando houver sorteio, a semente (ARQ-02).
 */
export type Contexto = {
	agora: number;
	conectados: readonly IdJogador[];
	semente?: number;
};
