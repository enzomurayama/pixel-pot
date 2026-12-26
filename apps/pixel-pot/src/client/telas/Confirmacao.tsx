import type { ComandoCliente } from "@pixel-pot/engine";
import { AlertDialog } from "radix-ui";
import type { ReactNode } from "react";
import { Contador } from "../mesa/Contador.tsx";
import { Botao, type CorBotao } from "../pecas/Botao.tsx";
import { Alerta } from "../pecas/Dialogo.tsx";
import { enviarComando } from "../sala/conexao.ts";
import type { QualPrazo } from "../sala/prazo.ts";

/** Uma ação à espera da confirmação de quem a pediu (CONF-02). */
export type Pedido = {
	/** A pergunta: "Começar o jogo?". */
	titulo: string;
	/** O resumo da ação e o saldo depois dela (CONF-03). */
	resumo: ReactNode;
	/** O botão que confirma. */
	rotulo: string;
	cor: CorBotao;
	/** O que vai ao servidor; uma função, se não é um comando do jogo. */
	comando: ComandoCliente | (() => void);
	/** Uma segunda resposta, ao lado da principal: o "não" de uma votação. */
	outra?: { rotulo: string; cor: CorBotao; comando: ComandoCliente };
	/**
	 * A versão da visão de onde saiu o resumo. Vai no comando no lugar da
	 * atual: se a sala mudou com o modal aberto, o servidor recusa (CONF-04).
	 */
	versao: number;
};

/**
 * O modal de confirmação de todas as ações finais. O pedido é uma foto do
 * momento em que ele abriu: o que a pessoa leu é o que ela confirma.
 */
export function Confirmacao({
	pedido,
	bloqueado,
	contador,
	aoFechar,
	children,
}: {
	pedido: Pedido;
	/** Não dá para enviar agora. */
	bloqueado: boolean;
	/** O tempo que a ação tem para ser confirmada, se tem. */
	contador?: QualPrazo;
	aoFechar: () => void;
	/** Os campos de um pedido que se ajusta antes de confirmar. */
	children?: ReactNode;
}) {
	const { titulo, resumo, rotulo, cor, comando, outra, versao } = pedido;

	function confirmar(escolhido: Pedido["comando"]) {
		if (typeof escolhido === "function") {
			escolhido();
		} else {
			enviarComando(escolhido, versao);
		}
		aoFechar();
	}

	return (
		<Alerta
			placa={
				<span className="flex items-center gap-2">
					Confirmar
					{contador && <Contador qual={contador} />}
				</span>
			}
			aoFechar={aoFechar}
		>
			<div className="flex flex-col gap-4 text-center deitado:gap-2">
				<AlertDialog.Title className="texto-contorno wrap-anywhere text-balance text-ouro-claro text-titulo leading-none">
					{titulo}
				</AlertDialog.Title>
				{children}
				<AlertDialog.Description asChild>
					<div className="wrap-anywhere flex flex-col gap-3 text-balance deitado:gap-2">
						{resumo}
					</div>
				</AlertDialog.Description>
				{/*
				 * O "Voltar" vem primeiro: é ele que recebe o foco ao abrir. Um
				 * rótulo longo vai para a linha de baixo.
				 */}
				<div className="flex flex-wrap gap-3 *:flex-1">
					<AlertDialog.Cancel asChild>
						<Botao cor="cinza">Voltar</Botao>
					</AlertDialog.Cancel>
					{outra && (
						<Botao
							cor={outra.cor}
							disabled={bloqueado}
							onClick={() => confirmar(outra.comando)}
						>
							{outra.rotulo}
						</Botao>
					)}
					<Botao
						cor={cor}
						disabled={bloqueado}
						onClick={() => confirmar(comando)}
					>
						{rotulo}
					</Botao>
				</div>
			</div>
		</Alerta>
	);
}
