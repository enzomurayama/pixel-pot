import { useEffect } from "react";

/**
 * Pede ao aparelho que não apague a tela enquanto a página estiver à vista, e
 * devolve a função que desiste. O navegador solta o pedido quando a página some,
 * e ele é refeito quando ela volta. Sem suporte, não faz nada.
 */
export function manterTelaAcesa(): () => void {
	// Só existe em https, e não em todo navegador.
	const { wakeLock }: { wakeLock?: WakeLock } = navigator;
	if (wakeLock === undefined) {
		return () => {};
	}
	let trava: WakeLockSentinel | null = null;
	let pedindo = false;
	let ativo = true;
	const pedir = async () => {
		const jaTem = trava !== null && !trava.released;
		if (pedindo || jaTem || document.visibilityState !== "visible") {
			return;
		}
		pedindo = true;
		try {
			const nova = await wakeLock.request("screen");
			if (ativo) {
				trava = nova;
			} else {
				await nova.release();
			}
		} catch {
			// Recusado (pouca bateria, ou falta um toque): o próximo toque tenta.
		} finally {
			pedindo = false;
		}
	};
	pedir();
	document.addEventListener("visibilitychange", pedir);
	document.addEventListener("click", pedir);
	return () => {
		ativo = false;
		document.removeEventListener("visibilitychange", pedir);
		document.removeEventListener("click", pedir);
		trava?.release().catch(() => {});
	};
}

/** A tela fica acesa enquanto `acesa` for verdade. */
export function useTelaAcesa(acesa: boolean): void {
	useEffect(() => (acesa ? manterTelaAcesa() : undefined), [acesa]);
}
