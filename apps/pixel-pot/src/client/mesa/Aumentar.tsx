import {
	type LimitesDoAumento,
	previaAumentar,
	type VisaoJogador,
} from "@pixel-pot/engine";
import { useId, useState } from "react";
import { dinheiro, inteiroDigitado } from "../dinheiro.ts";
import { Botao } from "../pecas/Botao.tsx";
import { Confirmacao } from "../telas/Confirmacao.tsx";
import { comAnte, semAnte } from "./aposta.ts";
import { Paga } from "./pedidos.tsx";

/**
 * O aumento: o jogador escolhe o novo total da aposta dele, com o ante, e não o
 * acréscimo (APO-12, APO-13), e o modal diz quanto sai do saldo agora. A visão é a de quando o
 * modal abriu, como em toda confirmação (CONF-04).
 */
export function Aumentar({
	visao,
	limites,
	bloqueado,
	aoFechar,
}: {
	visao: VisaoJogador;
	limites: LimitesDoAumento;
	bloqueado: boolean;
	aoFechar: () => void;
}) {
	const id = useId();
	const minimo = comAnte(visao, limites.minimo);
	const maximo = comAnte(visao, limites.maximo);
	const [texto, setTexto] = useState(String(minimo));
	const digitado = inteiroDigitado(texto);
	const novoTotal =
		digitado !== null && digitado >= minimo && digitado <= maximo
			? digitado
			: null;
	const previa =
		novoTotal === null
			? null
			: previaAumentar(visao, semAnte(visao, novoTotal));

	/** Um valor mínimo para cima ou para baixo, sem sair da faixa. */
	const mudar = (passo: number) => {
		const novo = (digitado ?? minimo) + passo * visao.configuracao.valorMinimo;
		setTexto(String(Math.min(maximo, Math.max(minimo, novo))));
	};

	const rotulo =
		novoTotal === null ? "Aumentar" : `Aumentar para ${dinheiro(novoTotal)}`;
	return (
		<Confirmacao
			pedido={{
				titulo: novoTotal === null ? "Aumentar para quanto?" : `${rotulo}?`,
				resumo:
					previa === null ? (
						<p>Escolha um valor da faixa.</p>
					) : (
						<Paga previa={previa} />
					),
				rotulo,
				cor: "ouro",
				comando: {
					tipo: "AUMENTAR",
					novoTotal: semAnte(visao, novoTotal ?? minimo),
				},
				versao: visao.versao,
			}}
			bloqueado={bloqueado || novoTotal === null}
			contador="turno"
			aoFechar={aoFechar}
		>
			<div className="flex flex-col gap-1">
				<label htmlFor={id}>Novo total da sua aposta</label>
				<div className="flex items-center justify-center gap-2">
					<Botao
						cor="cinza"
						className="min-w-11"
						aria-label={`Menos ${dinheiro(visao.configuracao.valorMinimo)}`}
						disabled={digitado !== null && digitado <= minimo}
						onClick={() => mudar(-1)}
					>
						−
					</Botao>
					<input
						id={id}
						className="campo w-0 max-w-40 flex-1 text-center tabular-nums"
						inputMode="numeric"
						autoComplete="off"
						aria-invalid={novoTotal === null}
						aria-describedby={`${id}-faixa`}
						value={texto}
						onChange={({ target }) => setTexto(target.value)}
					/>
					<Botao
						cor="cinza"
						className="min-w-11"
						aria-label={`Mais ${dinheiro(visao.configuracao.valorMinimo)}`}
						disabled={digitado !== null && digitado >= maximo}
						onClick={() => mudar(1)}
					>
						+
					</Botao>
				</div>
				<p
					id={`${id}-faixa`}
					className={
						novoTotal === null
							? "text-legenda text-ouro-claro"
							: "text-legenda text-marfim-sombra"
					}
				>
					{novoTotal === null && "Fora da faixa. "}
					{minimo === maximo
						? `Só dá para aumentar até o teto da rodada, ${dinheiro(maximo)} com o ante`
						: `De ${dinheiro(minimo)} a ${dinheiro(maximo)}, o teto da rodada, com o ante`}
				</p>
			</div>
		</Confirmacao>
	);
}
