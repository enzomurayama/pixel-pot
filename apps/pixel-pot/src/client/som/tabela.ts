import aposta from "./arquivos/aposta.wav";
import compra from "./arquivos/compra.wav";
import efeito from "./arquivos/efeito.wav";
import eliminacao from "./arquivos/eliminacao.wav";
import erro from "./arquivos/erro.wav";
import passar from "./arquivos/passar.wav";
import prazoAcabando from "./arquivos/prazo-acabando.wav";
import revelacao from "./arquivos/revelacao.wav";
import sair from "./arquivos/sair.wav";
import suaVez from "./arquivos/sua-vez.wav";
import vitoriaPartida from "./arquivos/vitoria-partida.wav";
import vitoriaRodada from "./arquivos/vitoria-rodada.wav";
import votacao from "./arquivos/votacao.wav";

/**
 * O arquivo de cada som do jogo (VIS-04). Trocar um som é trocar o .wav; os
 * candidatos estão na branch `prototype/sounds` (VIS-05).
 */
export const arquivos = {
	aposta,
	passar,
	sair,
	"sua-vez": suaVez,
	compra,
	revelacao,
	efeito,
	votacao,
	"prazo-acabando": prazoAcabando,
	"vitoria-rodada": vitoriaRodada,
	eliminacao,
	"vitoria-partida": vitoriaPartida,
	erro,
};

export type NomeDoSom = keyof typeof arquivos;
