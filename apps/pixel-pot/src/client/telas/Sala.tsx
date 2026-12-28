import { useEffect } from "react";
import { conectarSala } from "../sala/conexao.ts";
import { podeEnviar, telaDaSala } from "../sala/estado.ts";
import { useSala } from "../sala/loja.ts";
import { useTelaAcesa } from "../sala/telaAcesa.ts";
import { prepararSons } from "../som/tocar.ts";
import {
	Conectando,
	PartidaEmAndamento,
	SalaIndisponivel,
	VersaoIncompativel,
} from "./Avisos.tsx";
import { Lobby } from "./Lobby.tsx";
import { Partida } from "./Partida.tsx";

/** A sala (`/s/:id`): conecta e escolhe a tela pelo estado. */
export function Sala({ idSala }: { idSala: string }) {
	useEffect(prepararSons, []);
	useEffect(() => conectarSala(idSala), [idSala]);
	const estado = useSala();
	const tela = telaDaSala(estado);
	// Do lobby ao fim (seção 10): uma sala que não existe não segura a tela.
	useTelaAcesa(
		tela === "lobby" || tela === "partida" || tela === "partida-em-andamento",
	);

	// Até o efeito rodar, o store ainda é o da sala anterior.
	if (estado.idSala !== idSala) {
		return <Conectando />;
	}
	const reconectando = estado.conexao === "reconectando";
	switch (tela) {
		case "versao-incompativel":
			return <VersaoIncompativel />;
		case "indisponivel":
			return (
				<SalaIndisponivel motivo={estado.indisponivel ?? "SALA_INEXISTENTE"} />
			);
		case "conectando":
			return <Conectando falhou={reconectando} />;
		case "partida-em-andamento":
			return <PartidaEmAndamento linkBloqueado={estado.linkBloqueado} />;
		case "lobby":
			return estado.visao ? (
				<Lobby
					visao={estado.visao}
					reconectando={reconectando}
					bloqueado={!podeEnviar(estado)}
				/>
			) : (
				<Conectando />
			);
		case "partida":
			return estado.visao?.mesa ? (
				<Partida
					visao={estado.visao}
					mesa={estado.visao.mesa}
					reconectando={reconectando}
					bloqueado={!podeEnviar(estado)}
				/>
			) : (
				<Conectando />
			);
	}
}
