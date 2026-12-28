import type { MensagemServidor, VisaoJogador } from "@pixel-pot/engine";
import { alguemCaiu, verEliminados } from "../mesa/tremor.ts";
import type { ComandoPendente, EstadoSala } from "../sala/estado.ts";
import type { NomeDoSom } from "./tabela.ts";

/**
 * Os sons de uma mensagem do servidor neste aparelho, na ordem em que tocam:
 * o que a pessoa fez, o que houve na mesa e a vez dela.
 */
export function sonsDaMensagem(
	antes: Pick<EstadoSala, "visao" | "pendente">,
	mensagem: MensagemServidor,
): NomeDoSom[] {
	switch (mensagem.tipo) {
		case "VISAO": {
			const { visao } = mensagem;
			// A primeira visão mostra o que já tinha acontecido.
			return antes.visao === null
				? []
				: [
						...daAcao(antes.visao, visao, antes.pendente),
						...daMesa(antes.visao, visao),
						...daVez(antes.visao, visao),
					];
		}
		case "ERRO":
			// Só para quem agiu. O líder eliminado ouve só os eventos da mesa.
			return mensagem.idComando !== null &&
				mensagem.idComando === antes.pendente?.idComando &&
				antes.visao !== null &&
				lugarDe(antes.visao)?.situacao !== "ELIMINADO"
				? ["erro"]
				: [];
		default:
			return [];
	}
}

function lugarDe({ eu, mesa }: VisaoJogador) {
	return mesa?.lugares.find(({ id }) => id === eu);
}

/** A partida e a rodada de uma visão. */
function rodadaDe({ mesa }: VisaoJogador): string {
	return `${mesa?.partida}.${mesa?.rodada}`;
}

/** Uma rodada acabou entre as duas visões da mesma partida. */
function acabouRodada(antes: VisaoJogador, depois: VisaoJogador): boolean {
	const ultima = depois.mesa?.ultimaRodada ?? null;
	return ultima !== null && ultima.numero !== antes.mesa?.ultimaRodada?.numero;
}

/**
 * O que esta pessoa pediu e já se vê na mesa. Se o tempo acabou e o app agiu
 * por ela (INA-01), ou se outro comando passou na frente (CONF-04), não toca.
 */
function daAcao(
	antes: VisaoJogador,
	depois: VisaoJogador,
	pendente: ComandoPendente | null,
): NomeDoSom[] {
	const lugar = lugarDe(depois);
	if (pendente === null || lugar === undefined) {
		return [];
	}
	switch (pendente.comando.tipo) {
		case "COBRIR":
		case "AUMENTAR":
		case "MAXIMO":
			return lugar.aposta > (lugarDe(antes)?.aposta ?? 0) ? ["aposta"] : [];
		case "PASSAR":
			return antes.mesa?.vez === antes.eu && depois.mesa?.vez !== depois.eu
				? ["passar"]
				: [];
		case "SAIR":
			// Quando só resta um, a rodada acaba no mesmo comando (APO-09).
			return lugar.situacao === "SAIU" ||
				(acabouRodada(antes, depois) &&
					depois.mesa?.ultimaRodada?.tipo === "VITORIA_AUTOMATICA")
				? ["sair"]
				: [];
		case "COMPRAR":
			return antes.mesa?.minhaCompra == null && depois.mesa?.minhaCompra != null
				? ["compra"]
				: [];
		default:
			return [];
	}
}

/** O que houve na mesa, e todos ouvem. */
function daMesa(antes: VisaoJogador, depois: VisaoJogador): NomeDoSom[] {
	const { mesa } = depois;
	if (
		mesa === null ||
		antes.mesa === null ||
		antes.mesa.partida !== mesa.partida
	) {
		return [];
	}
	const sons: NomeDoSom[] = [];
	const { votacao } = mesa;
	if (votacao !== null && votacao.id !== antes.mesa.votacao?.id) {
		sons.push("votacao");
	}
	const jaReveladas =
		antes.mesa.comprasReveladas !== null &&
		rodadaDe(antes) === rodadaDe(depois);
	if (mesa.comprasReveladas?.length && !jaReveladas) {
		sons.push("revelacao");
		if (mesa.efeitosACumprir.length > 0) {
			sons.push("efeito");
		}
	}
	// Primeiro, porque a tela treme na hora (VIS-02).
	if (alguemCaiu(verEliminados(antes.mesa), verEliminados(mesa))) {
		sons.push("eliminacao");
	}
	// O fim da partida é também o da última rodada: toca só o dele.
	if (depois.fase === "FIM") {
		if (antes.fase !== "FIM") {
			sons.push("vitoria-partida");
		}
	} else if (
		acabouRodada(antes, depois) &&
		mesa.ultimaRodada?.tipo !== "ANULADA"
	) {
		sons.push("vitoria-rodada");
	}
	return sons;
}

/** A vez chegou a esta pessoa, e só ela ouve. */
function daVez(antes: VisaoJogador, depois: VisaoJogador): NomeDoSom[] {
	const minha = ({ eu, mesa }: VisaoJogador) => eu !== null && mesa?.vez === eu;
	const jaEra = minha(antes) && rodadaDe(antes) === rodadaDe(depois);
	return minha(depois) && !jaEra ? ["sua-vez"] : [];
}
