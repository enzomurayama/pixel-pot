import { useState } from "react";
import { Button } from "@/components/ui/8bit/button.tsx";
import { toast } from "@/components/ui/8bit/toast.tsx";
import { caminhoDaSala, navegar } from "../rotas.ts";
import { Moldura } from "./Moldura.tsx";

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
			toast("Não deu para criar a sala. Tente de novo.");
			setCriando(false);
		}
	}

	return (
		<Moldura>
			{/* No celular em pé, uma coluna; deitado e em telas largas, o nome e o
			    texto de um lado e a ação do outro. */}
			<div className="grid flex-1 content-center items-center justify-items-center gap-6 text-center md:grid-cols-[3fr_2fr] md:gap-10 md:text-start deitado:grid-cols-[3fr_2fr] deitado:text-start">
				<div className="flex flex-col gap-4 md:gap-6">
					<h1 className="text-4xl text-destaque md:text-6xl lg:text-7xl">
						Pixel Pot
					</h1>
					<p className="max-w-prose md:text-xl lg:text-2xl">
						As fichas ficam no celular; o baralho, na mesa. Crie a sala e mande
						o link para o grupo.
					</p>
				</div>
				<Button
					onClick={criarSala}
					disabled={criando}
					className="md:h-14 md:px-8 md:text-xl"
				>
					{criando ? "Criando…" : "Criar sala"}
				</Button>
			</div>
		</Moldura>
	);
}
