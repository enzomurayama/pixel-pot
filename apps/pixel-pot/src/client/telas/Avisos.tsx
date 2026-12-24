import { Button } from "@/components/ui/8bit/button.tsx";
import { navegar } from "../rotas.ts";
import { Moldura } from "./Moldura.tsx";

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
		<Moldura>
			<div className="flex flex-1 flex-col items-center justify-center gap-4 text-center md:gap-6 md:text-xl">
				<h1 className="text-2xl text-destaque md:text-4xl">{titulo}</h1>
				<p className="max-w-prose">{texto}</p>
				{acao && <Button onClick={acao.ao}>{acao.rotulo}</Button>}
			</div>
		</Moldura>
	);
}

export function Conectando() {
	return <Aviso titulo="Pixel Pot" texto="Conectando à sala…" />;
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

/** O visitante durante a partida: a sala está travada (SALA-07). */
export function PartidaEmAndamento() {
	return (
		<Aviso
			titulo="Partida em andamento"
			texto="O link volta a aceitar jogadores no lobby."
		/>
	);
}
