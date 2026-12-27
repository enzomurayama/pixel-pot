import { Component, type ReactNode } from "react";
import { TelaQuebrada } from "./Avisos.tsx";

/**
 * Sem isto, um erro ao desenhar uma tela deixa a página em branco, sem dizer
 * o que fazer. Só uma classe consegue apanhar o erro no React.
 */
export class SeQuebrar extends Component<
	{ children: ReactNode },
	{ quebrou: boolean }
> {
	override state = { quebrou: false };

	static getDerivedStateFromError() {
		return { quebrou: true };
	}

	override render() {
		return this.state.quebrou ? <TelaQuebrada /> : this.props.children;
	}
}
