import { Howl, Howler } from "howler";
import { create } from "zustand";
import { guardarNoAparelho, lerDoAparelho } from "../sala/aparelho.ts";
import { arquivos, type NomeDoSom } from "./tabela.ts";

const CHAVE = "pixel-pot:som";

/** Se este aparelho toca os sons: começa ligado, e lembra a escolha. */
export const useSom = create<{ ligado: boolean }>()(() => ({
	ligado: lerDoAparelho(CHAVE) !== "desligado",
}));

export function ligarSom(ligado: boolean): void {
	guardarNoAparelho(CHAVE, ligado ? "ligado" : "desligado");
	useSom.setState({ ligado });
	if (!ligado) {
		Howler.stop();
	}
}

let sons: ReadonlyMap<string, Howl> | null = null;

/** Alguém já tocou na página: antes disso, o navegador não deixa sair som. */
let tocada = false;

/**
 * Baixa os sons e prepara o áudio, que destrava no primeiro toque. Só na sala:
 * a tela inicial não tem som.
 */
export function prepararSons(): void {
	if (sons !== null) {
		return;
	}
	sons = new Map(
		Object.entries(arquivos).map(([nome, src]) => [
			nome,
			new Howl({ src: [src], format: ["wav"] }),
		]),
	);
	const acordar = () => {
		tocada = true;
		// Uma ligação ou a tela apagada suspendem o áudio no iPhone.
		if (Howler.ctx && Howler.ctx.state !== "running") {
			Howler.ctx.resume().catch(() => {});
		}
	};
	for (const toque of ["pointerup", "keydown"]) {
		document.addEventListener(toque, acordar, { capture: true });
	}
}

/** Quanto um som pode esperar os que vieram antes, em ms. */
const ESPERA_MAXIMA = 3_000;

/** Quando acaba o último som da fila. */
let livreEm = 0;

/**
 * Toca um som do jogo, o único caminho para isso (VIS-04). Os que chegam
 * juntos tocam um depois do outro; o que esperaria demais já não diz nada.
 */
export function tocarSom(nome: NomeDoSom): void {
	const som = sons?.get(nome);
	if (som === undefined || !tocada || !useSom.getState().ligado) {
		return;
	}
	const agora = performance.now();
	const comeca = Math.max(agora, livreEm);
	if (comeca - agora > ESPERA_MAXIMA) {
		return;
	}
	livreEm = comeca + som.duration() * 1_000;
	setTimeout(() => {
		if (useSom.getState().ligado) {
			som.play();
		}
	}, comeca - agora);
}
