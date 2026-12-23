export { aplicar, type Resultado } from "./aplicar.ts";
export type { Comando, Contexto } from "./comandos.ts";
export type { CodigoErro } from "./erros.ts";
export {
	type Estado,
	esquemaEstado,
	estadoInicial,
	type IdJogador,
	type Jogador,
	MAXIMO_JOGADORES,
	TAMANHO_MAXIMO_APELIDO,
	VERSAO_ESQUEMA,
} from "./estado.ts";
export { proximoPrazo } from "./prazos.ts";
export {
	type ComandoCliente,
	esquemaComandoCliente,
	esquemaMensagemCliente,
	esquemaMensagemServidor,
	esquemaVisao,
	type MensagemCliente,
	type MensagemServidor,
} from "./protocolo/index.ts";
export { type VisaoJogador, visaoDoJogador } from "./visao.ts";

/** Versão do protocolo de mensagens entre o cliente e o servidor (ARQ-10). */
export const VERSAO_PROTOCOLO = 1;
