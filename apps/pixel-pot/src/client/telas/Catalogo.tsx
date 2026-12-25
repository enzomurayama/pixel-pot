import { CATALOGO, type Configuracao } from "@pixel-pot/engine";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils.ts";
import { CartaDeAprimoramento } from "../pecas/Aprimoramento.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { enviarComando } from "../sala/conexao.ts";
import { mesmaConfiguracao } from "./configuracao.ts";

/**
 * O catálogo da sala (PERS-01): o líder liga e desliga cada aprimoramento, ou
 * todos, e salva de uma vez; os outros só leem. Os preços são os do valor
 * mínimo da sala (PERS-12). Como na configuração, o modal só fecha quando a
 * sala tem a lista pedida.
 */
export function Catalogo({
	configuracao,
	lider,
	bloqueado,
	aoFechar,
}: {
	configuracao: Configuracao;
	lider: boolean;
	bloqueado: boolean;
	aoFechar: () => void;
}) {
	const id = useId();
	/** O que o líder mudou; até a primeira mudança, vale a lista da sala. */
	const [rascunho, setRascunho] = useState<string[] | null>(null);
	const [pedida, setPedida] = useState<Configuracao | null>(null);
	const ligados = (lider ? rascunho : null) ?? configuracao.aprimoramentos;
	const todos = ligados.length === CATALOGO.length;

	useEffect(() => {
		if (pedida !== null && mesmaConfiguracao(pedida, configuracao)) {
			aoFechar();
		}
	}, [pedida, configuracao, aoFechar]);

	/** Uma mudança depois do "Salvar" ainda não foi pedida: o modal espera. */
	function mudar(aprimoramentos: string[]) {
		setRascunho(aprimoramentos);
		setPedida(null);
	}

	function salvar() {
		const nova = { ...configuracao, aprimoramentos: ligados };
		setPedida(nova);
		if (!mesmaConfiguracao(nova, configuracao)) {
			enviarComando({ tipo: "CONFIGURAR_SALA", configuracao: nova });
		}
	}

	return (
		<Dialogo titulo="Aprimoramentos" largo aoFechar={aoFechar}>
			<div className="flex flex-wrap items-center justify-between gap-x-3">
				<p role="status">
					{ligados.length} de {CATALOGO.length} ligados
				</p>
				{lider && (
					<Botao
						cor="azul"
						onClick={() => mudar(todos ? [] : CATALOGO.map((a) => a.id))}
					>
						{todos ? "Desligar todos" : "Ligar todos"}
					</Botao>
				)}
			</div>
			{/* Só a lista rola: os botões ficam sempre à vista. */}
			<ul
				aria-label="Catálogo de aprimoramentos"
				// biome-ignore lint/a11y/noNoninteractiveTabindex: rola pelo teclado
				tabIndex={0}
				className="contorno-de-foco grid max-h-[calc(100dvh-var(--spacing)*60)] min-h-32 gap-3 overflow-y-auto overscroll-contain md:grid-cols-2 deitado:max-h-[calc(100dvh-var(--spacing)*52)] deitado:grid-cols-2"
			>
				{CATALOGO.map((aprimoramento) => {
					const ligado = ligados.includes(aprimoramento.id);
					const idNome = `${id}-${aprimoramento.id}`;
					return (
						<li key={aprimoramento.id}>
							<CartaDeAprimoramento
								aprimoramento={aprimoramento}
								valorMinimo={configuracao.valorMinimo}
								apagada={!ligado}
								idNome={idNome}
							>
								{lider ? (
									<Botao
										role="switch"
										aria-checked={ligado}
										aria-labelledby={idNome}
										cor={ligado ? "verde" : "cinza"}
										className="min-w-[8rem]"
										onClick={() =>
											mudar(
												ligado
													? ligados.filter(
															(outro) => outro !== aprimoramento.id,
														)
													: [...ligados, aprimoramento.id],
											)
										}
									>
										{ligado ? "Ligado" : "Desligado"}
									</Botao>
								) : (
									<Placa cor={ligado ? "ouro" : "cinza"} pequena>
										{ligado ? "Ligado" : "Desligado"}
									</Placa>
								)}
							</CartaDeAprimoramento>
						</li>
					);
				})}
			</ul>
			<div className={cn("grid gap-3", lider && "grid-cols-2")}>
				<Botao cor="cinza" onClick={aoFechar}>
					Voltar
				</Botao>
				{lider && (
					<Botao cor="azul" disabled={bloqueado} onClick={salvar}>
						Salvar
					</Botao>
				)}
			</div>
		</Dialogo>
	);
}
