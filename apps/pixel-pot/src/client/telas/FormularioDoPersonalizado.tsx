import {
	type AlvoDoEfeito,
	CORES_FICHA,
	type Configuracao,
	type CorFicha,
	ICONES_GENERICOS,
	type IconeGenerico,
	LIMITES_DO_PERSONALIZADO,
	novoIdDePersonalizado,
	type Personalizado,
} from "@pixel-pot/engine";
import {
	type FormEvent,
	type ReactNode,
	useEffect,
	useId,
	useState,
} from "react";
import { cn } from "@/lib/utils.ts";
import { dinheiro, inteiroDigitado, multiploDigitado } from "../dinheiro.ts";
import { CartaDeAprimoramento } from "../pecas/Aprimoramento.tsx";
import { spriteDoGenerico } from "../pecas/aprimoramentos.ts";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { enviarComando } from "../sala/conexao.ts";
import { mesmoPersonalizado } from "./configuracao.ts";
import {
	ajudaDoPreco,
	alvoDe,
	alvosDe,
	andar,
	type Campos,
	camposDe,
	comPersonalizado,
	EFEITOS_FINANCEIROS,
	faixaDoPercentual,
	lerPersonalizado,
	NOMES_DOS_ALVOS,
	type TipoFinanceiro,
} from "./personalizado.ts";

const { nome: MAXIMO_NOME, descricao: MAXIMO_DESCRICAO } =
	LIMITES_DO_PERSONALIZADO;

const NOMES_DOS_ICONES: Record<IconeGenerico, string> = {
	raio: "Raio",
	escudo: "Escudo",
	caveira: "Caveira",
	trevo: "Trevo",
	olho: "Olho",
	coracao: "Coração",
	estrela: "Estrela",
	bomba: "Bomba",
	dado: "Dado",
	fogo: "Fogo",
};

const NOMES_DAS_CORES: Record<CorFicha, string> = {
	vermelho: "Vermelho",
	ouro: "Ouro",
	lima: "Lima",
	verde: "Verde",
	ciano: "Ciano",
	azul: "Azul",
	roxo: "Roxo",
	rosa: "Rosa",
	marrom: "Marrom",
	branco: "Branco",
};

/**
 * O líder cria um aprimoramento, ou edita um dos que criou (PERS-02, PERS-03).
 * Salva na hora, sem esperar o "Salvar" do catálogo, e o modal só fecha quando
 * a sala o tem: se o servidor recusar, o que o líder digitou continua ali.
 */
