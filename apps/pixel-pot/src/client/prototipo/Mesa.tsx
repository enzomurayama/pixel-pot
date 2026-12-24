import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/8bit/alert-dialog.tsx";
import { Badge } from "@/components/ui/8bit/badge.tsx";
import { Button } from "@/components/ui/8bit/button.tsx";
import { type Assento, dinheiro, type Layout } from "./dados.ts";
import { Ficha } from "./Ficha.tsx";

type Props = { lista: Assento[]; layout: Layout; pote: number };

/**
 * A mesa do protótipo. No celular, as ações ficam numa barra no rodapé; a
 * partir do notebook (lg), num painel ao lado da mesa (guia visual, seção 5).
 */
export function Mesa({ lista, layout, pote }: Props) {
	return (
		<div className="flex flex-1 flex-col gap-4 pb-40 lg:flex-row lg:items-start lg:pb-0">
			<section aria-label="Mesa" className="min-w-0 flex-1">
				{layout === "lista" ? (
					<ListaCompacta lista={lista} pote={pote} />
				) : layout === "mesa" || lista.length <= 6 ? (
					<MesaDesenhada lista={lista} pote={pote} />
				) : (
					// Automático: com mais de 6, a lista no celular e a mesa oval a
					// partir do tablet (guia visual, seção 5).
					<>
						<div className="md:hidden">
							<ListaCompacta lista={lista} pote={pote} />
						</div>
						<div className="hidden md:block">
							<MesaDesenhada lista={lista} pote={pote} />
						</div>
					</>
				)}
			</section>
			<Acoes />
		</div>
	);
}

/**
 * Circular até 6 assentos; oval de 7 a 10, que acompanha a tela: mais alta
 * que larga em pé, mais larga que alta deitada. Quem segura o celular fica
 * embaixo, no centro, e os outros seguem no sentido horário.
 */
function MesaDesenhada({ lista, pote }: { lista: Assento[]; pote: number }) {
	const oval = lista.length > 6;
	const forma = oval
		? "aspect-[3/4] landscape:aspect-[16/10] max-h-[80dvh] landscape:max-h-[75dvh]"
		: "aspect-square max-h-[75dvh]";

	return (
		<div className={`relative mx-auto w-full max-w-5xl ${forma}`}>
			<div className="absolute inset-[12%] rounded-[50%] border-4 border-escuro bg-superficie shadow-[inset_0_0_0_6px_var(--color-mesa)]" />
			<Centro pote={pote} />
			{lista.map((assento, i) => {
				const angulo = Math.PI / 2 + (i * 2 * Math.PI) / lista.length;
				const left = 50 + (oval ? 42 : 41) * Math.cos(angulo);
				const top = 50 + 41 * Math.sin(angulo);
				return (
					<div
						key={assento.apelido}
						className={`absolute ${oval ? "w-[24%]" : "w-[28%]"} max-w-52 -translate-x-1/2 -translate-y-1/2`}
						style={{ left: `${left}%`, top: `${top}%` }}
					>
						<CartaoAssento assento={assento} />
					</div>
				);
			})}
		</div>
	);
}

function Centro({ pote }: { pote: number }) {
	return (
		<div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
			<div className="flex -space-x-3">
				<Ficha />
				<Ficha />
				<Ficha />
			</div>
			<span>Pote</span>
			<strong className="text-2xl text-destaque">{dinheiro(pote)}</strong>
		</div>
	);
}

function CartaoAssento({ assento }: { assento: Assento }) {
	const borda = assento.vez
		? "border-destaque"
		: assento.situacao === "eliminado"
			? "border-perigo"
			: "border-texto";

	return (
		<div
			className={`relative flex flex-col items-center gap-0.5 border-4 ${borda} bg-mesa px-1 py-1 text-center ${assento.situacao === "saiu" ? "opacity-60" : ""}`}
		>
			{assento.vez && (
				<span
					aria-hidden="true"
					className="absolute -top-7 text-destaque motion-safe:animate-bounce"
				>
					▼
				</span>
			)}
			<span className="w-full break-words leading-tight">
				{assento.lider && "★ "}
				{assento.apelido}
			</span>
			<Situacao assento={assento} />
		</div>
	);
}

