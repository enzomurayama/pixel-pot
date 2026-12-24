import type { Comando, Contexto } from "./comandos.ts";
import type { CodigoErro } from "./erros.ts";
import type { Estado } from "./estado.ts";
import { entrar, trocarApelido } from "./lobby.ts";

export type Resultado =
	{ ok: true; estado: Estado } | { ok: false; erro: CodigoErro };

/**
 * Aplica um comando ao estado, sem efeitos colaterais (ARQ-02): o mesmo
 * estado, comando e contexto dão sempre o mesmo resultado, e o estado
 * recebido não muda. Cada comando aceito sobe a versao em 1.
 */
export function aplicar(
	estado: Estado,
	comando: Comando,
	contexto: Contexto,
): Resultado {
	// CONF-04: recusa o comando feito sobre um estado que já mudou.
	if (comando.versao !== estado.versao) {
		return { ok: false, erro: "VERSAO_ANTIGA" };
	}
	const novo =
		comando.tipo === "ENTRAR"
			? entrar(estado, comando, contexto)
			: trocarApelido(estado, comando);
	if (typeof novo === "string") {
		return { ok: false, erro: novo };
	}
	return { ok: true, estado: { ...novo, versao: estado.versao + 1 } };
}
