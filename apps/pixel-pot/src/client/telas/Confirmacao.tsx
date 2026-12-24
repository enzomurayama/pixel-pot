import type { ComandoCliente } from "@pixel-pot/engine";
import { AlertDialog } from "radix-ui";
import type { ReactNode } from "react";
import { Contador } from "../mesa/Contador.tsx";
import { Botao, type CorBotao } from "../pecas/Botao.tsx";
import { Alerta } from "../pecas/Dialogo.tsx";
import { enviarComando } from "../sala/conexao.ts";

/** Uma ação à espera da confirmação de quem a pediu (CONF-02). */
export type Pedido = {
	/** A pergunta: "Começar o jogo?". */
	titulo: string;
	/** O resumo da ação e o saldo depois dela (CONF-03). */
	resumo: ReactNode;
	/** O botão que confirma. */
	rotulo: string;
	cor: CorBotao;
	comando: ComandoCliente;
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
	noTurno = false,
	aoFechar,
	children,
}: {
	pedido: Pedido;
	/** Não dá para enviar agora. */
	bloqueado: boolean;
	/** Uma ação da vez, que tem hora para acabar. */
	noTurno?: boolean;
	aoFechar: () => void;
	/** Os campos de um pedido que se ajusta antes de confirmar. */
	children?: ReactNode;
}) {
	const { titulo, resumo, rotulo, cor, comando, versao } = pedido;

	function confirmar() {
		enviarComando(comando, versao);
		aoFechar();
	}

	return (
		<Alerta
			placa={
				<span className="flex items-center gap-2">
					Confirmar
					{noTurno && <Contador />}
				</span>
			}
			aoFechar={aoFechar}
		>
			<div className="flex flex-col gap-4 text-center deitado:gap-2">
				<AlertDialog.Title className="texto-contorno text-balance text-ouro-claro text-titulo leading-none">
					{titulo}
				</AlertDialog.Title>
				{children}
				<AlertDialog.Description asChild>
					<div className="flex flex-col gap-3 text-balance deitado:gap-2">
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
					<Botao cor={cor} disabled={bloqueado} onClick={confirmar}>
						{rotulo}
					</Botao>
				</div>
			</div>
		</Alerta>
	);
}