function Situacao({ assento }: { assento: Assento }) {
	if (assento.situacao === "eliminado") {
		return (
			<span className="max-w-full break-words bg-perigo px-1 text-escuro">
				✕ eliminado
			</span>
		);
	}
	return (
		<>
			<span className="text-destaque">{dinheiro(assento.saldo)}</span>
			{assento.situacao === "saiu" ? (
				<span>saiu</span>
			) : (
				assento.aposta > 0 && <span>aposta {dinheiro(assento.aposta)}</span>
			)}
		</>
	);
}

/** Um assento por linha, na ordem da mesa, com o saldo e a aposta. */
function ListaCompacta({ lista, pote }: { lista: Assento[]; pote: number }) {
	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
			<div className="flex items-center justify-center gap-3 border-4 border-escuro bg-superficie p-3">
				<Ficha />
				<span>Pote</span>
				<strong className="text-2xl text-destaque">{dinheiro(pote)}</strong>
			</div>
			<ol aria-label="Ordem da mesa" className="flex flex-col gap-2">
				{lista.map((assento) => (
					<li
						key={assento.apelido}
						className={`flex flex-col border-4 bg-mesa px-2 py-1 ${assento.vez ? "border-destaque" : assento.situacao === "eliminado" ? "border-perigo" : "border-texto"} ${assento.situacao === "saiu" ? "opacity-60" : ""}`}
					>
						<span className="flex items-center gap-2">
							<span aria-hidden="true" className="w-5 shrink-0 text-destaque">
								{assento.vez ? "▶" : ""}
							</span>
							<span className="min-w-0 flex-1 break-words">
								{assento.apelido}
								{assento.voce && " (você)"}
							</span>
							{assento.lider && <Badge>líder</Badge>}
						</span>
						<span className="flex flex-wrap items-center gap-x-4 pl-7">
							{assento.situacao === "eliminado" ? (
								<span className="bg-perigo px-1 text-escuro">✕ eliminado</span>
							) : (
								<span className="text-destaque">{dinheiro(assento.saldo)}</span>
							)}
							{assento.aposta > 0 && (
								<span>aposta {dinheiro(assento.aposta)}</span>
							)}
							{assento.situacao === "saiu" && <span>saiu</span>}
						</span>
					</li>
				))}
			</ol>
		</div>
	);
}

/** As ações da vez, com o modal de confirmação (CONF-02). */
function Acoes() {
	return (
		<aside
			aria-label="Ações"
			className="fixed inset-x-0 bottom-0 z-10 border-t-4 border-escuro bg-superficie p-3 lg:sticky lg:top-4 lg:w-80 lg:border-4"
		>
			<p className="mb-2 hidden lg:block">
				Sua vez: a maior aposta é 100. Ante 10, rodada 3.
			</p>
			<div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-1">
				<Button variant="secondary">Passar</Button>
				<Confirmar
					rotulo="Cobrir 50"
					titulo="Cobrir 50?"
					texto="Você põe mais 50 no pote e fica com 1.200. Não dá para desfazer."
				/>
				<div className="col-span-2 md:col-span-1 [&>*]:w-full">
					<Confirmar
						rotulo="Aumentar para 200"
						titulo="Aumentar para 200?"
						texto="Você põe mais 150 no pote e fica com 1.100. Não dá para desfazer."
					/>
				</div>
				<div className="col-span-2 md:col-span-1 [&>*]:w-full">
					<Confirmar
						rotulo="Sair da rodada"
						titulo="Sair da rodada?"
						texto="Você perde os 50 que já pôs no pote. Não dá para desfazer."
						perigo
					/>
				</div>
			</div>
		</aside>
	);
}

function Confirmar({
	rotulo,
	titulo,
	texto,
	perigo = false,
}: {
	rotulo: string;
	titulo: string;
	texto: string;
	perigo?: boolean;
}) {
	return (
		<AlertDialog>
			<AlertDialogTrigger>
				<Button variant={perigo ? "destructive" : "default"}>{rotulo}</Button>
			</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{titulo}</AlertDialogTitle>
					<AlertDialogDescription>{texto}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Voltar</AlertDialogCancel>
					<AlertDialogAction>{rotulo}</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
