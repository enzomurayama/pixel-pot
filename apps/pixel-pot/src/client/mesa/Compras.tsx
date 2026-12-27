import {
	type Compra,
	type IdJogador,
	type OpcaoDeCompra,
	type PreviaDasCompras,
	previaDasCompras,
	type VisaoCompras,
	type VisaoJogador,
	type VisaoMesa,
} from "@pixel-pot/engine";
import {
	CartaDeAprimoramento,
	ListaDeCartas,
} from "../pecas/Aprimoramento.tsx";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Placa } from "../pecas/Placa.tsx";
import { useModalComPrazo } from "../sala/prazo.ts";
import { Confirmacao, type Pedido } from "../telas/Confirmacao.tsx";
import { BotaoDoJogador } from "./BotaoDoJogador.tsx";
import { Contador } from "./Contador.tsx";
import {
	aprimoramentoDe,
	minhaEscolha,
	oQueComprei,
	quemFalta,
} from "./compras.ts";
import { Espera } from "./Espera.tsx";
import { Valor } from "./pedidos.tsx";
import { jogadorDe, nomes } from "./resultado.ts";

/** O passo da compra: a lista, o alvo, se ela pede um, e a confirmação. */
type Aberto =
	| { passo: "lista" }
	| { passo: "alvo"; opcao: OpcaoDeCompra }
	| { passo: "pedido"; pedido: Pedido };

/**
 * O rodapé da fase de compras (APR-04): escolher um aprimoramento, ou nenhum,
 * uma vez só. Os modais valem enquanto a fase durar, mesmo que os outros
 * escolham antes (CONF-04), e fecham com ela.
 */
export function Compras({
	visao,
	mesa,
	compras,
	bloqueado,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	compras: VisaoCompras;
	bloqueado: boolean;
}) {
	const { aberto, setAberto, esgotado, fechar } =
		useModalComPrazo<Aberto>("compras");
	const previa = previaDasCompras(visao);
	const pedir = (pedido: Pedido) => setAberto({ passo: "pedido", pedido });
	const comprar = (opcao: OpcaoDeCompra, alvo: IdJogador | null) =>
		pedir(pedidoDeComprar(visao, mesa, compras, opcao, alvo));

	if (mesa.minhaCompra !== null) {
		return (
			<Comprado
				visao={visao}
				mesa={mesa}
				compras={compras}
				compra={mesa.minhaCompra}
			/>
		);
	}
	return (
		<>
			<Espera
				emLinha
				titulo={
					<span className="flex items-center gap-2">
						Compras
						{/* INA-06: quem já escolheu vê o tempo ao lado de quem falta. */}
						{previa && <Contador qual="compras" />}
					</span>
				}
			>
				{previa === null ? (
					<>
						<p>{minhaEscolha(visao, mesa, compras)}</p>
						<TempoDeQuemFalta visao={visao} mesa={mesa} compras={compras} />
					</>
				) : (
					<div className="flex gap-3">
						<Botao
							disabled={esgotado}
							onClick={() => setAberto({ passo: "lista" })}
						>
							Comprar
						</Botao>
						<Botao
							cor="cinza"
							disabled={esgotado}
							onClick={() => pedir(pedidoDeNaoComprar(visao, mesa, compras))}
						>
							Não comprar
						</Botao>
					</div>
				)}
			</Espera>
			{previa && aberto?.passo === "lista" && (
				<Loja
					visao={visao}
					mesa={mesa}
					previa={previa}
					aoFechar={fechar}
					aoEscolher={(opcao) =>
						opcao.aprimoramento.alvo === "UM_JOGADOR"
							? setAberto({ passo: "alvo", opcao })
							: comprar(opcao, null)
					}
				/>
			)}
			{previa && aberto?.passo === "alvo" && (
				<Dialogo titulo="Contra quem?" aoFechar={fechar}>
					<p className="text-balance wrap-anywhere text-center">
						<span className="text-ouro-claro">
							{aberto.opcao.aprimoramento.nome}:
						</span>{" "}
						{aberto.opcao.aprimoramento.descricao}
					</p>
					<div className="grid grid-cols-2 gap-x-2 deitado:grid-cols-4">
						{previa.alvos.map((id) => {
							const jogador = jogadorDe(visao, mesa, id);
							return (
								jogador && (
									<BotaoDoJogador
										key={id}
										jogador={jogador}
										eliminado={false}
										cor="cinza"
										onClick={() => comprar(aberto.opcao, id)}
									/>
								)
							);
						})}
					</div>
					<Botao cor="cinza" onClick={() => setAberto({ passo: "lista" })}>
						Voltar
					</Botao>
				</Dialogo>
			)}
			{previa && aberto?.passo === "pedido" && (
				<Confirmacao
					pedido={aberto.pedido}
					bloqueado={bloqueado}
					contador="compras"
					aoFechar={fechar}
				/>
			)}
		</>
	);
}

