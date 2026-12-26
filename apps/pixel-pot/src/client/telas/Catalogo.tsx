import {
	type Aprimoramento,
	aprimoramentosDaSala,
	type Configuracao,
	LIMITES_DO_PERSONALIZADO,
	type Personalizado,
} from "@pixel-pot/engine";
import { useCallback, useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils.ts";
import {
	CartaDeAprimoramento,
	ListaDeCartas,
} from "../pecas/Aprimoramento.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { enviarComando } from "../sala/conexao.ts";
import { Confirmacao, type Pedido } from "./Confirmacao.tsx";
import { mesmaConfiguracao } from "./configuracao.ts";
import { FormularioDoPersonalizado } from "./FormularioDoPersonalizado.tsx";
import { semPersonalizado } from "./personalizado.ts";

/** A lista, ou o que o líder abriu a partir dela, uma coisa de cada vez. */
type Aberto =
	| { passo: "lista" }
	| { passo: "formulario"; editado?: Personalizado }
	| { passo: "excluir"; pedido: Pedido };

/**
 * Os aprimoramentos da sala, oficiais e personalizados (PERS-01, PERS-05): o
 * líder liga e desliga cada um, ou todos, e salva de uma vez; os outros só
 * leem. Criar, editar e excluir um personalizado vale na hora (PERS-02). Os
 * preços são os do valor mínimo da sala (PERS-12). Como na configuração, o
 * modal só fecha quando a sala tem a lista pedida.
 */
export function Catalogo({
	configuracao,
	versao,
	lider,
	bloqueado,
	aoFechar,
}: {
	configuracao: Configuracao;
	/** A da visão de onde veio a configuração (CONF-04). */
	versao: number;
	lider: boolean;
	bloqueado: boolean;
	aoFechar: () => void;
}) {
	const id = useId();
	const [aberto, setAberto] = useState<Aberto>({ passo: "lista" });
	/** O que o líder ligou ou desligou, e ainda não salvou. */
	const [mudados, setMudados] = useState<Record<string, boolean>>({});
	const [pedida, setPedida] = useState<Configuracao | null>(null);
	/** O que ele acabou de criar ou de editar, para a lista voltar nele. */
	const [salvo, setSalvo] = useState<string | null>(null);

	const daSala = aprimoramentosDaSala(configuracao);
	const estaLigado = (aprimoramento: string) =>
		(lider ? mudados[aprimoramento] : undefined) ??
		configuracao.aprimoramentos.includes(aprimoramento);
	const ligados = daSala.filter((a) => estaLigado(a.id)).map((a) => a.id);
	const todos = ligados.length === daSala.length;
	const cheia =
		configuracao.personalizados.length >= LIMITES_DO_PERSONALIZADO.porSala;

	useEffect(() => {
		if (pedida !== null && mesmaConfiguracao(pedida, configuracao)) {
			aoFechar();
		}
	}, [pedida, configuracao, aoFechar]);

	useEffect(() => {
		if (aberto.passo === "lista" && salvo !== null) {
			document
				.getElementById(`${id}-${salvo}`)
				?.closest("li")
				?.scrollIntoView({ block: "nearest" });
		}
	}, [aberto, salvo, id]);

	/** Sai da lista, e o "Salvar" dela que ainda corre não fecha o que abriu. */
	function abrir(novo: Aberto) {
		setPedida(null);
		setAberto(novo);
	}

	const voltar = useCallback(() => {
		setSalvo(null);
		setAberto({ passo: "lista" });
	}, []);

	/** O id de um novo pode ser o de um excluído: ele começa ligado (PERS-05). */
	function voltarDoFormulario(idSalvo?: string, novo?: boolean) {
		voltar();
		if (idSalvo !== undefined) {
			setSalvo(idSalvo);
			if (novo) {
				setMudados(({ [idSalvo]: _, ...outros }) => outros);
			}
		}
	}

	/** Uma mudança depois do "Salvar" ainda não foi pedida: o modal espera. */
	function mudar(ids: readonly string[], ligado: boolean) {
		setMudados((antes) => ({
			...antes,
			...Object.fromEntries(ids.map((mudado) => [mudado, ligado])),
		}));
		setPedida(null);
	}

	function salvar() {
		const nova = { ...configuracao, aprimoramentos: ligados };
		setPedida(nova);
		if (!mesmaConfiguracao(nova, configuracao)) {
			enviarComando({ tipo: "CONFIGURAR_SALA", configuracao: nova });
		}
	}

	if (lider && aberto.passo === "formulario") {
		return (
			<FormularioDoPersonalizado
				configuracao={configuracao}
				{...(aberto.editado && { editado: aberto.editado })}
				bloqueado={bloqueado}
				aoFechar={(idSalvo) =>
					voltarDoFormulario(idSalvo, aberto.editado === undefined)
				}
			/>
		);
	}
	if (lider && aberto.passo === "excluir") {
		return (
			<Confirmacao
				pedido={aberto.pedido}
				bloqueado={bloqueado}
				aoFechar={voltar}
			/>
		);
	}
	return (
		<Dialogo titulo="Aprimoramentos" largo aoFechar={aoFechar}>
			<div className="flex flex-wrap items-center justify-between gap-x-3">
				<p role="status">
					{ligados.length} de {daSala.length} ligados
					{lider && cheia && (
						<span className="text-legenda text-marfim-sombra">
							{" "}
							({LIMITES_DO_PERSONALIZADO.porSala} criados, o máximo)
						</span>
					)}
				</p>
				{lider && (
					<div className="flex gap-3">
						<Botao
							disabled={cheia}
							onClick={() => abrir({ passo: "formulario" })}
						>
							Criar
						</Botao>
						<Botao
							cor="azul"
							onClick={() =>
								mudar(
									daSala.map((a) => a.id),
									!todos,
								)
							}
						>
							{todos ? "Desligar todos" : "Ligar todos"}
						</Botao>
					</div>
				)}
			</div>
			<ListaDeCartas
				rotulo="Catálogo de aprimoramentos"
				// Com os botões do líder, o alto do modal tem duas linhas no celular.
				className={cn(
					lider &&
						"max-h-[calc(100dvh-var(--spacing)*76)] md:max-h-[calc(100dvh-var(--spacing)*60)]",
				)}
			>
				{daSala.map((aprimoramento) => {
					const ligado = estaLigado(aprimoramento.id);
					const idNome = `${id}-${aprimoramento.id}`;
					const personalizado = configuracao.personalizados.find(
						(outro) => outro.id === aprimoramento.id,
					);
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
										onClick={() => mudar([aprimoramento.id], !ligado)}
									>
										{ligado ? "Ligado" : "Desligado"}
									</Botao>
								) : (
									<Placa cor={ligado ? "ouro" : "cinza"} pequena>
										{ligado ? "Ligado" : "Desligado"}
									</Placa>
								)}
								{lider && personalizado && (
									<div className="flex w-full gap-3 *:flex-1">
										<Botao
											cor="azul"
											aria-label={`Editar ${aprimoramento.nome}`}
											onClick={() =>
												abrir({
													passo: "formulario",
													editado: personalizado,
												})
											}
										>
											Editar
										</Botao>
										<Botao
											cor="vermelho"
											aria-label={`Excluir ${aprimoramento.nome}`}
											onClick={() =>
												abrir({
													passo: "excluir",
													pedido: pedidoDeExcluir(
														configuracao,
														aprimoramento,
														versao,
													),
												})
											}
										>
											Excluir
										</Botao>
									</div>
								)}
							</CartaDeAprimoramento>
						</li>
					);
				})}
			</ListaDeCartas>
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

/** PERS-02: excluir pede confirmação. */
function pedidoDeExcluir(
	configuracao: Configuracao,
	{ id, nome }: Aprimoramento,
	versao: number,
): Pedido {
	return {
		titulo: `Excluir ${nome}?`,
		resumo: (
			<>
				<p>Ele some da sala, e não dá para desfazer.</p>
				<p className="text-legenda text-marfim-sombra">
					Para só deixá-lo fora da próxima partida, desligue.
				</p>
			</>
		),
		rotulo: "Excluir",
		cor: "vermelho",
		comando: {
			tipo: "CONFIGURAR_SALA",
			configuracao: semPersonalizado(configuracao, id),
		},
		versao,
	};
}
