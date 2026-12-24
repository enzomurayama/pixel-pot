import { createCn } from "cn/config";

/**
 * Junta classes, e a última de cada tipo vence. Os tamanhos de texto do tema
 * são declarados aqui: sem isto, `text-corpo` passaria por uma cor, e uma
 * delas sumiria ao lado de `text-marfim`.
 */
export const cn = createCn({
	extend: {
		classGroups: {
			"font-size": [{ text: ["legenda", "nome", "corpo", "titulo", "numero"] }],
		},
	},
});