/**
 * Quem já comprou espera os outros com a descrição à vista (APR-19). Tudo mais
 * junto que nas outras esperas, para caber na altura do rodapé: se passasse, a
 * mesa encolheria depois da compra.
 */
function Comprado({
	visao,
	mesa,
	compras,
	compra,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	compras: VisaoCompras;
	compra: Compra;
}) {
	return (
		<div className="m-auto flex flex-col items-center gap-1 text-center text-legenda leading-tight md:flex-row md:gap-4 md:text-left deitado:flex-col deitado:gap-1 deitado:text-center">
			<div className="flex max-w-full shrink-0 items-center gap-3">
				<Placa cor="cinza" pequena className="shrink-0">
					Compras
				</Placa>
				<TempoDeQuemFalta visao={visao} mesa={mesa} compras={compras} />
			</div>
			<p className="wrap-anywhere">
				{oQueComprei(visao, mesa)}{" "}
				<span className="text-marfim-sombra">
					{aprimoramentoDe(visao, compra.aprimoramento)?.descricao}
				</span>
			</p>
		</div>
	);
}

/** Quem a fase ainda espera, e o tempo que eles têm (INA-06). */
function TempoDeQuemFalta({
	visao,
	mesa,
	compras,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	compras: VisaoCompras;
}) {
	const falta = quemFalta(visao, mesa, compras);
	return (
		falta !== "" && (
			<div className="flex items-center justify-center gap-2">
				<p>{falta}</p>
				<Contador qual="compras" />
			</div>
		)
	);
}

/** Todos os aprimoramentos ligados, com o motivo nos que não cabem no saldo. */
function Loja({
	visao: { eu, configuracao },
	mesa,
	previa,
	aoEscolher,
	aoFechar,
}: {
	visao: VisaoJogador;
	mesa: VisaoMesa;
	previa: PreviaDasCompras;
	aoEscolher: (opcao: OpcaoDeCompra) => void;
	aoFechar: () => void;
}) {
	const saldo = mesa.lugares.find(({ id }) => id === eu)?.saldo ?? 0;
	return (
		<Dialogo titulo="Aprimoramentos" largo aoFechar={aoFechar}>
			<div className="flex items-center justify-between gap-3">
				<p>
					Você tem <Valor>{saldo}</Valor>. Compre no máximo um.
				</p>
				<Contador qual="compras" />
			</div>
			<ListaDeCartas rotulo="O que dá para comprar">
				{previa.opcoes.map((opcao) => {
					const { aprimoramento, impedimento } = opcao;
					return (
						<li key={aprimoramento.id}>
							<CartaDeAprimoramento
								aprimoramento={aprimoramento}
								valorMinimo={configuracao.valorMinimo}
								apagada={impedimento !== null}
							>
								{impedimento === null ? (
									<Botao
										aria-label={`Comprar ${aprimoramento.nome}`}
										onClick={() => aoEscolher(opcao)}
									>
										Comprar
									</Botao>
								) : (
									<Placa cor="cinza" pequena>
										Saldo curto
									</Placa>
								)}
							</CartaDeAprimoramento>
						</li>
					);
				})}
			</ListaDeCartas>
			<Botao cor="cinza" onClick={aoFechar}>
				Voltar
			</Botao>
		</Dialogo>
	);
}

/** CONF-02: o custo, o alvo e o efeito, e o saldo depois (CONF-03). */
function pedidoDeComprar(
	visao: VisaoJogador,
	mesa: VisaoMesa,
	{ id: compras }: VisaoCompras,
	{ aprimoramento, preco, saldo }: OpcaoDeCompra,
	alvo: IdJogador | null,
): Pedido {
	const { id, nome, descricao } = aprimoramento;
	return {
		titulo:
			alvo === null
				? `Comprar ${nome}?`
				: `Comprar ${nome} contra ${nomes(visao, mesa, [alvo])}?`,
		resumo: (
			<>
				<p>{descricao}</p>
				<p>
					Custa <Valor>{preco}</Valor>, e você fica com <Valor>{saldo}</Valor>.
					O dinheiro sai do jogo e não volta.
				</p>
				<p className="text-legenda text-marfim-sombra">
					Ninguém sabe o que você comprou até as apostas fecharem.
				</p>
			</>
		),
		rotulo: "Comprar",
		cor: "ouro",
		comando: { tipo: "COMPRAR", compras, aprimoramento: id, alvo },
		versao: visao.versao,
	};
}

function pedidoDeNaoComprar(
	{ eu, versao }: VisaoJogador,
	{ lugares }: VisaoMesa,
	{ id: compras }: VisaoCompras,
): Pedido {
	return {
		titulo: "Não comprar nada?",
		resumo: (
			<p>
				Você continua com{" "}
				<Valor>{lugares.find(({ id }) => id === eu)?.saldo ?? 0}</Valor> e só
				pode comprar de novo na próxima rodada.
			</p>
		),
		rotulo: "Não comprar",
		cor: "azul",
		comando: { tipo: "NAO_COMPRAR", compras },
		versao,
	};
}
