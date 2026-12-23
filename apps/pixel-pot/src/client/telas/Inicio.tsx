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
			<div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
				<h1 className="text-4xl text-destaque">Pixel Pot</h1>
				<p>
					As fichas ficam no celular; o baralho, na mesa. Crie a sala e mande o
					link para o grupo.
				</p>
				<Button onClick={criarSala} disabled={criando}>
					{criando ? "Criando…" : "Criar sala"}
				</Button>
			</div>
		</Moldura>
	);
}
