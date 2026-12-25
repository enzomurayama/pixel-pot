import { agir, esgotarTempo } from "./apostas.ts";
import type { Comando, Contexto } from "./comandos.ts";
import { controlarPartida, sairDaSala } from "./controles.ts";
import type { CodigoErro } from "./erros.ts";
import type { Estado } from "./estado.ts";
import { configurarSala, entrar, trocarApelido } from "./lobby.ts";
import { comecarJogo, novaPartida } from "./partida.ts";
import { controlarRodadaReal } from "./rodada-real.ts";
import { abrirVotacao, votar } from "./votacao.ts";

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
	// CONF-04: recusa o comando feito sobre um estado que já mudou. O voto diz de
	// qual votação é, e quem o confere é ela.
	if (comando.tipo !== "VOTAR" && comando.versao !== estado.versao) {
		return { ok: false, erro: "VERSAO_ANTIGA" };
	}
	const novo = executar(estado, comando, contexto);
	if (typeof novo === "string") {
		return { ok: false, erro: novo };
	}
	return { ok: true, estado: { ...novo, versao: estado.versao + 1 } };
}

/** A regra de cada comando: o novo estado, ou o código do erro. */
function executar(
	estado: Estado,
	comando: Comando,
	contexto: Contexto,
): Estado | CodigoErro {
	switch (comando.tipo) {
		case "ENTRAR":
			return entrar(estado, comando, contexto);
		case "TROCAR_APELIDO":
			return trocarApelido(estado, comando);
		case "CONFIGURAR_SALA":
			return configurarSala(estado, comando);
		case "COMECAR_JOGO":
			return comecarJogo(estado, comando, contexto);
		case "SAIR_DA_SALA":
			return sairDaSala(estado, comando, contexto);
		case "PASSAR":
		case "COBRIR":
		case "AUMENTAR":
		case "MAXIMO":
		case "SAIR":
			return agir(estado, comando, contexto);
		case "ABRIR_VOTACAO":
			return abrirVotacao(estado, comando, contexto);
		case "VOTAR":
			return votar(estado, comando, contexto);
		case "INICIAR_RODADA_REAL":
		case "DECLARAR_VENCEDORES":
		case "ANULAR_RODADA":
			return controlarRodadaReal(estado, comando, contexto);
		case "NOVA_PARTIDA":
			return novaPartida(estado, comando);
		case "ELIMINAR_JOGADOR":
		case "DECLARAR_VENCEDOR_PARTIDA":
		case "REMOVER_JOGADOR":
		case "PASSAR_LIDERANCA":
			return controlarPartida(estado, comando, contexto);
		case "TEMPO_ESGOTADO":
			return esgotarTempo(estado, contexto);
	}
}
