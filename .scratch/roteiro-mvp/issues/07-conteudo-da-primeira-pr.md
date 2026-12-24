# Conteúdo da primeira PR (esqueleto do monorepo)

Type: grilling
Status: resolved
Blocked by: 02, 04

## Question

O que entra na PR do esqueleto do monorepo (estrutura da seção 10, `LICENSE`, Biome, TypeScript, CI, deploy) e o que fica para as etapas seguintes.

## Answer

Resolvido no grilling de 23/12/2026; todas as recomendações foram aceitas.

1. **Esqueleto que roda, sem Durable Object:** a primeira PR monta a raiz do monorepo, `packages/engine` quase vazio e `apps/pixel-pot` com o `@cloudflare/vite-plugin` 2.x, um Worker que serve os assets e responde `/api/saude`, e uma página React. Cada ferramenta restante entra na etapa que a usa primeiro (ver "Fora").
2. **Raiz:** `pnpm-workspace.yaml` com `engineStrict: true` (o `pnpm install` falha com Node < 26), `packageManager` travado, `engines: ">=26"`, `.nvmrc`, `biome.json` com os padrões do Biome 2 sem ajustes (tabs, aspas duplas, 80 colunas, `recommended`), `LICENSE` MIT ("Copyright (c) 2026 Enzo Murayama"), `README.md` curto em português (o jogo, `pnpm install` e `pnpm dev`, links para a especificação e o roteiro), `.github/pull_request_template.md` (de [Fluxo de branch, PR e merge](02-fluxo-de-branch-pr-e-merge.md)) e `.gitignore` com o padrão (`node_modules`, `dist`, `.wrangler`, `coverage`, `.env*`, `.dev.vars`) mais `.claude/worktrees/` e `.claude/settings.local.json`. O `.scratch/` continua versionado. Sem Dependabot nem Renovate no MVP.
3. **TypeScript:** um `tsconfig.base.json` na raiz, herdado pelos pacotes, com `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `"module": "preserve"` e `"moduleResolution": "bundler"`.
4. **`engine` como código-fonte:** `"exports": { ".": "./src/index.ts" }`, sem build próprio; o Vite o empacota no cliente e no Worker, e o `tsc --noEmit` confere tudo. Ele exporta só `VERSAO_PROTOCOLO = 1` (ARQ-10). Por não ser uma regra do jogo, a primeira PR não conta como "PR do `engine`" e não precisa esperar a etapa de documentação.
5. **Prova da ligação:** `GET /api/saude` responde `{ ok: true, versaoProtocolo }`, e a página mostra essa versão. Isso prova que o `engine` chega ao Worker e ao cliente pelo `workspace:*`.
6. **Página e tema:** uma tela só ("Pixel Pot", a versão do protocolo e um texto de "em construção"), já usando o `tema.css` com o `@theme` do Tailwind 4 e variáveis provisórias (`mesa`, `texto`, `destaque` e a fonte do sistema), só pelos nomes (VIS-04). Sem roteador e sem fallback de SPA.
7. **`cloudflare.config.ts`:** nome `pixel-pot`, `compatibility_date` do dia, assets do cliente e `observability` (Workers Logs) ligado.
8. **Testes:** um `vitest.config.ts` na raiz com `projects` e um único teste, em Vitest puro (ambiente Node), que chama o `fetch` do Worker com `new Request(".../api/saude")`. O `engine` vira projeto de teste, com o mínimo de 90%, na primeira PR com regras.
9. **`check`:** `pnpm check` na raiz roda `biome ci .`, `tsc --noEmit` em cada pacote, `vitest run` e o `vite build` do app. O job `check` do `ci.yml` (setup do pnpm, Node lido do `.nvmrc`, `pnpm install --frozen-lockfile`) roda esse script.
10. **Deploy:** o `ci.yml` já traz o job `deploy` (depois do `check`, só em push na `main`, `pnpm exec cf deploy`), condicionado a `if: vars.DEPLOY_ENABLED == 'true'`. A etapa Sem PR da Cloudflare liga a variável depois de rodar o `cf deploy` à mão uma vez, para a `main` nunca ficar com um deploy quebrado.
11. **Dependências:** a primeira PR depende só de uma etapa Sem PR do dono, **Ferramentas locais** (Node 26 e pnpm instalados; a máquina tem hoje Node 24.1.0 e não tem pnpm nem `gh`). A etapa Sem PR **Cloudflare e GitHub** (conta, token nos segredos, `cf deploy` manual, `DEPLOY_ENABLED`, só squash ⚠ — revisto em 23/12/2026: modo de merge livre —, ruleset) corre em paralelo. O ruleset só exige o status `check` depois que ele rodou uma vez, então vem depois do primeiro CI desta PR. O detalhe das duas etapas fica com [Pré-requisitos do primeiro deploy](10-pre-requisitos-do-primeiro-deploy.md).
12. **A etapa no roteiro:**
    - **Branch:** `chore/monorepo-skeleton`; **PR:** `chore: monorepo skeleton (E-xx)`; **Regras:** —.
    - **Fora:** Durable Object e `@cloudflare/vitest-plugin` (etapa do lobby); Zustand e roteador (primeira etapa de interface); 8bitcn (primeira etapa de interface, de uma vez); Motion, Fontsource e PWA (quando usados); fast-check e cobertura de 90% (primeira PR do `engine` com regras); Playwright (PR que fecha o Marco 1); glossário e `docs/agents/` (etapa de documentação).
    - **Pronto quando:**
      - `pnpm check` passa localmente e no CI.
      - `pnpm dev` mostra a página com a versão do protocolo vinda de `/api/saude`.
      - O teste do Worker passa.
      - Com o `DEPLOY_ENABLED` ligado, o merge publica a página no `workers.dev`; se a etapa Cloudflare e GitHub ainda não terminou, é ela que confere esse item.

Nenhum termo novo do domínio; sem ADR (tudo é fácil de reverter, exceto o estilo do Biome e as opções do TypeScript, que não envolveram uma troca de verdade).
