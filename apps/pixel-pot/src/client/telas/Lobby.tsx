import {
	apelidoValido,
	aprimoramentosAtivos,
	aprimoramentosDaSala,
	MAXIMO_JOGADORES,
	MINIMO_CONECTADOS,
	previaComecarJogo,
	TAMANHO_MAXIMO_APELIDO,
	type VisaoJogador,
} from "@pixel-pot/engine";
import { type FormEvent, useCallback, useEffect, useId, useState } from "react";
import { dinheiro } from "../dinheiro.ts";
import { ListaDeAprimoramentos } from "../pecas/Aprimoramento.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Medalhao } from "../pecas/Medalhao.tsx";
import { Offline } from "../pecas/Offline.tsx";
import { Painel } from "../pecas/Painel.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { caminhoDaSala } from "../rotas.ts";
import { enviarComando } from "../sala/conexao.ts";
import { CampoDeLink } from "./CampoDeLink.tsx";
import { Canto } from "./Canto.tsx";
import { Catalogo } from "./Catalogo.tsx";
import { Configurar } from "./Configurar.tsx";
import { Confirmacao, type Pedido } from "./Confirmacao.tsx";
import { Fundo } from "./Fundo.tsx";
import { Manual } from "./Manual.tsx";
import { Regras } from "./Regras.tsx";

type Props = {
	visao: VisaoJogador;
	reconectando: boolean;
	/** Não dá para enviar agora (reconectando ou com um comando pendente). */
	bloqueado: boolean;
};

/**
 * O lobby em tempo real, feito das mesmas peças da mesa: a sala, com o convite
 * e as regras, e os jogadores. Uma coluna no celular em pé; duas deitado, no
 * tablet e no notebook. Pode rolar; só a mesa do jogo nunca rola.
 */
