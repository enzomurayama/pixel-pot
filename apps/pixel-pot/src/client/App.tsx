import { Toaster } from "sonner";
import { Prototipo } from "./prototipo/Prototipo.tsx";
import { useRota } from "./rotas.ts";
import { Inicio } from "./telas/Inicio.tsx";
import { Sala } from "./telas/Sala.tsx";

export function App() {
	const rota = useRota();

	return (
		<>
			{rota.tela === "sala" ? (
				<Sala idSala={rota.idSala} />
			) : rota.tela === "prototipo" ? (
				<Prototipo />
			) : (
				<Inicio />
			)}
			<Toaster position="top-center" />
		</>
	);
}
