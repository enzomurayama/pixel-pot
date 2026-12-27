import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { manterPixelInteiro } from "./pecas/pixel.ts";
import { SeQuebrar } from "./telas/SeQuebrar.tsx";
import "./tema.css";

const raiz = document.getElementById("root");
if (!raiz) {
	throw new Error("Elemento #root não encontrado");
}

manterPixelInteiro();

createRoot(raiz).render(
	<StrictMode>
		<SeQuebrar>
			<App />
		</SeQuebrar>
	</StrictMode>,
);
