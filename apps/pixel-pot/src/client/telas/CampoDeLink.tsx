import { avisar } from "../avisar.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Moldura } from "../pecas/Moldura.tsx";

/**
 * Um link para mandar a alguém. Com `compartilhar`, o botão abre a folha de
 * compartilhar do aparelho e, onde ela não existe, copia o link.
 */
export function CampoDeLink({
	rotulo,
	link,
	compartilhar,
}: {
	rotulo: string;
	link: string;
	/** O texto que acompanha o link. */
	compartilhar?: string;
}) {
	const dados = { title: "Pixel Pot", text: compartilhar ?? "", url: link };
	const compartilha =
		compartilhar !== undefined && (navigator.canShare?.(dados) ?? false);

	async function copiar() {
		try {
			await navigator.clipboard.writeText(link);
			avisar("Link copiado.");
		} catch {
			avisar("Não deu para copiar. Selecione o link e copie à mão.");
		}
	}

	async function mandar() {
		try {
			await navigator.share(dados);
		} catch (erro) {
			// Fechar a folha sem escolher ninguém não é um erro.
			if (!(erro instanceof DOMException && erro.name === "AbortError")) {
				await copiar();
			}
		}
	}

	return (
		<div className="flex items-center gap-3">
			<Moldura nome="carta" espaco={null} className="min-w-0 flex-1 px-2">
				<input
					aria-label={rotulo}
					readOnly
					value={link}
					onFocus={({ currentTarget }) => currentTarget.select()}
					className="contorno-de-foco block min-h-11 w-full min-w-0 truncate bg-transparent text-contorno text-legenda"
				/>
			</Moldura>
			<Botao onClick={compartilha ? mandar : copiar}>
				{compartilha ? "Compartilhar" : "Copiar link"}
			</Botao>
		</div>
	);
}
