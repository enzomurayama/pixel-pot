import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMovimentoReduzido } from "../pecas/consulta.ts";
import { deslocar } from "../pecas/movimento.ts";
import { Sprite, u } from "../pecas/Sprite.tsx";
import { SpriteAnimado } from "../pecas/SpriteAnimado.tsx";
import type { Assento } from "./assentos.ts";
import {
	type FichaNoAr,
	type PoteVisto,
	quemPos,
	useChegadas,
	verPote,
} from "./fichasNoAr.ts";

/** O bloco da ficha, em pixels da arte. */
const LADO = 16;

/**
 * As fichas que vão de cada lugar ao pote quando alguém põe dinheiro nele
 * (VIS-03). É só enfeite: os valores da mesa já são os novos. Fica por cima da
 * mesa toda, sem pegar toques.
 */
export function FichasAoPote({
	rodada,
	assentos,
	esperar,
}: {
	/** A partida e a rodada. */
	rodada: string;
	assentos: readonly Assento[];
	/** Um aviso cobre a mesa: as fichas saem quando ele fechar. */
	esperar: boolean;
}) {
	const [noAr, setNoAr] = useState<readonly FichaNoAr[]>([]);
	const visto = useRef<PoteVisto | null>(null);
	/** Quantos grupos já saíram, para a chave de cada ficha. */
	const grupos = useRef(0);

	// Todo render pode trazer uma visão nova, e a comparação diz se é.
	useEffect(() => {
		const agora = verPote(rodada, assentos);
		// Quem recarrega a página no meio da rodada não vê tudo de novo.
		visto.current ??= esperar ? verPote("", []) : agora;
		if (esperar) {
			return;
		}
		const novas = quemPos(visto.current, agora);
		visto.current = agora;
		// Com a página no fundo, elas se juntariam para sair todas na volta.
		if (novas.length === 0 || document.hidden) {
			return;
		}
		const grupo = ++grupos.current;
		setNoAr((antes) => [
			...antes,
			...assentos
				.filter(({ id }) => novas.includes(id))
				.map(({ id, cor }, i) => ({ chave: `${grupo} ${id}`, id, cor, i })),
		]);
	});

	return (
		<div
			aria-hidden
			data-fichas-no-ar
			className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
		>
			{noAr.map((ficha) => (
				<Ficha
					key={ficha.chave}
					ficha={ficha}
					aoChegar={() => {
						setNoAr((antes) => antes.filter((outra) => outra !== ficha));
					}}
				/>
			))}
		</div>
	);
}

/** Entre uma ficha e a seguinte do mesmo grupo, em segundos. */
const INTERVALO = 0.06;

/**
 * Uma ficha girando, do medalhão de quem a pôs até a moeda do pote. Com menos
 * movimento, ela aparece parada no pote e some.
 */
function Ficha({
	ficha: { id, cor, i },
	aoChegar,
}: {
	ficha: FichaNoAr;
	aoChegar: () => void;
}) {
	const reduzido = useMovimentoReduzido();
	const peca = useRef<HTMLSpanElement>(null);
	const chegar = useRef(aoChegar);
	useEffect(() => {
		chegar.current = aoChegar;
	});

	useLayoutEffect(() => {
		const { current: ficha } = peca;
		const mesa = ficha?.parentElement;
		if (!ficha || !mesa) {
			return;
		}
		const acabou = () => {
			// A primeira do grupo a chegar faz a moeda girar.
			if (i === 0 && !reduzido) {
				useChegadas.setState(({ vezes }) => ({ vezes: vezes + 1 }));
			}
			chegar.current();
		};
		const raiz = mesa.parentElement ?? mesa;
		const pote = meioDe(raiz, "[data-pote]");
		const lugar = meioDe(raiz, `[data-assento="${CSS.escape(id)}"] [data-cor]`);
		if (pote === null || lugar === null) {
			acabou();
			return;
		}
		const { left, top } = mesa.getBoundingClientRect();
		const por = ({ x, y }: { x: number; y: number }) => {
			ficha.style.left = `calc(${x - left}px - ${u(LADO / 2)})`;
			ficha.style.top = `calc(${y - top}px - ${u(LADO / 2)})`;
		};
		if (reduzido) {
			por(pote);
			const sumir = ficha.animate([{ opacity: 1 }, { opacity: 0 }], {
				duration: 500,
				fill: "forwards",
			});
			sumir.onfinish = acabou;
			return () => sumir.cancel();
		}
		por(lugar);
		return deslocar(ficha, {
			de: { x: 0, y: 0 },
			ate: { x: pote.x - lugar.x, y: pote.y - lugar.y },
			segundos: 0.45,
			atraso: i * INTERVALO,
			aoChegar: acabou,
		});
	}, [id, i, reduzido]);

	return (
		<span
			ref={peca}
			data-movel="ficha"
			className="absolute block will-change-transform"
		>
			{reduzido ? (
				<Sprite nome="ficha-girando" cor={cor} />
			) : (
				<SpriteAnimado nome="ficha-girando" cor={cor} porQuadro={50} repetir />
			)}
		</span>
	);
}

/** O meio do que está à vista: a mesa tem duas disposições, e uma se esconde. */
function meioDe(raiz: HTMLElement, seletor: string) {
	const visivel = Array.from(raiz.querySelectorAll<HTMLElement>(seletor)).find(
		(peca) => peca.getClientRects().length > 0,
	);
	if (visivel === undefined) {
		return null;
	}
	const { left, top, width, height } = visivel.getBoundingClientRect();
	return { x: left + width / 2, y: top + height / 2 };
}
