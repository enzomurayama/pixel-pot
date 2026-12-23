import { useEffect, useState } from "react";

type Saude = { ok: boolean; versaoProtocolo: number };

export function App() {
	const [versao, setVersao] = useState<number | null>(null);
	const [falhou, setFalhou] = useState(false);

	useEffect(() => {
		fetch("/api/saude")
			.then((resposta) => resposta.json() as Promise<Saude>)
			.then((saude) => setVersao(saude.versaoProtocolo))
			.catch(() => setFalhou(true));
	}, []);

	return (
		<main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-mesa p-6 font-sans text-texto">
			<h1 className="text-4xl font-bold text-destaque">Pixel Pot</h1>
			<p>Em construção.</p>
			<p>
				Versão do protocolo:{" "}
				{falhou ? "indisponível" : (versao ?? "carregando…")}
			</p>
		</main>
	);
}
