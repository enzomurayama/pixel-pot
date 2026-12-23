# Debate da pesquisa da stack

Type: grilling
Status: resolved
Blocked by: 03

## Question

Com o resultado de "Versões e compatibilidade da stack", o que muda na seção 10 da especificação (versões, bibliotecas, riscos)?

## Answer

Resolvido no grilling de 23/12/2026; todas as recomendações foram aceitas e aplicadas à [especificação](../../../docs/especificacao-projeto.md) (seção 10, ARQ-08, ARQ-09, T-09 na seção 14.5 e G-09).

1. **Node 26** (`engines: ">=26"`, `.nvmrc`, CI lendo o `.nvmrc`). Atualizar o Node local (hoje 24.1.0) é um pré-requisito do dono, fora de qualquer PR.
2. **`@cloudflare/vite-plugin` 2.x:** `cloudflare.config.ts` no lugar do `wrangler.jsonc`, DO declarado com `storage: "sqlite"`, `vite dev` + `cf deploy`, e o job `deploy` roda `pnpm exec cf deploy` (sem `wrangler-action`). O `cf deploy` real e a forma de passar o token no CI ficam para a etapa do primeiro deploy; plano B: plugin 1.x com `wrangler deploy`.
3. **Componentes:** 8bitcn nas variantes `radix/`, com shadcn/ui (Radix) reestilizado onde faltar; a UI SDK (beta) fica de fora. A primeira etapa de interface instala de uma vez todos os componentes 8bitcn que o MVP usa, antes que o registro os remova.
4. **Cuidados do PartyServer** escritos em ARQ-08 (`onAlarm`, salas pelo nome, partyserver ≥ 0.5.10) e ARQ-09 (ping `"ping"`/`"pong"` no protocolo, registro no `onStart`, `null` vira o horário da conexão, `state` só com o id do jogador).
5. **Versões na especificação:** só linhas maiores e mínimos (Node 26, React 19, Vite 8, Tailwind 4, plugin 2.x, Vitest 5, Biome 2, partyserver ≥ 0.5.10); as exatas ficam no lockfile.
6. **Testes e PWA:** `@cloudflare/vitest-plugin` com Vitest 5 no monorepo inteiro, `runDurableObjectAlarm()` e Istanbul; `navigateFallbackDenylist` para `/api` e `/parties`.
7. **Riscos** (`cf` CLI novo, `radix/` saindo do registro, sucessor do vite-plugin-pwa, ritmo do partyserver) registrados com planos B em T-09.

Nenhum termo novo do domínio; sem ADR (as trocas são reversíveis e estão registradas em T-09).
