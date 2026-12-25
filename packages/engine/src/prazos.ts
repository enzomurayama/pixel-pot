import type { ComandoSistema } from "./comandos.ts";
import type { Configuracao } from "./configuracao.ts";

/** O horário em que acaba um turno que começa agora (INA-01, SALA-06). */
export function prazoDoTurno(
	{ tempoTurno }: Configuracao,
	agora: number,
): number {
	return agora + tempoTurno * 1_000;
}

/** Um prazo do estado e o comando do sistema que ele gera ao acabar. */
export type Prazo = { horario: number; tipo: ComandoSistema["tipo"] };
