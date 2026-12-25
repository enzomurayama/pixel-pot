import type { Configuracao } from "@pixel-pot/engine";
import { type FormEvent, useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils.ts";
import type { NomeSprite } from "../arte/catalogo.ts";
import { dinheiro } from "../dinheiro.ts";
import { Botao } from "../pecas/Botao.tsx";
import { Dialogo } from "../pecas/Dialogo.tsx";
import { Sprite } from "../pecas/Sprite.tsx";
import { enviarComando } from "../sala/conexao.ts";
import {
	type Campo,
	faixaDo,
	formularioDe,
	lerCampos,
	mesmaConfiguracao,
	mudarCampo,
} from "./configuracao.ts";

const CAMPOS = [
	{ campo: "valorMinimo", rotulo: "Valor mínimo", icone: "moeda" },
	{ campo: "saldoInicial", rotulo: "Saldo inicial", icone: "bolsa-saldo" },
	{ campo: "tempoTurno", rotulo: "Tempo de turno", icone: "ampulheta" },
	{ campo: "custoVotacao", rotulo: "Custo da votação", icone: "moeda" },
] as const satisfies { campo: Campo; rotulo: string; icone: NomeSprite }[];

/**
 * O líder muda a configuração da sala (SALA-04 a SALA-06, SALA-10, SALA-15). O modal só
 * fecha quando a sala tem a configuração pedida: se o servidor recusar, o que
 * o líder digitou continua ali.
 */
export function Configurar({
	configuracao,
	bloqueado,
	aoFechar,
}: {
	configuracao: Configuracao;
	bloqueado: boolean;
	aoFechar: () => void;
}) {
	const id = useId();
	const [formulario, setFormulario] = useState(() =>
		formularioDe(configuracao),
	);
	const { campos } = formulario;
	const lida = lerCampos(campos, configuracao.aprimoramentos);
	const [pedida, setPedida] = useState<Configuracao | null>(null);

	useEffect(() => {
		if (pedida !== null && mesmaConfiguracao(pedida, configuracao)) {
			aoFechar();
		}
	}, [pedida, configuracao, aoFechar]);

	function salvar(evento: FormEvent) {
		evento.preventDefault();
		if (lida.configuracao === null) {
			return;
		}
		setPedida(lida.configuracao);
		if (!mesmaConfiguracao(lida.configuracao, configuracao)) {
			enviarComando({
				tipo: "CONFIGURAR_SALA",
				configuracao: lida.configuracao,
			});
		}
	}

	return (
		<Dialogo titulo="Configurar a sala" aoFechar={aoFechar}>
			<form onSubmit={salvar} noValidate className="flex flex-col gap-3">
				<div className="grid gap-3 deitado:grid-cols-2">
					{CAMPOS.map(({ campo, rotulo, icone }) => {
						const errado = lida.comErro.has(campo);
						return (
							<div key={campo} className="flex flex-col gap-1">
								<label
									htmlFor={`${id}-${campo}`}
									className="flex items-center gap-1"
								>
									<Sprite nome={icone} caixa={10} className="sombra" />
									{rotulo}
								</label>
								<input
									id={`${id}-${campo}`}
									className="campo tabular-nums"
									inputMode="numeric"
									autoComplete="off"
									aria-invalid={errado}
									aria-describedby={`${id}-${campo}-faixa`}
									value={campos[campo]}
									onChange={({ target }) =>
										setFormulario((atual) =>
											mudarCampo(atual, campo, target.value),
										)
									}
								/>
								<p
									id={`${id}-${campo}-faixa`}
									className={cn(
										"text-legenda",
										errado ? "text-ouro-claro" : "text-marfim-sombra",
									)}
								>
									{errado && "Fora da faixa. "}
									{faixaDo(campo, campos)}
								</p>
							</div>
						);
					})}
				</div>
				{/* SALA-05: só um aviso; a configuração vale. */}
				<p role="status" className="text-ouro-claro empty:hidden">
					{lida.saldoCurto &&
						`Saldo curto: com menos de ${dinheiro((lida.configuracao?.valorMinimo ?? 0) * 10)}, a partida acaba rápido.`}
				</p>
				<div className="grid grid-cols-2 gap-3">
					<Botao cor="cinza" onClick={aoFechar}>
						Voltar
					</Botao>
					<Botao
						type="submit"
						cor="azul"
						disabled={bloqueado || lida.configuracao === null}
					>
						Salvar
					</Botao>
				</div>
			</form>
		</Dialogo>
	);
}
