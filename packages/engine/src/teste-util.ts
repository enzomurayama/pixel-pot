import { aplicar } from "./aplicar.ts";
import type { Comando, Contexto } from "./comandos.ts";
import { type Estado, estadoInicial } from "./estado.ts";

export const contexto: Contexto = { agora: 1_000, conectados: [] };

/** Aplica um comando que precisa ser aceito, ou falha o teste. */
export function aceito(
	estado: Estado,
	comando: Comando,
	com: Contexto = contexto,
): Estado {
	const resultado = aplicar(estado, comando, com);
	if (!resultado.ok) {
		throw new Error(`comando recusado: ${resultado.erro}`);
	}
	return resultado.estado;
}

/** Uma sala em que os apelidos entraram nesta ordem, com ids j1, j2... */
export function salaCom(...apelidos: string[]): Estado {
	return apelidos.reduce(
		(estado, apelido, i) =>
			aceito(estado, {
				tipo: "ENTRAR",
				idJogador: `j${i + 1}`,
				apelido,
				versao: estado.versao,
			}),
		estadoInicial("sala-1"),
	);
}
