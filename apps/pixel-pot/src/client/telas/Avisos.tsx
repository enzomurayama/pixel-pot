import { Botao } from "../pecas/Botao.tsx";
import { Painel } from "../pecas/Painel.tsx";
import { navegar } from "../rotas.ts";
import { Fundo } from "./Fundo.tsx";

function Aviso({
	titulo,
	texto,
	acao,
}: {
	titulo: string;
	texto: string;
	acao?: { rotulo: string; ao: () => void };
}) {
	return (
		<Fundo>
			<div className="flex flex-1 flex-col items-center justify-center">
				<Painel titulo={titulo} className="w-full max-w-md">
					<p className="text-center">{texto}</p>
					{acao && <Botao onClick={acao.ao}>{acao.rotulo}</Botao>}
				</Painel>
			</div>
		</Fundo>
	);
}

/** Até a primeira visão da sala; `falhou` se a conexão já caiu alguma vez. */
export function Conectando({ falhou = false }: { falhou?: boolean }) {
	return (
		<Aviso
			titulo="Pixel Pot"
			texto={
				falhou
					? "Não deu para conectar à sala. O app continua tentando."
					: "Conectando à sala…"
			}
		/>
	);
}

/** ARQ-12 e SALA_INEXISTENTE: não há o que reconectar. */
export function SalaIndisponivel({
	motivo,
}: {
	motivo: "SALA_EXPIRADA" | "SALA_INEXISTENTE";
}) {
	return (
		<Aviso
			titulo={
				motivo === "SALA_EXPIRADA"
					? "Esta sala expirou"
					: "Esta sala não existe"
			}
			texto={
				motivo === "SALA_EXPIRADA"
					? "Crie outra sala para jogar."
					: "O link está errado ou a sala já expirou. Crie outra sala para jogar."
			}
			acao={{ rotulo: "Criar outra sala", ao: () => navegar("/") }}
		/>
	);
}

/** ARQ-10: o app foi atualizado; o token mantém o assento depois da recarga. */
export function VersaoIncompativel() {
	return (
		<Aviso
			titulo="O Pixel Pot foi atualizado"
			texto="Recarregue a página para continuar. Seu assento fica guardado."
			acao={{ rotulo: "Recarregar", ao: () => location.reload() }}
		/>
	);
}

/** Um erro ao desenhar a tela; a partida continua no servidor. */
export function TelaQuebrada() {
	return (
		<Aviso
			titulo="Algo deu errado"
			texto="Recarregue a página para continuar. Seu assento fica guardado."
			acao={{ rotulo: "Recarregar", ao: () => location.reload() }}
		/>
	);
}

/**
 * O visitante durante a partida: a sala está travada (SALA-07), ou o link do
 * assento espera as apostas fecharem (SALA-09).
 */
export function PartidaEmAndamento({
	linkBloqueado,
}: {
	linkBloqueado: boolean;
}) {
	return linkBloqueado ? (
		<Aviso
			titulo="Seu assento está guardado"
			texto="O link só abre quando as apostas da rodada fecharem. Espere nesta tela, e você entra sem precisar tocar em nada."
		/>
	) : (
		<Aviso
			titulo="Partida em andamento"
			texto="O link volta a aceitar jogadores no lobby."
		/>
	);
}
