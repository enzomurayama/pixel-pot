/** `bytes` bytes aleatórios em base64url, sem preenchimento. */
export function base64urlAleatorio(bytes: number): string {
	const valores = crypto.getRandomValues(new Uint8Array(bytes));
	return btoa(String.fromCharCode(...valores))
		.replaceAll("+", "-")
		.replaceAll("/", "_")
		.replaceAll("=", "");
}
