/*
 * Gera os .wav de todos os candidatos, a pasta com os escolhidos e a página
 * para ouvir. Precisa do jsfxr 1.4.1: `npm install`, e depois `npm run gerar`.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { jsfxr } from "jsfxr";
import { candidatos, provisorio } from "./candidatos.mjs";

const { Params, SoundEffect } = jsfxr;
const TAXA = 44100;
/** O volume de todos: a parte mais forte de cada som tem esta energia. */
const ALVO = 0.16;
const PICO = 0.8;

const raiz = (segundos) => Math.sqrt((segundos * TAXA) / 100000);

/** Um toque, em amostras de -1 a 1, pelo jsfxr. */
function tocar({
	onda,
	hz,
	sustenta,
	some,
	desce = 0,
	duty = 0,
	grave = 1,
	vibra = 0,
	velocidade = 0,
}) {
	const p = Object.assign(new Params(), {
		wave_type: onda,
		p_env_sustain: raiz(sustenta),
		p_env_decay: raiz(some),
		p_env_punch: 0.2,
		p_base_freq: Math.sqrt(hz / 3528 - 0.001),
		p_freq_ramp: desce,
		p_duty: duty,
		p_lpf_freq: grave,
		p_vib_strength: vibra,
		p_vib_speed: velocidade,
		sample_rate: TAXA,
		sample_size: 16,
		sound_vol: 0.4,
	});
	return Float64Array.from(new SoundEffect(p).getRawBuffer().normalized);
}

function misturar(toques) {
	const partes = toques.map((t) => ({
		inicio: Math.round(t.em * TAXA),
		volume: t.volume,
		som: tocar(t),
	}));
	const total = Math.max(
		...partes.map(({ inicio, som }) => inicio + som.length),
	);
	const saida = new Float64Array(total);
	for (const { inicio, volume, som } of partes) {
		som.forEach((v, i) => {
			saida[inicio + i] += v * volume;
		});
	}
	// Sem estalo no começo nem no fim.
	const beira = 66;
	const meio = saida.reduce((s, v) => s + v, 0) / total;
	for (let i = 0; i < total; i++) {
		saida[i] =
			(saida[i] - meio) * Math.min(1, i / beira, (total - 1 - i) / (beira * 4));
	}
	// O volume pela janela de 50 ms mais forte, que é o que se ouve.
	const janela = Math.min(total, TAXA / 20);
	let forte = 0;
	for (let i = 0; i + janela <= total; i += Math.ceil(janela / 4)) {
		let s = 0;
		for (let j = i; j < i + janela; j++) s += saida[j] ** 2;
		forte = Math.max(forte, Math.sqrt(s / janela));
	}
	const pico = saida.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
	const ganho = Math.min(ALVO / forte, PICO / pico);
	return saida.map((v) => v * ganho);
}

/** Um .wav mono, de 16 bits e 22.050 Hz, que basta para um som 8 bits. */
function wav(som) {
	const n = Math.floor(som.length / 2);
	const b = Buffer.alloc(44 + n * 2);
	b.write("RIFF", 0);
	b.writeUInt32LE(36 + n * 2, 4);
	b.write("WAVEfmt ", 8);
	b.writeUInt32LE(16, 16);
	b.writeUInt16LE(1, 20);
	b.writeUInt16LE(1, 22);
	b.writeUInt32LE(TAXA / 2, 24);
	b.writeUInt32LE(TAXA, 28);
	b.writeUInt16LE(2, 32);
	b.writeUInt16LE(16, 34);
	b.write("data", 36);
	b.writeUInt32LE(n * 2, 40);
	for (let i = 0; i < n; i++)
		b.writeInt16LE(
			Math.round(((som[i * 2] + som[i * 2 + 1]) / 2) * 32767),
			44 + i * 2,
		);
	return b;
}

mkdirSync("sons", { recursive: true });
mkdirSync("escolhidos", { recursive: true });
const dados = {};
for (const [nome, lista] of Object.entries(candidatos)) {
	dados[nome] = lista.map(([descricao, toques], i) => {
		const som = misturar(toques);
		const arquivo = wav(som);
		writeFileSync(`sons/${nome}-${i + 1}.wav`, arquivo);
		if (provisorio[nome] === i + 1)
			writeFileSync(`escolhidos/${nome}.wav`, arquivo);
		const pico = som.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
		console.log(
			`${nome}-${i + 1}`.padEnd(20),
			`${(som.length / TAXA).toFixed(2)} s`,
			`pico ${pico.toFixed(2)}`,
			`${(arquivo.length / 1024).toFixed(0)} KB`,
			descricao,
		);
		return {
			descricao,
			provisorio: provisorio[nome] === i + 1,
			wav: arquivo.toString("base64"),
		};
	});
}
const modelo = readFileSync("modelo.html", "utf8");
writeFileSync(
	"index.html",
	modelo.replace(
		"/* DADOS */",
		() => `const DADOS = ${JSON.stringify(dados)};`,
	),
);
