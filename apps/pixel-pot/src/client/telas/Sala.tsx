import { useEffect } from "react";
import { conectarSala } from "../sala/conexao.ts";
import { podeEnviar, telaDaSala } from "../sala/estado.ts";
import { useSala } from "../sala/loja.ts";
import {
	Conectando,
	PartidaEmAndamento,
	SalaIndisponivel,
	VersaoIncompativel,
} from "./Avisos.tsx";
import { Lobby } from "./Lobby.tsx";

/** A sala (`/s/:id`): conecta e escolhe a tela pelo estado. */
export function Sala({ idSala }: { idSala: string }) {
	useEffect(() => conectarSala(idSala), [idSala]);
	const estado = useSala();

	// Até o efeito rodar, o store ainda é o da sala anterior.
	if (estado.idSala !== idSala) {
		return <Conectando />;
	}
	switch (telaDaSala(estado)) {
		case "versao-incompativel":
			return <VersaoIncompativel />;
		case "indisponivel":
			return (
				<SalaIndisponivel motivo={estado.indisponivel ?? "SALA_INEXISTENTE"} />
			);
		case "conectando":
			return <Conectando />;
		case "partida-em-andamento":
			return <PartidaEmAndamento />;
		case "lobby":
			return estado.visao ? (
				<Lobby
					visao={estado.visao}
					reconectando={estado.conexao === "reconectando"}
					enviando={estado.pendente !== null}
					bloqueado={!podeEnviar(estado)}
				/>
			) : (
				<Conectando />
			);
	}
}
