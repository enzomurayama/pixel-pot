# Versões e compatibilidade da stack

Type: research
Status: resolved
Blocked by: —

## Question

Levantar, em fontes primárias, os fatos de que a stack da seção 10 depende:

- Qual é a LTS ativa do Node em 12/2026 (24 ou 26)?
- O PartyServer funciona com o `@cloudflare/vite-plugin` e com a hibernação de WebSocket, inclusive `setWebSocketAutoResponse` e o alarme único (ARQ-08, ARQ-09)?
- O 8bitcn/ui funciona com Tailwind v4 e React 19?
- O vite-plugin-pwa funciona junto com o `@cloudflare/vite-plugin`?
- Versões atuais e compatibilidade do `@cloudflare/vitest-pool-workers` com o Vitest, e do Biome.
- Os limites atuais do plano gratuito dos Durable Objects com SQLite.

## Answer

Resolvido em 23/12/2026 por um subagente de pesquisa. O detalhe, com as fontes, está na branch descartável `research/stack` (commit `3bf344c`), no arquivo `.scratch/roteiro-mvp/research/03-versoes-e-compatibilidade-da-stack.md`. Essa branch nunca é mesclada.

Resumo:

1. **Node:** a LTS ativa é a 26 (desde 28/10/2026); a 24 está em manutenção. Com a 24.1.0, o build do vite-plugin-pwa falha.
2. **PartyServer:** funciona com o `@cloudflare/vite-plugin`, a hibernação, `setWebSocketAutoResponse`, SQLite e o alarme. Ressalvas: usar `onAlarm`, registrar a resposta automática no `onStart`, tratar o timestamp `null` e usar partyserver 0.5.10 ou mais recente.
3. **8bitcn/ui:** funciona com Tailwind v4 e React 19, mas a base padrão agora é a UI SDK (beta), e as versões Radix estão depreciadas.
4. **vite-plugin-pwa:** funciona com o plugin da Cloudflare; configurar `navigateFallbackDenylist` para `/api` e `/parties`.
5. **Testes:** o `@cloudflare/vitest-pool-workers` foi depreciado e renomeado para `@cloudflare/vitest-plugin` (Vitest 5.1.x). Biome 2.6.x.
6. **Plano gratuito:** os limites atendem; não há frase oficial confirmando a hibernação no plano gratuito, mas nada a restringe.
7. **Achado extra:** o `@cloudflare/vite-plugin` 2.x troca o `wrangler.jsonc` pelo `cloudflare.config.ts` e o `wrangler deploy` pelo `cf deploy`; o 1.x mantém o modelo atual.

Decisões que ficam para "Debate da pesquisa da stack": plugin de Vite 2.x ou 1.x, base de componentes do 8bitcn e a versão do Node.
