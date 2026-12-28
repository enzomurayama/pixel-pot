import { CORES_FICHA, ICONES_GENERICOS } from "@pixel-pot/engine";
import { type ReactNode, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
	catalogo,
	type NomeMoldura,
	type NomeSprite,
} from "../src/client/arte/catalogo.ts";
import { spriteDoGenerico } from "../src/client/pecas/aprimoramentos.ts";
import { Medalhao } from "../src/client/pecas/Medalhao.tsx";
import { Moldura } from "../src/client/pecas/Moldura.tsx";
import { Pilha } from "../src/client/pecas/Pilha.tsx";
import { manterPixelInteiro } from "../src/client/pecas/pixel.ts";
import { fundoDeLadrilho, Sprite } from "../src/client/pecas/Sprite.tsx";
import { SpriteAnimado } from "../src/client/pecas/SpriteAnimado.tsx";
import "../src/client/tema.css";

/*
 * A página do teste de nitidez (E-47), fora do app: um xadrez e uma moldura
 * em posições quebradas de propósito, e toda a arte do jogo para conferir num
 * aparelho de verdade. No dev, em /nitidez/.
 */

// A arte de teste não está no catálogo do jogo, nem nos tipos dele.
const xadrez = "xadrez" as "moeda";
const molduraXadrez = "xadrez" as NomeMoldura;

const LARGURAS = [81, 82.4, 95, 101.3];

/** Tudo cabe na menor tela do teste, porque rolar também tira da grade. */
function Quebradas() {
	return (
		<>
			<div className="flex flex-wrap gap-x-1 gap-y-2">
				{LARGURAS.map((largura) => (
					<div
						key={largura}
						className="flex justify-center"
						style={{ width: largura }}
					>
						<span data-xadrez>
							<Sprite nome={xadrez} />
						</span>
					</div>
				))}
				<p className="flex items-center text-corpo">
					Depois do texto
					<span data-xadrez>
						<Sprite nome={xadrez} />
					</span>
				</p>
			</div>
			<div className="flex flex-wrap gap-x-1 gap-y-2">
				{LARGURAS.map((largura) => (
					<div
						key={largura}
						className="flex justify-center"
						style={{ width: 175 }}
					>
						<div data-moldura style={{ width: largura + 60 }}>
							<Moldura nome={molduraXadrez}>
								<span className="text-corpo">oi</span>
							</Moldura>
						</div>
					</div>
				))}
			</div>
		</>
	);
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
	return (
		<section className="flex flex-col gap-2">
			<h2 className="text-corpo">{titulo}</h2>
			<div className="flex flex-wrap items-end gap-2">{children}</div>
		</section>
	);
}

function Mostruario() {
	const { sprites, molduras } = catalogo;
	const lisos = (Object.keys(sprites) as NomeSprite[]).filter(
		(nome) => !("recolorido" in sprites[nome]),
	) as "moeda"[];
	return (
		<>
			<Grupo titulo="Ícones">
				{lisos.map((nome) => (
					<Sprite key={nome} nome={nome} rotulo={nome} className="sombra" />
				))}
			</Grupo>
			<Grupo titulo="Ícones dos personalizados">
				{ICONES_GENERICOS.flatMap((icone) =>
					CORES_FICHA.map((cor) => (
						<Sprite
							key={`${icone} ${cor}`}
							nome={spriteDoGenerico(icone)}
							cor={cor}
							className="sombra"
						/>
					)),
				)}
			</Grupo>
			<Grupo titulo="Fichas, apostas e pilhas">
				{[...CORES_FICHA, "eliminado" as const].map((cor, i) => (
					<span key={cor} className="flex items-end">
						<Sprite nome="aposta" cor={cor} />
						<Sprite nome="aposta-pequena" cor={cor} />
						<Pilha cor={cor} quantas={(i % 7) + 1} className="sombra" />
						<Pilha cor={cor} quantas={(i % 3) + 1} pequena className="sombra" />
					</span>
				))}
			</Grupo>
			<Grupo titulo="Animações">
				<SpriteAnimado nome="moeda-girando" porQuadro={60} repetir />
				<SpriteAnimado nome="explosao" porQuadro={60} repetir />
				<SpriteAnimado nome="faisca" porQuadro={110} repetir />
				{CORES_FICHA.map((cor) => (
					<SpriteAnimado
						key={cor}
						nome="ficha-girando"
						cor={cor}
						porQuadro={50}
						repetir
					/>
				))}
			</Grupo>
			<Grupo titulo="Medalhões">
				{CORES_FICHA.map((cor, i) => {
					const apelido = [..."ÁBÇ7ÕWQM"][i] ?? "🎲";
					return (
						<span key={cor} className="flex items-end">
							<Medalhao apelido={apelido} cor={cor} vez={i % 3 === 0} />
							<Medalhao
								apelido={apelido}
								cor={cor}
								vez={i % 3 === 0}
								eliminado={i % 5 === 4}
								pequeno
							/>
						</span>
					);
				})}
			</Grupo>
			<Grupo titulo="Molduras">
				{(Object.keys(molduras) as NomeMoldura[]).map((nome) => (
					<Moldura key={nome} nome={nome} espaco={6} className="sombra-grande">
						<span className="text-corpo">{nome}</span>
					</Moldura>
				))}
			</Grupo>
		</>
	);
}

manterPixelInteiro();

createRoot(document.getElementById("root") as HTMLElement).render(
	<StrictMode>
		<main
			className="arte flex min-h-dvh flex-col gap-4 bg-tapete p-3 text-marfim [--sombra:var(--color-tapete-sombra)]"
			style={fundoDeLadrilho("tapete")}
		>
			<Quebradas />
			<Mostruario />
		</main>
	</StrictMode>,
);