export function FormularioDoPersonalizado({
	configuracao,
	editado,
	bloqueado,
	aoFechar,
}: {
	configuracao: Configuracao;
	/** O que se edita; sem isto, um novo. */
	editado?: Personalizado;
	bloqueado: boolean;
	/** Com o id do que foi salvo, se algum foi. */
	aoFechar: (salvo?: string) => void;
}) {
	const id = useId();
	const [campos, setCampos] = useState(() => camposDe(editado));
	const [pedido, setPedido] = useState<Personalizado | null>(null);
	/** O id que um novo já levou ao servidor: mudar algo depois não cria outro. */
	const [idEnviado, setIdEnviado] = useState<string | null>(null);
	const idDele =
		editado?.id ?? idEnviado ?? novoIdDePersonalizado(configuracao);
	const naSala = configuracao.personalizados.find(({ id }) => id === idDele);
	const lida = lerPersonalizado(campos, idDele, configuracao);
	const { personalizado, erros, previa } = lida;
	const faixa = faixaDoPercentual(campos);
	const alvos = alvosDe(campos);

	useEffect(() => {
		if (pedido && naSala && mesmoPersonalizado(pedido, naSala)) {
			aoFechar(pedido.id);
		}
	}, [pedido, naSala, aoFechar]);

	/** Uma mudança depois do "Salvar" ainda não foi pedida: o modal espera. */
	function mudar(mudanca: Partial<Campos>) {
		setCampos((atuais) => ({ ...atuais, ...mudanca }));
		setPedido(null);
	}

	function salvar(evento: FormEvent) {
		evento.preventDefault();
		if (personalizado === null) {
			return;
		}
		setPedido(personalizado);
		if (!naSala || !mesmoPersonalizado(personalizado, naSala)) {
			setIdEnviado(personalizado.id);
			enviarComando({
				tipo: "CONFIGURAR_SALA",
				configuracao: comPersonalizado(configuracao, personalizado),
			});
		}
	}

	return (
		<Dialogo
			titulo={editado ? "Editar aprimoramento" : "Criar aprimoramento"}
			largo
			aoFechar={() => aoFechar()}
		>
			<form
				onSubmit={salvar}
				noValidate
				autoComplete="off"
				className="flex flex-col gap-3"
			>
				<div className="grid grid-cols-1 items-start gap-x-6 gap-y-3 md:grid-cols-2 deitado:grid-cols-2">
					<div className="flex min-w-0 flex-col gap-3">
						<Escolha
							rotulo="Tipo"
							nome={`${id}-tipo`}
							opcoes={["fisico", "financeiro"] as const}
							escolhida={campos.fisico ? "fisico" : "financeiro"}
							ao={(tipo) => mudar({ fisico: tipo === "fisico" })}
							className="grid-cols-2"
							ajuda={
								campos.fisico
									? "A mesa cumpre com as cartas, e o app só anuncia."
									: "O app cumpre sozinho, e escreve a descrição."
							}
						>
							{(tipo) => (tipo === "fisico" ? "Físico" : "Financeiro")}
						</Escolha>
						<Texto
							id={`${id}-nome`}
							rotulo="Nome"
							maximo={MAXIMO_NOME}
							valor={campos.nome}
							erro={erros.nome}
							ao={(nome) => mudar({ nome })}
						/>
						{campos.fisico ? (
							<Texto
								id={`${id}-descricao`}
								rotulo="O que a mesa faz"
								maximo={MAXIMO_DESCRICAO}
								valor={campos.descricao}
								erro={erros.descricao}
								linhas
								ao={(descricao) => mudar({ descricao })}
							/>
						) : (
							<div className="flex flex-col gap-1">
								<label htmlFor={`${id}-efeito`}>Efeito</label>
								<select
									id={`${id}-efeito`}
									className="campo cursor-pointer"
									value={campos.efeito}
									onChange={({ target }) =>
										mudar({ efeito: target.value as TipoFinanceiro })
									}
								>
									{Object.entries(EFEITOS_FINANCEIROS).map(([tipo, nome]) => (
										<option key={tipo} value={tipo}>
											{nome}
										</option>
									))}
								</select>
							</div>
						)}
						{faixa && (
							<Numero
								id={`${id}-percentual`}
								rotulo="Percentual"
								valor={campos.percentual}
								erro={erros.percentual}
								ajuda={`De ${faixa.minimo}% a ${faixa.maximo}%, de ${faixa.passo} em ${faixa.passo}`}
								andar={(sentido) =>
									andar(inteiroDigitado(campos.percentual), sentido, faixa)
								}
								ao={(percentual) => mudar({ percentual })}
							/>
						)}
						{alvos.length > 1 && (
							<Escolha<AlvoDoEfeito>
								rotulo="Quem o efeito atinge"
								nome={`${id}-alvo`}
								opcoes={alvos}
								escolhida={alvoDe(campos)}
								ao={(alvo) => mudar({ alvo })}
								className="grid-cols-2"
							>
								{(alvo) => NOMES_DOS_ALVOS[alvo]}
							</Escolha>
						)}
					</div>
					<div className="flex min-w-0 flex-col gap-3">
						<Numero
							id={`${id}-preco`}
							rotulo="Preço"
							decimal
							valor={campos.preco}
							erro={erros.preco}
							ajuda={ajudaDoPreco(lida, configuracao)}
							andar={(sentido) =>
								andar(
									multiploDigitado(campos.preco),
									sentido,
									LIMITES_DO_PERSONALIZADO.preco,
								)
							}
							ao={(preco) => mudar({ preco })}
						/>
						{/* PERS-09: só um aviso; o preço vale. */}
						<p
							role="status"
							className="text-legenda text-ouro-claro empty:hidden"
						>
							{lida.caro &&
								`Mais caro que o saldo inicial, de ${dinheiro(configuracao.saldoInicial)}.`}
						</p>
						<Escolha
							rotulo="Ícone"
							nome={`${id}-icone`}
							opcoes={ICONES_GENERICOS}
							escolhida={campos.icone}
							ao={(icone) => mudar({ icone })}
							className="grid-cols-5"
							nomes={NOMES_DOS_ICONES}
						>
							{(icone) => (
								<Sprite
									nome={spriteDoGenerico(icone)}
									cor={campos.cor}
									caixa={10}
								/>
							)}
						</Escolha>
						<Escolha
							rotulo="Cor do ícone"
							nome={`${id}-cor`}
							opcoes={CORES_FICHA}
							escolhida={campos.cor}
							ao={(cor) => mudar({ cor })}
							className="grid-cols-5"
							nomes={NOMES_DAS_CORES}
						>
							{(cor) => (
								<Sprite
									nome={spriteDoGenerico(campos.icone)}
									cor={cor}
									caixa={10}
								/>
							)}
						</Escolha>
						<section aria-label="Como fica" className="flex flex-col gap-1">
							<p aria-hidden>Como fica</p>
							<CartaDeAprimoramento
								aprimoramento={previa}
								valorMinimo={configuracao.valorMinimo}
							/>
						</section>
					</div>
				</div>
				<div className="grid grid-cols-2 gap-3">
					<Botao cor="cinza" onClick={() => aoFechar()}>
						Voltar
					</Botao>
					<Botao
						type="submit"
						cor="azul"
						disabled={bloqueado || personalizado === null}
					>
						{editado ? "Salvar" : "Criar"}
					</Botao>
				</div>
			</form>
		</Dialogo>
	);
}

