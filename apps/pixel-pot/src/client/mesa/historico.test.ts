import { describe, expect, it } from "vitest";
import {
	apostasDaRodada,
	quemEstavaNaRodada,
	quemFicouFora,
} from "./historico.ts";

const jogador = (apelido: string) => ({
	id: apelido.toLowerCase(),
	apelido,
	cor: "rosa" as const,
	conectado: true,
});
const visao = { eu: "beto", jogadores: ["Ana", "Beto"].map(jogador) };
// O Caio saiu da sala, e o histórico ainda o cita.
const mesa = { removidos: [jogador("Caio")] };

describe("ARQ-04 as frases do histórico", () => {
	it("APO-13: as apostas na ordem de ação, com o ante, e quem saiu da rodada", () => {
		const apostas = [
			{ id: "beto", ante: 10, aposta: 1_000, saiu: false },
			{ id: "caio", ante: 10, aposta: 0, saiu: true },
			{ id: "ana", ante: 10, aposta: 1_000, saiu: false },
		];
		expect(
			apostasDaRodada(visao, mesa, { apostas }).replaceAll("\u00a0", " "),
		).toBe(
			"Apostas, com o ante de 10: você 1.010, Caio 10 (saiu) e Ana 1.010.",
		);
	});

	it("numa rodada em que todos só passaram, não repete o ante de cada um", () => {
		const passou = (id: string) => ({ id, ante: 10, aposta: 0, saiu: false });
		expect(
			apostasDaRodada(visao, mesa, { apostas: ["ana", "beto"].map(passou) }),
		).toBe("Ninguém apostou além do ante de 10.");
	});

	it("APR-15: quem estava na rodada, também se ficou sem saldo no fim dela", () => {
		expect(
			quemEstavaNaRodada({
				apostas: ["ana", "beto", "caio"].map((id) => ({
					id,
					ante: 10,
					aposta: 0,
					saiu: id === "caio",
				})),
				eliminadosPeloLider: ["beto"],
				removidos: ["caio"],
			}),
		).toEqual(["ana"]);
	});

	it("ELI-01, ELI-06 e INA-04: uma frase para cada motivo de deixar a partida", () => {
		expect(
			quemFicouFora(visao, mesa, {
				eliminados: ["beto"],
				eliminadosPeloLider: ["ana"],
				removidos: ["caio"],
			}),
		).toEqual([
			"Você ficou com menos que o valor mínimo: fora da partida.",
			"Quem lidera a sala eliminou Ana.",
			"Caio saiu da sala.",
		]);
		expect(
			quemFicouFora(visao, mesa, {
				eliminados: [],
				eliminadosPeloLider: [],
				removidos: [],
			}),
		).toEqual([]);
	});
});
