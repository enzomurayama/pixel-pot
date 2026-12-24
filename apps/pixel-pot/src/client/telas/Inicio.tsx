import { useState } from "react";
import { avisar } from "../avisar.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { caminhoDaSala, navegar } from "../rotas.ts";
import { Fundo } from "./Fundo.tsx";

/** A tela inicial: criar a sala (SALA-01). */
export function Inicio() {
	const [criando, setCriando] = useState(false);

	async function criarSala() {
		setCriando(true);
		try {
			const resposta = await fetch("/api/salas", { method: "POST" });
			if (!resposta.ok) {
				throw new Error(`POST /api/salas: ${resposta.status}`);
			}
			const { idSala } = (await resposta.json()) as { idSala: string };
			navegar(caminhoDaSala(idSala));
		} catch {
			avisar("Não deu para criar a sala. Tente de novo.");
			setCriando(false);
		}
	}

	return (
		<Fundo>
			{/* No celular em pé, uma coluna; deitado e em telas largas, o nome e o
			    texto de um lado e a ação do outro. */}
			<div className="grid flex-1 content-center items-center justify-items-center gap-6 text-center md:grid-cols-[3fr_2fr] md:text-start deitado:grid-cols-[3fr_2fr] deitado:text-start">
				<div className="flex flex-col gap-3">
					<h1 className="texto-contorno text-numero text-ouro-claro leading-none">
						Pixel Pot
					</h1>
					<p className="max-w-prose">
						As fichas ficam no celular; o baralho, na mesa. Crie a sala e mande
						o link para o grupo.
					</p>
				</div>
				<Botao onClick={criarSala} disabled={criando}>
					{criando ? "Criando…" : "Criar sala"}
				</Botao>
			</div>
		</Fundo>
	);
}
