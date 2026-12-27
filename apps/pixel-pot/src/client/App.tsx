import { Toaster } from "sonner";
import { useRota } from "./rotas.ts";
import { Inicio } from "./telas/Inicio.tsx";
import { Sala } from "./telas/Sala.tsx";

export function App() {
	const rota = useRota();

	return (
		<>
			{rota.tela === "sala" ? <Sala idSala={rota.idSala} /> : <Inicio />}
			<Toaster
				position="top-center"
				theme="dark"
				containerAriaLabel="Recados"
				// No celular, o recado tem a largura da tela: abaixo dos botões do
				// alto, para não os cobrir.
				mobileOffset={{ top: 64 }}
			/>
		</>
	);
}
