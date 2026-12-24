import {
	apelidoValido,
	MAXIMO_JOGADORES,
	TAMANHO_MAXIMO_APELIDO,
	type VisaoJogador,
} from "@pixel-pot/engine";
import { type FormEvent, useState } from "react";
import { Badge } from "@/components/ui/8bit/badge.tsx";
import { Button } from "@/components/ui/8bit/button.tsx";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/components/ui/8bit/card.tsx";
import { Input } from "@/components/ui/8bit/input.tsx";
import { Label } from "@/components/ui/8bit/label.tsx";
import { toast } from "@/components/ui/8bit/toast.tsx";
import { fundoDaFicha } from "../cores.ts";
import { caminhoDaSala } from "../rotas.ts";
import { enviarComando } from "../sala/conexao.ts";
import { Moldura } from "./Moldura.tsx";

type Props = {
	visao: VisaoJogador;
	reconectando: boolean;
	/** Há um comando sem resposta. */
	enviando: boolean;
	/** Não dá para enviar agora (reconectando ou com um comando pendente). */
	bloqueado: boolean;
};

/** O lobby em tempo real: o convite, os jogadores e o apelido. */
export function Lobby({ visao, reconectando, enviando, bloqueado }: Props) {
	const eu = visao.jogadores.find((jogador) => jogador.id === visao.eu);
	const cheia = visao.jogadores.length >= MAXIMO_JOGADORES;

	return (
		<Moldura>
			<header className="flex items-center justify-between gap-2">
				<h1 className="text-2xl text-destaque md:text-4xl">Lobby</h1>
				{reconectando && <Badge>Reconectando…</Badge>}
			</header>

			{/* Uma coluna no celular em pé; duas deitado, no tablet e no notebook,
			    com os jogadores à direita. */}
			<div className="grid grid-cols-1 content-start gap-6 md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-10 deitado:grid-cols-2 deitado:grid-rows-[auto_1fr] deitado:gap-x-8">
				<Convite idSala={visao.idSala} />

				<Card className="md:col-start-2 md:row-span-2 deitado:col-start-2 deitado:row-span-2">
					<CardHeader>
						<CardTitle>
							Jogadores ({visao.jogadores.length} de {MAXIMO_JOGADORES})
						</CardTitle>
					</CardHeader>
					<CardContent>
						{visao.jogadores.length === 0 ? (
							<p>Ninguém sentou ainda.</p>
						) : (
							<ul aria-label="Jogadores" className="flex flex-col gap-3">
								{visao.jogadores.map((jogador) => (
									<li key={jogador.id} className="flex items-center gap-2">
										{/* A cor de ficha (VIS-07); o nome ao lado diz quem é. */}
										<span
											aria-hidden
											data-cor={jogador.cor}
											className={`size-5 shrink-0 border-2 border-texto ${fundoDaFicha[jogador.cor]}`}
										/>
										<span className="flex-1 break-all">{jogador.apelido}</span>
										{jogador.id === visao.idLider && <Badge>líder</Badge>}
										{jogador.id === visao.eu && <Badge>você</Badge>}
									</li>
								))}
							</ul>
						)}
					</CardContent>
				</Card>

				<div>
					{eu ? (
						<FormularioApelido
							key={eu.apelido}
							titulo="Trocar apelido"
							inicial={eu.apelido}
							rotulo={enviando ? "Trocando…" : "Trocar"}
							bloqueado={bloqueado}
							ao={(apelido) =>
								enviarComando({ tipo: "TROCAR_APELIDO", apelido })
							}
						/>
					) : cheia ? (
						<p>
							A sala está cheia: são no máximo {MAXIMO_JOGADORES} jogadores.
						</p>
					) : (
						<FormularioApelido
							titulo="Entrar na sala"
							inicial=""
							rotulo={enviando ? "Entrando…" : "Entrar"}
							bloqueado={bloqueado}
							ao={(apelido) => enviarComando({ tipo: "ENTRAR", apelido })}
						/>
					)}
				</div>
			</div>
		</Moldura>
	);
}

/** SALA-01: o link de convite, para copiar e mandar ao grupo. */
function Convite({ idSala }: { idSala: string }) {
	const link = `${location.origin}${caminhoDaSala(idSala)}`;

	async function copiar() {
		try {
			await navigator.clipboard.writeText(link);
			toast("Link copiado.");
		} catch {
			toast("Não deu para copiar. Selecione o link e copie à mão.");
		}
	}

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor="convite">Link de convite</Label>
			<div className="flex gap-2">
				<Input
					id="convite"
					readOnly
					value={link}
					onFocus={(evento) => evento.currentTarget.select()}
				/>
				<Button onClick={copiar}>Copiar</Button>
			</div>
		</div>
	);
}

/**
 * SALA-02: o apelido, de 1 a 12 caracteres. O campo avisa e não envia um
 * apelido longo demais, em vez de cortá-lo; o servidor é quem valida.
 */
function FormularioApelido({
	titulo,
	inicial,
	rotulo,
	bloqueado,
	ao,
}: {
	titulo: string;
	inicial: string;
	rotulo: string;
	bloqueado: boolean;
	ao: (apelido: string) => void;
}) {
	const [apelido, setApelido] = useState(inicial);
	const pronto = apelido.trim().normalize("NFC");
	const longo = pronto !== "" && !apelidoValido(pronto);

	function enviar(evento: FormEvent) {
		evento.preventDefault();
		ao(pronto);
	}

	return (
		<form onSubmit={enviar} className="flex flex-col gap-2">
			<Label htmlFor="apelido">{titulo}</Label>
			<div className="flex gap-2">
				<Input
					id="apelido"
					autoComplete="nickname"
					placeholder="Seu apelido"
					aria-invalid={longo}
					aria-describedby="apelido-ajuda"
					value={apelido}
					onChange={(evento) => setApelido(evento.target.value)}
				/>
				<Button type="submit" disabled={bloqueado || pronto === "" || longo}>
					{rotulo}
				</Button>
			</div>
			<p id="apelido-ajuda" aria-live="polite" className="text-sm">
				{longo
					? `Longo demais: use até ${TAMANHO_MAXIMO_APELIDO} caracteres.`
					: `Até ${TAMANHO_MAXIMO_APELIDO} caracteres.`}
			</p>
		</form>
	);
}
