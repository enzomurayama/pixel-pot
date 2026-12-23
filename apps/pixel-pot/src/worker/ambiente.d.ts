// Tipos de ctx.exports: o próprio módulo do Worker, com a Sala como Durable
// Object (Cloudflare.GlobalProps, em @cloudflare/workers-types).
declare namespace Cloudflare {
	interface GlobalProps {
		mainModule: typeof import("./index.ts");
		durableNamespaces: "Sala";
	}
}