export function Lobby({ visao, reconectando, bloqueado }: Props) {
	const { jogadores, configuracao, idLider } = visao;
	const eu = jogadores.find((jogador) => jogador.id === visao.eu);
	const lider = jogadores.find((jogador) => jogador.id === idLider);
	const conectados = jogadores.filter(({ conectado }) => conectado).length;
	const [aberto, setAberto] = useState<
		"apelido" | "configurar" | "catalogo" | "manual" | null
	>(null);
	const [pedido, setPedido] = useState<Pedido | null>(null);
	const fechar = useCallback(() => setAberto(null), []);

	return (
		<Fundo>
			<div className="flex flex-col gap-3 md:my-auto md:gap-6">
				<header className="relative flex min-h-13 flex-wrap items-center justify-center gap-3 px-24">
					<h1 className="texto-contorno text-ouro-claro text-titulo leading-none md:text-numero">
						Pixel Pot
					</h1>
					<span role="status">
						{reconectando && (
							<Placa cor="cinza" pequena>
								Reconectando…
							</Placa>
						)}
					</span>
					<Canto
						visao={visao}
						bloqueado={bloqueado}
						className="absolute top-0 right-0"
					/>
				</header>

				<div className="grid grid-cols-1 items-start gap-x-6 gap-y-3 md:grid-cols-2 deitado:grid-cols-2 deitado:gap-x-3">
					<div className="flex min-w-0 flex-col gap-3">
						{eu === undefined && (
							<Painel titulo="Entrar na sala">
								{jogadores.length >= MAXIMO_JOGADORES ? (
									<p>
										A sala está cheia: são no máximo {MAXIMO_JOGADORES}{" "}
										jogadores.
									</p>
								) : (
									<FormularioApelido
										rotulo="Seu apelido"
										inicial=""
										botao="Entrar"
										bloqueado={bloqueado}
										ao={(apelido) => enviarComando({ tipo: "ENTRAR", apelido })}
									/>
								)}
							</Painel>
						)}
						<Painel titulo="Sala">
							{/* SALA-01: para copiar e mandar ao grupo. */}
							<CampoDeLink
								rotulo="Link de convite"
								link={`${location.origin}${caminhoDaSala(visao.idSala)}`}
							/>
							<Regras configuracao={configuracao} />
							{/* PERS-01: o líder liga e desliga; os outros só leem. */}
							<Botao cor="cinza" onClick={() => setAberto("catalogo")}>
								Aprimoramentos: {configuracao.aprimoramentos.length} de{" "}
								{aprimoramentosDaSala(configuracao).length}
							</Botao>
							<Botao cor="cinza" onClick={() => setAberto("manual")}>
								Como jogar
							</Botao>
						</Painel>
					</div>

					<Painel
						titulo={`Jogadores · ${jogadores.length} de ${MAXIMO_JOGADORES}`}
					>
						{jogadores.length === 0 ? (
							<p className="text-center">Ninguém sentou ainda.</p>
						) : (
							<ul
								aria-label="Jogadores"
								className="grid grid-cols-2 gap-x-3 gap-y-2 md:grid-cols-1 lg:grid-cols-2 deitado:grid-cols-1"
							>
								{jogadores.map(({ id, apelido, cor, conectado }) => (
									<li key={id} className="flex min-w-0 items-center gap-2">
										<Medalhao apelido={apelido} cor={cor} className="sombra" />
										<span className="flex min-w-0 flex-col items-start gap-1 text-legenda leading-none">
											{id === eu?.id ? (
												<button
													type="button"
													aria-label={`${apelido}: trocar apelido`}
													onClick={() => setAberto("apelido")}
													className="contorno-de-foco relative max-w-full cursor-pointer break-words text-left text-ouro-claro underline before:absolute before:-inset-3 md:text-corpo"
												>
													{apelido}
												</button>
											) : (
												<span className="max-w-full break-words md:text-corpo">
													{apelido}
												</span>
											)}
											{(id === idLider || id === eu?.id) && (
												<span className="flex items-center gap-1 whitespace-nowrap text-marfim-sombra">
													{id === idLider && (
														<>
															<Sprite
																nome="chave-lider"
																caixa={10}
																className="sombra"
															/>
															líder
														</>
													)}
													{id === idLider && id === eu?.id && " · "}
													{id === eu?.id && "você"}
												</span>
											)}
											{!conectado && id !== eu?.id && <Offline comTexto />}
										</span>
									</li>
								))}
							</ul>
						)}
					</Painel>
				</div>

				<footer className="flex flex-wrap justify-center gap-3">
					{eu !== undefined && eu.id === idLider ? (
						<>
							<Botao cor="cinza" onClick={() => setAberto("configurar")}>
								Configurar
							</Botao>
							<Botao
								cor="verde"
								disabled={conectados < MINIMO_CONECTADOS}
								onClick={() => setPedido(comecarJogo(visao))}
							>
								Começar jogo
							</Botao>
							{conectados < MINIMO_CONECTADOS && (
								<p className="w-full text-center text-legenda text-marfim-sombra">
									O jogo começa com pelo menos {MINIMO_CONECTADOS} jogadores
									conectados.
								</p>
							)}
						</>
					) : (
						lider !== undefined && (
							<Placa cor="cinza" pequena>
								Esperando {lider.apelido} começar
							</Placa>
						)
					)}
				</footer>
			</div>

			{aberto === "apelido" && eu !== undefined && (
				<TrocarApelido
					apelido={eu.apelido}
					bloqueado={bloqueado}
					aoFechar={fechar}
				/>
			)}
			{aberto === "configurar" && visao.eu === idLider && (
				<Configurar
					configuracao={configuracao}
					bloqueado={bloqueado}
					aoFechar={fechar}
				/>
			)}
			{aberto === "catalogo" && (
				<Catalogo
					configuracao={configuracao}
					versao={visao.versao}
					lider={eu !== undefined && eu.id === idLider}
					bloqueado={bloqueado}
					aoFechar={fechar}
				/>
			)}
			{aberto === "manual" && (
				<Manual configuracao={configuracao} aoFechar={fechar} />
			)}
			{pedido !== null && (
				<Confirmacao
					pedido={pedido}
					bloqueado={bloqueado}
					aoFechar={() => setPedido(null)}
				/>
			)}
		</Fundo>
	);
}

/**
 * CONF-03: as regras da partida, com os aprimoramentos ativos, que não mudam
 * mais (PERS-06), e quanto cada um tem depois do ante.
 */