/** Uma de poucas opções, todas à vista: um grupo de rádio com cara de tecla. */
function Escolha<T extends string>({
	rotulo,
	nome,
	opcoes,
	escolhida,
	ao,
	className,
	nomes,
	ajuda,
	children,
}: {
	rotulo: string;
	nome: string;
	opcoes: readonly T[];
	escolhida: T;
	ao: (opcao: T) => void;
	className: string;
	/** O que o leitor de tela diz de cada uma, se ela é só um desenho. */
	nomes?: Record<T, string>;
	ajuda?: string;
	children: (opcao: T) => ReactNode;
}) {
	return (
		<fieldset className="flex min-w-0 flex-col">
			<legend className="mb-1">{rotulo}</legend>
			<div className={cn("grid gap-2", className)}>
				{opcoes.map((opcao) => (
					<label key={opcao} className="opcao">
						<input
							type="radio"
							className="sr-only"
							name={nome}
							value={opcao}
							checked={opcao === escolhida}
							aria-label={nomes?.[opcao]}
							onChange={() => ao(opcao)}
						/>
						{children(opcao)}
					</label>
				))}
			</div>
			{ajuda && <p className="mt-1 text-legenda text-marfim-sombra">{ajuda}</p>}
		</fieldset>
	);
}

/** Um texto com limite de caracteres, contados como o servidor os conta. */
function Texto({
	id,
	rotulo,
	maximo,
	valor,
	erro,
	linhas = false,
	ao,
}: {
	id: string;
	rotulo: string;
	maximo: number;
	valor: string;
	erro: string | undefined;
	/** Ocupa mais de uma linha na tela; no texto, uma quebra vira um espaço. */
	linhas?: boolean;
	ao: (valor: string) => void;
}) {
	const usados = Array.from(valor.trim().normalize("NFC")).length;
	const campo = {
		id,
		className: "campo",
		"aria-invalid": erro !== undefined,
		"aria-describedby": `${id}-ajuda`,
		value: valor,
	};
	return (
		<div className="flex flex-col gap-1">
			<label htmlFor={id}>{rotulo}</label>
			{linhas ? (
				<textarea
					{...campo}
					rows={4}
					className="campo resize-none text-legenda leading-tight"
					onChange={({ target }) => ao(target.value.replace(/\s*\n\s*/g, " "))}
				/>
			) : (
				<input {...campo} onChange={({ target }) => ao(target.value)} />
			)}
			<p
				id={`${id}-ajuda`}
				className={cn(
					"text-legenda",
					erro ? "text-ouro-claro" : "text-marfim-sombra",
				)}
			>
				{erro ?? `${usados} de ${maximo} caracteres`}
			</p>
		</div>
	);
}

/** Um número que anda em passos, digitado ou pelas teclas dos lados. */
function Numero({
	id,
	rotulo,
	valor,
	erro,
	ajuda,
	decimal = false,
	andar,
	ao,
}: {
	id: string;
	rotulo: string;
	valor: string;
	erro: string | undefined;
	ajuda: string;
	decimal?: boolean;
	/** O valor um passo acima ou abaixo. */
	andar: (sentido: 1 | -1) => string;
	ao: (valor: string) => void;
}) {
	return (
		<div className="flex flex-col gap-1">
			<label htmlFor={id}>{rotulo}</label>
			<div className="flex items-center gap-2">
				<Botao
					cor="cinza"
					className="min-w-11"
					aria-label={`${rotulo}: menos`}
					disabled={!erro && andar(-1) === valor}
					onClick={() => ao(andar(-1))}
				>
					−
				</Botao>
				<input
					id={id}
					className="campo w-0 flex-1 text-center tabular-nums"
					inputMode={decimal ? "decimal" : "numeric"}
					aria-invalid={erro !== undefined}
					aria-describedby={`${id}-ajuda`}
					value={valor}
					onChange={({ target }) => ao(target.value)}
				/>
				<Botao
					cor="cinza"
					className="min-w-11"
					aria-label={`${rotulo}: mais`}
					disabled={!erro && andar(1) === valor}
					onClick={() => ao(andar(1))}
				>
					+
				</Botao>
			</div>
			<p
				id={`${id}-ajuda`}
				className={cn(
					"text-legenda",
					erro ? "text-ouro-claro" : "text-marfim-sombra",
				)}
			>
				{erro && `${erro} `}
				{ajuda}
			</p>
		</div>
	);
}
