import { agir, esgotarTempo } from "./apostas.ts";
import type { Comando, Contexto } from "./comandos.ts";
import {
	escolherCompra,
	esgotarCompras,
	fecharComprasSePronto,
} from "./compras.ts";
import { controlarPartida, sairDaSala } from "./controles.ts";
import type { CodigoErro } from "./erros.ts";
import type { Estado } from "./estado.ts";
import { configurarSala, entrar, trocarApelido } from "./lobby.ts";
import { emRodada } from "./mesa.ts";
import { comecarJogo, novaPartida } from "./partida.ts";
import {
	assumirLideranca,
	comPrazoDaPresenca,
	comPresenca,
	devolverTurno,
	liberarLideranca,
	presencaMudou,
	soPresenca,
} from "./presenca.ts";
import { controlarRodadaReal } from "./rodada-real.ts";
import { abrirVotacao, votar } from "./votacao.ts";

export type Resultado =
	| {
			ok: true;
			estado: Estado;
			/**
			 * Falso só num comando de presença que não encontrou nada de novo: não há
			 * evento para o log nem visão nova (ARQ-09).
			 */
			mudou: boolean;
	  }
	| { ok: false; erro: CodigoErro };

/**
 * Aplica um comando ao estado, sem efeitos colaterais (ARQ-02): o mesmo
 * estado, comando e contexto dão sempre o mesmo resultado, e o estado
 * recebido não muda. Todos atualizam a presença (ARQ-09), que pode fechar a
 * fase de compras (INA-05). Cada comando aceito sobe a versao em 1, menos os
 * que só mexem na presença.
 */
export function aplicar(
	estado: Estado,
	comando: Comando,
	contexto: Contexto,
): Resultado {
	// CONF-04: recusa o comando feito sobre um estado que já mudou.
	if (
		!ACEITA_VERSAO_ANTIGA.has(comando.tipo) &&
		comando.versao !== estado.versao
	) {
		return { ok: false, erro: "VERSAO_ANTIGA" };
	}
	const novo = executar(estado, comando, contexto);
	if (typeof novo === "string") {
		return { ok: false, erro: novo };
	}
	const { agora } = contexto;
	const presente = comPresenca(estado, novo, contexto);
	const pronto = fecharComprasSePronto(presente, agora);
	const depois = comPrazoDaPresenca(pronto, agora);
	if (pronto === presente && soPresenca(estado, comando, contexto)) {
		return { ok: true, estado: depois, mudou: presencaMudou(estado, depois) };
	}
	return {
		ok: true,
		estado: { ...depois, versao: estado.versao + 1 },
		mudou: true,
	};
}

/**
 * Os comandos que valem com uma versao antiga (CONF-04). O voto e a compra
 * dizem de qual votação ou fase são, e quem os confere é ela. Entrar não
 * depende de quem entrou antes: as regras do lobby conferem o resto.
 */
const ACEITA_VERSAO_ANTIGA: ReadonlySet<Comando["tipo"]> = new Set([
	"ENTRAR",
	"VOTAR",
	"COMPRAR",
	"NAO_COMPRAR",
]);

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
		case "COMPRAR":
		case "NAO_COMPRAR":
			return escolherCompra(estado, comando, contexto);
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
		case "ASSUMIR_LIDERANCA":
			return assumirLideranca(estado, comando, contexto);
		case "TEMPO_ESGOTADO":
			return estado.fase === "COMPRAS" && emRodada(estado)
				? esgotarCompras(estado, contexto.agora)
				: (devolverTurno(estado, contexto) ?? esgotarTempo(estado, contexto));
		case "LIDER_OFFLINE":
			return liberarLideranca(estado, contexto);
		case "VERIFICAR_PRESENCA":
			return estado;
	}
}