function comecarJogo(visao: VisaoJogador): Pedido {
	const { configuracao, jogadores } = visao;
	const saldo = previaComecarJogo(visao, configuracao)[0]?.saldo ?? 0;
	const ativos = aprimoramentosAtivos(configuracao);
	return {
		titulo: `Começar com ${jogadores.length} jogadores?`,
		resumo: (
			<>
				<Regras configuracao={configuracao} />
				<p>
					A ordem da mesa é sorteada. Cada um paga{" "}
					{dinheiro(configuracao.valorMinimo)} de ante e fica com{" "}
					<strong className="font-normal text-ouro-claro">
						{dinheiro(saldo)}
					</strong>
					.
				</p>
				{ativos.length === 0 ? (
					<p>Nenhum aprimoramento ligado: a partida não tem compras.</p>
				) : (
					<>
						<p>
							{ativos.length === 1
								? "1 aprimoramento ligado"
								: `${ativos.length} aprimoramentos ligados`}
							, até o fim da partida:
						</p>
						<ListaDeAprimoramentos aprimoramentos={ativos} />
					</>
				)}
			</>
		),
		rotulo: "Começar",
		cor: "verde",
		comando: { tipo: "COMECAR_JOGO" },
		versao: visao.versao,
	};
}

/**
 * O modal só fecha quando o apelido novo aparece na sala: se o servidor
 * recusar, o que a pessoa digitou continua ali.
 */
function TrocarApelido({
	apelido,
	bloqueado,
	aoFechar,
}: {
	apelido: string;
	bloqueado: boolean;
	aoFechar: () => void;
}) {
	const [pedido, setPedido] = useState<string | null>(null);

	useEffect(() => {
		if (pedido === apelido) {
			aoFechar();
		}
	}, [pedido, apelido, aoFechar]);

	return (
		<Dialogo titulo="Trocar apelido" aoFechar={aoFechar}>
			<FormularioApelido
				rotulo="Seu apelido"
				inicial={apelido}
				botao="Trocar"
				bloqueado={bloqueado}
				ao={(novo) => {
					setPedido(novo);
					if (novo !== apelido) {
						enviarComando({ tipo: "TROCAR_APELIDO", apelido: novo });
					}
				}}
				aoVoltar={aoFechar}
			/>
		</Dialogo>
	);
}

/**
 * SALA-02: o apelido, de 1 a 12 caracteres. O campo avisa e não envia um
 * apelido longo demais ou com algo invisível, em vez de mudá-lo; o servidor é
 * quem valida.
 */
function FormularioApelido({
	rotulo,
	inicial,
	botao,
	bloqueado,
	ao,
	aoVoltar,
}: {
	rotulo: string;
	inicial: string;
	botao: string;
	bloqueado: boolean;
	ao: (apelido: string) => void;
	/** Num modal, o botão de fechar sem trocar. */
	aoVoltar?: () => void;
}) {
	const id = useId();
	const [apelido, setApelido] = useState(inicial);
	const pronto = apelido.trim().normalize("NFC");
	const invalido = pronto !== "" && !apelidoValido(pronto);
	const longo = Array.from(pronto).length > TAMANHO_MAXIMO_APELIDO;

	function enviar(evento: FormEvent) {
		evento.preventDefault();
		ao(pronto);
	}

	return (
		<form onSubmit={enviar} className="flex flex-col gap-2">
			<label htmlFor={id}>{rotulo}</label>
			<input
				id={id}
				className="campo"
				autoComplete="nickname"
				aria-invalid={invalido}
				aria-describedby={`${id}-ajuda`}
				value={apelido}
				onChange={({ target }) => setApelido(target.value)}
			/>
			<p
				id={`${id}-ajuda`}
				aria-live="polite"
				className={
					invalido
						? "text-legenda text-ouro-claro"
						: "text-legenda text-marfim-sombra"
				}
			>
				{invalido
					? longo
						? `Longo demais: use até ${TAMANHO_MAXIMO_APELIDO} caracteres.`
						: "Tem um caractere invisível: apague tudo e digite de novo."
					: `Até ${TAMANHO_MAXIMO_APELIDO} caracteres`}
			</p>
			<div className={aoVoltar ? "grid grid-cols-2 gap-3" : "flex flex-col"}>
				{aoVoltar && (
					<Botao cor="cinza" onClick={aoVoltar}>
						Voltar
					</Botao>
				)}
				<Botao
					type="submit"
					cor="azul"
					disabled={bloqueado || pronto === "" || invalido}
				>
					{botao}
				</Botao>
			</div>
		</form>
	);
}
