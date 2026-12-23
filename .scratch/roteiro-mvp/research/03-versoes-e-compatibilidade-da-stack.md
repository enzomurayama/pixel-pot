# Pesquisa: versões e compatibilidade da stack

Ticket: [03-versoes-e-compatibilidade-da-stack](../issues/03-versoes-e-compatibilidade-da-stack.md)
Data: 23/12/2026

Fontes: documentação oficial, repositórios no GitHub, changelogs e o registro do npm (consultado em 23/12/2026). Onde a documentação não respondia, o comportamento foi verificado num app de teste descartável, descrito em [Experimento](#experimento). Cada afirmação cita a sua fonte.

## Resumo

| # | Pergunta | Resposta curta | Confiança | Impacto na seção 10 |
|---|---|---|---|---|
| 1 | LTS ativa do Node | **Node 26** (Active LTS desde 28/10/2026). O Node 24 está em Maintenance LTS desde 20/10/2026 | Alta | Fixar Node 26 (`engines`, `.nvmrc`, CI) |
| 2 | PartyServer + Vite plugin + hibernação | Funciona, inclusive `setWebSocketAutoResponse`, `getWebSocketAutoResponseTimestamp`, SQLite e alarme. Há ressalvas de uso | Alta (teste local), média (produção) | Nenhuma troca; registrar as ressalvas em ARQ-08 e ARQ-09 |
| 3 | 8bitcn/ui + Tailwind v4 + React 19 | Funciona; o próprio 8bitcn usa React 19.3 e Tailwind 4.3. Instala pelo CLI do shadcn com o registro `@8bitcn`. Agora a base padrão é a **UI SDK (em beta)**, e as versões Radix estão depreciadas | Alta | A tabela diz "Radix". É preciso decidir entre UI SDK (beta) e Radix (depreciada no 8bitcn) |
| 4 | vite-plugin-pwa + `@cloudflare/vite-plugin` | Funciona: o service worker sai uma vez, só no build do cliente. Ressalvas: arquivos sobrando no bundle do Worker e falha com Node 24.1.0 | Alta (teste de build) | Nenhuma troca; exige Node atualizado |
| 5 | Versões de teste e lint | `@cloudflare/vitest-pool-workers` foi **depreciado e renomeado** para `@cloudflare/vitest-plugin` 1.13.2 (Vitest `^4.1.0 \|\| ^5.0.0`). Vitest 5.1.2, Biome 2.6.12 | Alta | Trocar o pacote na tabela de testes |
| 6 | Limites do plano gratuito | Workers: 100 mil requisições/dia, 10 ms de CPU. DO: 100 mil requisições/dia, 13.000 GB-s/dia, 5 GB no total. Hibernação sem restrição de plano | Alta (limites), média-alta (hibernação) | Nenhuma troca; a 10.1 continua válida |

**Achado extra, com impacto grande:** o `@cloudflare/vite-plugin` 2.x (em `latest` desde 08/12/2026) **não lê mais o `wrangler.jsonc`**. A configuração vai para `cloudflare.config.ts`, e o deploy passa a ser `cf deploy`: o Wrangler não publica builds do plugin v2. Isso muda ARQ-08 (`new_sqlite_classes`), a linha "Ambiente local e deploy" e a linha "CI" da seção 10. Detalhes em [Achado extra](#achado-extra-vite-plugin-2x-cloudflareconfigts-e-cf-deploy).

## 1. Qual é a LTS ativa do Node em dezembro de 2026?

**Resposta:** Node **26** ("Lithium"). Ele entrou em Active LTS em 28/10/2026 e fica nela até 20/10/2027 (Maintenance LTS até 30/04/2029). O Node 24 ("Krypton") passou para Maintenance LTS em 20/10/2026 e chega ao fim de vida em 30/04/2028. A partir do Node 27, o ciclo de lançamentos fica anual, e toda versão vira LTS.

**Confiança:** alta.

**Fontes:**
- Calendário oficial em JSON: <https://raw.githubusercontent.com/nodejs/Release/main/schedule.json> (`v26`: `lts` 2026-10-28, `maintenance` 2027-10-20, `end` 2029-04-30; `v24`: `maintenance` 2026-10-20, `end` 2028-04-30).
- Página oficial de versões: <https://nodejs.org/en/about/previous-releases>. Ela lista a v26.15.1 como a LTS mais recente e diz que aplicações em produção devem usar só versões Active LTS ou Maintenance LTS.

**Impacto na stack:** fixar Node 26 (`"engines": { "node": ">=26" }`, `.nvmrc` e `actions/setup-node` no CI). Toda a stack aceita o 26 (registro do npm): Vite 8.4.5 pede `^20.19.0 || >=22.12.0`, Vitest 5.1.2 pede `^22.12.0 || ^24.0.0 || >=26.0.0`, Wrangler 4.177.0 e `cf` 1.3.0 pedem `>=22.19.0`, e o carregador do `cloudflare.config.ts` exige `>=22.18.0` (código de `@cloudflare/config` 1.3.1).

**Atenção:** a máquina local está com **Node 24.1.0**, e nela o build com vite-plugin-pwa + Vite plugin 2.x falha (ver pergunta 4). Com 24.24.0 e com 26.15.1, funciona.

## 2. O PartyServer funciona com o `@cloudflare/vite-plugin` e com a hibernação?

**Resposta:** sim, com ressalvas de uso, nenhuma delas bloqueante.

- **Vite plugin:** o README do PartyServer não fala do Vite, mas os exemplos do próprio repositório usam `@cloudflare/vite-plugin` com `vite dev`. Exemplo: [`fixtures/alarm-restart-e2e`](https://github.com/cloudflare/partykit/tree/main/fixtures/alarm-restart-e2e) (`vite.config.ts` com `plugins: [cloudflare()]`, `@cloudflare/vite-plugin ^1.34.0`). Com o plugin **2.2.3** (a versão atual) não há exemplo no repositório; foi testado aqui ([Experimento](#experimento)) e funcionou.
- **Hibernação:** liga-se com `static options = { hibernate: true }`, e o servidor "hiberna quando não está em uso e acorda quando chega uma conexão" ([README](https://github.com/cloudflare/partykit/blob/main/packages/partyserver/README.md)). Na versão 0.5.10, subclasses herdam o `hibernate` mesmo declarando `options` parcial ([CHANGELOG](https://github.com/cloudflare/partykit/blob/main/packages/partyserver/CHANGELOG.md)).
- **`setWebSocketAutoResponse` e `getWebSocketAutoResponseTimestamp`:** o PartyServer não os envolve nem os menciona, mas expõe `this.ctx` (o `DurableObjectState`), então se chamam direto. No modo hibernação, o `Connection` do PartyServer **é o próprio WebSocket hibernável** com propriedades a mais (`createLazyConnection` usa `Object.defineProperties(ws, …)` e `acceptWebSocket` em [`connection.ts`](https://github.com/cloudflare/partykit/blob/main/packages/partyserver/src/connection.ts)). Por isso `this.ctx.getWebSocketAutoResponseTimestamp(conn)` aceita a conexão como argumento. Isso foi verificado no teste: `ping` → `pong` sem passar pelo `onMessage`, e o horário foi registrado.
  - Segundo a documentação do Durable Object, a resposta automática "é devolvida sem acordar WebSockets em hibernação"; pedido e resposta têm no máximo 2.048 caracteres cada; e `getWebSocketAutoResponseTimestamp` devolve `null` se o socket ainda não recebeu nenhuma resposta automática ([API do DurableObjectState](https://developers.cloudflare.com/durable-objects/api/state/)).
- **Alarmes:** implemente `onAlarm()` e agende com `this.ctx.storage.setAlarm(...)`. **Não** sobrescreva `alarm()`, `webSocketMessage`, `webSocketClose` nem `webSocketError`, porque o PartyServer os implementa ([README](https://github.com/cloudflare/partykit/blob/main/packages/partyserver/README.md)). O `alarm()` do PartyServer chama a inicialização (`onStart`) antes do `onAlarm` ([`index.ts`](https://github.com/cloudflare/partykit/blob/main/packages/partyserver/src/index.ts)). Na documentação da Cloudflare: "cada Durable Object pode agendar um único alarme por vez", um novo `setAlarm` substitui o anterior, e a execução é garantida "pelo menos uma vez", com até 6 novas tentativas com backoff exponencial a partir de 2 s ([Alarms](https://developers.cloudflare.com/durable-objects/api/alarms/)).

**Ressalvas:**
1. **Endereçar o DO pelo nome.** `this.name` só funciona com DOs endereçados por `idFromName()`/`getByName()` (é o que `routePartykitRequest` e `getServerByName` fazem). Com `idFromString()`/`newUniqueId()` sem `setName()`, não há suporte ([README](https://github.com/cloudflare/partykit/blob/main/packages/partyserver/README.md)). A 0.5.x corrigiu o `this.name` em alarmes que disparam depois de um reinício (`__ps_name` gravado no storage; [issue #390](https://github.com/cloudflare/partykit/issues/390) e o README do fixture `alarm-restart-e2e`). Use **partyserver ≥ 0.5.10**.
2. **Registrar a resposta automática em `onStart`** (ou no construtor), porque a memória some a cada hibernação ([WebSockets: boas práticas](https://developers.cloudflare.com/durable-objects/best-practices/websockets/): "In-memory state is reset", e `setTimeout`/`setInterval` impedem a hibernação). A configuração do par fica no runtime, mas registrar de novo é barato e idempotente.
3. **Tratar `null`** em `getWebSocketAutoResponseTimestamp` (o socket ainda não mandou ping). Por exemplo, usar o horário da conexão guardado no `connection.state`.
4. **O ping precisa ser exatamente a string registrada.** A documentação diz só "matching the provided request". No teste, `"ping"` foi respondido sem acordar o handler. Combine uma string fixa no protocolo.
5. **Anexos por conexão** (`serializeAttachment`, usado pelo `connection.setState`) têm no máximo 16.384 bytes ([WebSockets: boas práticas](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)). Guarde no `state` só o id do jogador; o resto vai no SQLite.
6. **Ritmo de manutenção:** a última versão do `partyserver` no npm é 0.5.10, de 03/08/2026 (registro do npm), e o último commit no `main` do repositório é do mesmo dia. Não é sinal de abandono, mas vale acompanhar.

**Confiança:** alta para o funcionamento local (teste com `vite dev`, plugin 2.2.3 e Node 26); média para produção (sem deploy real nesta pesquisa).

**Impacto na stack:** nenhuma troca. Acrescentar a ARQ-08 e ARQ-09: "usar `onAlarm` (nunca `alarm`), registrar `setWebSocketAutoResponse` no `onStart`, tratar o `null` do timestamp, endereçar salas por nome, partyserver ≥ 0.5.10".

## 3. O 8bitcn/ui funciona com Tailwind CSS v4 e React 19? Como se instala?

**Resposta:** funciona. O próprio site do 8bitcn usa `react ^19.3.1`, `react-dom ^19.3.1`, `tailwindcss ^4.3.5` e `@tailwindcss/postcss ^4.3.5` ([`package.json`](https://github.com/theorcdev/8bitcn-ui/blob/main/package.json), commit de 21/12/2026). A camada CSS documentada usa a sintaxe do Tailwind v4 (`@import "tailwindcss";`) ([docs](https://www.8bitcn.com/docs)).

**Instalação** ([docs](https://www.8bitcn.com/docs)): os componentes são distribuídos pelo CLI do shadcn, num registro com namespace:

```sh
pnpm dlx shadcn@latest init -t vite          # projeto Vite (ui.shadcn.com/docs/installation/vite)
pnpm dlx shadcn@latest add @8bitcn/button    # adiciona "@8bitcn": "https://www.8bitcn.com/r/{name}.json" ao components.json
```

A configuração do Vite pelo shadcn usa `tailwindcss` + `@tailwindcss/vite` e o alias `@/*` → `./src/*` ([shadcn: instalação no Vite](https://ui.shadcn.com/docs/installation/vite)). O `@tailwindcss/vite` 4.3.5 aceita `vite ^8` (registro do npm).

**Mudança importante (dezembro de 2026):**
- Os componentes do 8bitcn agora instalam por padrão sobre a **UI SDK** (`@ui-sdk/react`), não sobre a Radix. As versões Radix ficam disponíveis com o prefixo `radix/` (`@8bitcn/radix/dialog`), mas estão **depreciadas**: "ficam disponíveis por um ciclo de lançamento e serão removidas no lançamento seguinte" ([docs](https://www.8bitcn.com/docs); [CHANGELOG](https://github.com/theorcdev/8bitcn-ui/blob/main/CHANGELOG.md), seção "Deprecated: Radix UI registry versions"). A Radix em si não está depreciada, e arquivos já instalados continuam funcionando.
- A UI SDK está em **beta**: `@ui-sdk/react` 0.1.0-beta.26 (18/12/2026), repositório `vercel-labs/ui`, peer `react >=19` (registro do npm). O item `@8bitcn/dialog` fixa `@ui-sdk/react@0.1.0-beta.25` ([registro do 8bitcn](https://www.8bitcn.com/r/dialog.json)).
- Os itens do registro não dependem do Next.js. O `next/link` que aparece em `@8bitcn/button` é só um exemplo num comentário. A fonte (Press Start 2P) não é importada: carregue com `@fontsource/press-start-2p` ou `<link>` ([docs](https://www.8bitcn.com/docs)).

**Confiança:** alta (código e documentação oficiais). Não foi feito teste de instalação num app Vite.

**Impacto na stack:** a linha "Componentes" diz "shadcn/ui (Radix), ou a variante pixelada 8bitcn/ui", e a seção 14.5 conta com a Radix para modais acessíveis (CONF-02). Há três caminhos, e a escolha cabe ao debate do ticket 04:
- **8bitcn na UI SDK (padrão):** é o caminho mantido, mas depende de uma biblioteca em beta.
- **8bitcn com `radix/`:** a acessibilidade da Radix está comprovada, mas o registro vai sumir. Os arquivos copiados continuam no repositório e funcionando, só sem atualizações do 8bitcn.
- **shadcn/ui com Radix e estilo pixelado próprio.**

## 4. O vite-plugin-pwa funciona junto com o `@cloudflare/vite-plugin`?

**Resposta:** sim. O service worker é gerado **uma vez**, só no build do cliente, e o precache leva só arquivos do cliente. Isso foi verificado com vite-plugin-pwa 2.0.0, Vite 8.4.5 e `@cloudflare/vite-plugin` 2.2.3 (e também 1.72.3). Não há documentação oficial de nenhum dos dois projetos sobre essa combinação, nem issue aberta sobre ela (buscas nos dois repositórios no GitHub em 23/12/2026).

**Por que funciona** (código-fonte):
- O vite-plugin-pwa só gera o service worker no `closeBundle` quando `!ctx.viteConfig.build.ssr` ([`src/plugins/build.ts`](https://github.com/vite-pwa/vite-plugin-pwa/blob/main/src/plugins/build.ts)).
- O `@cloudflare/vite-plugin` monta o ambiente do Worker com `build.ssr: true` e não liga `builder.sharedConfigBuild` (código publicado de `@cloudflare/vite-plugin@2.2.3`, `dist/cloudflare-environment-*.mjs` e `dist/index.mjs`). Com o padrão do Vite (`sharedConfigBuild: false`), a configuração é resolvida por ambiente, e a guarda acima funciona.
- O problema conhecido aparece só com `sharedConfigBuild: true` (Nitro, TanStack Start): nesse caso, o service worker é gerado uma vez por ambiente ([vite-plugin-pwa #940](https://github.com/vite-pwa/vite-plugin-pwa/issues/940), aberta). O suporte formal à Environment API do Vite ainda é um PR aberto ([#903](https://github.com/vite-pwa/vite-plugin-pwa/pull/903)), e o mantenedor está preparando um sucessor (`unplugin-pwa`, [#933](https://github.com/vite-pwa/vite-plugin-pwa/issues/933)).

**Ressalvas:**
1. **Arquivos sobrando no bundle do Worker:** o vite-plugin-pwa também roda no ambiente do Worker e emite `registerSW.js` e `manifest.webmanifest` em `.../bundle/` (observado no build). É inofensivo, porque os assets servidos são os da pasta do cliente.
2. **Node 24.1.0 quebra o build com o Vite plugin 2.x:** carregar `workbox-build` falha com `TypeError: Cannot set property copyWorkboxLibraries of #<Object> which has only a getter`. O plugin 2.x registra `module.registerHooks` para carregar o `cloudflare.config.ts` (código de `@cloudflare/config` 1.3.1), e no 24.1.0 isso interfere no `require` CommonJS. **Com Node 24.24.0 e 26.15.1, o build passa.** Com o plugin 1.72.3, passa até no 24.1.0. Não há issue registrada sobre isso; a causa exata no Node não foi investigada.
3. **Rotas de API e WebSocket fora do fallback de navegação:** use `workbox.navigateFallbackDenylist` (por exemplo, `[/^\/api/, /^\/parties/]`). No teste, a lista foi parar no `NavigationRoute` do `sw.js` gerado. Isso atende ao "sem cache para a API e o WebSocket" da seção 10.

**Confiança:** alta para o build (teste reproduzível); `vite dev` com o service worker ligado (`devOptions`) não foi testado.

**Impacto na stack:** nenhuma troca. Fixar o Node atualizado (pergunta 1) e configurar `navigateFallbackDenylist`. Se o vite-plugin-pwa for substituído pelo `unplugin-pwa` no futuro, reavaliar.

## 5. `@cloudflare/vitest-pool-workers`, Vitest e Biome: versões atuais

**Resposta:**
- **`@cloudflare/vitest-pool-workers` foi depreciado.** A última versão é 0.23.0 (07/10/2026), com peer `vitest ^4.1.0`, e o pacote está marcado no npm com: "has been renamed to @cloudflare/vitest-plugin. This package will not receive future updates." Há um codemod: `npx @cloudflare/codemods vitest:pool-workers-to-vitest-plugin` (registro do npm, campo `deprecated` e README).
- **O substituto é `@cloudflare/vitest-plugin` 1.13.2** (21/12/2026), com peer **`vitest ^4.1.0 || ^5.0.0`** (registro do npm). Na documentação oficial, o plugin entra no `vitest.config.ts` como `cloudflareTest()` em `plugins` ([Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/), [guia de migração](https://developers.cloudflare.com/workers/testing/vitest-integration/migration-guides/migrate-to-vitest-plugin/)). O pacote aceita `cloudflare.config.ts` (opção `config` e tratamento de `newConfig` em `dist/pool/index.d.mts`), além de `wrangler.configPath`.
- **Vitest:** `latest` é **5.1.2** (25/11/2026); a linha 4 está em 4.1.12 (registro do npm).
- **Biome:** `@biomejs/biome` **2.6.12** (22/12/2026) (registro do npm).

**Limitações do pool que importam ao Pixel Pot** ([Known issues](https://developers.cloudflare.com/workers/testing/vitest-integration/known-issues/)):
- Avançar o tempo falso **não dispara alarmes** do DO; use `runDurableObjectAlarm()`.
- Tempo falso muda `Date.now()`, mas não o `CURRENT_TIMESTAMP` do SQLite. Isso confirma ARQ-02: o horário entra no comando.
- Sem cobertura V8 nativa (use Istanbul); `import()` dinâmico não funciona dentro dos handlers do DO.
- Cada arquivo de teste tem armazenamento isolado; WebSockets de DO têm isolamento por arquivo no plugin novo.

**Confiança:** alta.

**Impacto na stack:** na linha "Testes", trocar `@cloudflare/vitest-pool-workers` por **`@cloudflare/vitest-plugin`** e usar **Vitest 5.1.x** no monorepo inteiro (o `engine` e o Worker com a mesma versão). Adicionar Biome 2.6.x como lint e formatação, se for decidido; hoje a seção 10 não cita ferramenta de lint.

## 6. Limites do plano gratuito (Workers e Durable Objects com SQLite)

**Workers Free** ([limites dos Workers](https://developers.cloudflare.com/workers/platform/limits/)):
- 100.000 requisições por dia, com reinício à meia-noite UTC.
- 10 ms de CPU por requisição HTTP; 128 MB de memória por isolate; 50 subrequisições por requisição; 100 Workers por conta; 64 MiB de Worker (descomprimido).
- Assets estáticos: até 20.000 arquivos por versão, 25 MiB por arquivo.
- Ao estourar: erro 1027. Com `run_worker_first`, as requisições passam pelo Worker e recebem 429 ([billing de static assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)).
- **Requisições de assets estáticos são "gratuitas e ilimitadas"** ([billing de static assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)). Só chamadas ao Worker contam, como a API e o upgrade do WebSocket.

**Durable Objects no Free** ([preços dos DO](https://developers.cloudflare.com/durable-objects/platform/pricing/), [limites dos DO](https://developers.cloudflare.com/durable-objects/platform/limits/)):
- Requisições: 100.000 por dia. **Mensagens WebSocket recebidas contam na razão 20:1** (100 mensagens = 5 requisições).
- Duração: 13.000 GB-s por dia.
- SQLite: 5 milhões de linhas lidas e 100.000 linhas gravadas por dia; 5 GB armazenados no total da conta.
- Só o backend SQLite está disponível no Free.
- 100 classes de DO no Free. CPU por requisição: 30 s por padrão.
- Por objeto: a tabela geral diz 10 GB, e o FAQ da mesma página diz "1 GB on the Free plan". A página se contradiz, mas para o Pixel Pot tanto faz.
- Ao estourar qualquer limite, as operações falham até 00:00 UTC.
- DOs estão no Free desde 07/04/2025 ([changelog](https://developers.cloudflare.com/changelog/post/2025-04-07-durable-objects-free-tier/)).

**Hibernação no plano gratuito:** nenhuma página oficial a restringe por plano. A API (`acceptWebSocket`, até 32.768 conexões por DO) é descrita sem distinção de plano ([API do DurableObjectState](https://developers.cloudflare.com/durable-objects/api/state/)). A página de preços, que traz a coluna do Free, diz que DOs ociosos elegíveis para hibernar "não são cobrados por duração", sem exceção de plano ([preços dos DO](https://developers.cloudflare.com/durable-objects/platform/pricing/)). E "Billable Duration (GB-s) charges do not accrue during hibernation" ([WebSockets: boas práticas](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)). **Não achei uma frase oficial que diga explicitamente "a hibernação está disponível no Free"**; a conclusão vem da falta de restrição.

**Uma conta rápida para o Pixel Pot** (estimativa, não fonte): 6 jogadores com ping a cada 15 s geram 24 pings por minuto. As respostas automáticas não acordam o DO, mas ainda não está claro se contam como mensagens recebidas. No pior caso, 24 ÷ 20 ≈ 1,2 requisição por minuto, ou cerca de 72 por hora de partida: longe das 100 mil por dia.

**Confiança:** alta para os números; média-alta para a hibernação no Free.

**Impacto na stack:** nenhuma troca. A 10.1 continua correta. Atualizar "configurado com `new_sqlite_classes`" (ver o achado extra).

## Achado extra: Vite plugin 2.x, `cloudflare.config.ts` e `cf deploy`

- O `@cloudflare/vite-plugin` **2.0.0** (08/12/2026) virou `latest`; a linha 1.x segue em `latest-1` (1.72.3, 17/12/2026) (registro do npm).
- O v2 "carrega a configuração do `cloudflare.config.ts` e não aceita arquivos de configuração do Wrangler"; para migrar, use `npx cf migrate` ([CHANGELOG do plugin](https://github.com/cloudflare/workers-sdk/blob/main/packages/vite-plugin-cloudflare/CHANGELOG.md), entrada 2.0.0). No teste, o plugin 2.2.3 recusou o build com `wrangler.jsonc` e sem `cloudflare.config.ts`.
- **Deploy:** o `vite build` grava em `.cloudflare/output`, e o deploy é **`cf deploy`** (ou `cf deploy --prebuilt`). "Wrangler cannot deploy applications built with Vite plugin v2." O Wrangler deixou de ser dependência do plugin ([migrar do v1 para o v2](https://developers.cloudflare.com/workers/vite-plugin/v2-beta/)). O CLI `cf` está na 1.3.0, de 21/12/2026 (registro do npm).
- **Durable Object com SQLite no novo formato:** o `cf migrate` converteu `migrations: [{ new_sqlite_classes: ["Room"] }]` em `exports: { Room: exports.durableObject({ storage: "sqlite" }) }`, sem lista de migrações (saída do `cf migrate` no teste). Ele também sugeriu usar `ctx.exports.Room` em vez de um binding em `env`.

**Impacto na stack** (a decisão é do ticket 04):
- **Opção A, plugin 2.x (o caminho atual da Cloudflare):** `cloudflare.config.ts` no lugar do `wrangler.jsonc`; a linha "Ambiente local e deploy" passa a `vite dev` + `cf deploy`; o CI passa a rodar `cf deploy` (não `wrangler deploy`); ARQ-08 passa a dizer "DO declarado com `storage: "sqlite"`" em vez de "`new_sqlite_classes` na primeira migração do `wrangler`"; Node ≥ 24.24 (de preferência 26).
- **Opção B, plugin 1.x (`latest-1`):** mantém `wrangler.jsonc` e `wrangler deploy` como está na especificação, mas fica na linha anterior. A documentação não diz até quando a 1.x será mantida ([migrar do v1 para o v2](https://developers.cloudflare.com/workers/vite-plugin/v2-beta/)).

## Experimento

App mínimo no diretório temporário (descartado, não versionado), com Node 26.15.1:

- `vite@8.4.5`, `@cloudflare/vite-plugin@2.2.3`, `vite-plugin-pwa@2.0.0` (`registerType: "autoUpdate"`, `navigateFallbackDenylist: [/^\/api/, /^\/parties/]`), `partyserver@0.5.10`, `cf@1.3.0`. O `cloudflare.config.ts` foi gerado pelo `cf migrate` a partir de um `wrangler.jsonc` com um DO SQLite.
- **Build:** o Worker (`ssr`) foi construído antes do cliente; `PWA v2.0.0 … files generated .cloudflare/output/v1/workers/default/assets/sw.js` apareceu uma vez; o precache levou `registerSW.js`, `index.html`, `assets/index-*.js` e `manifest.webmanifest`. Com Node 24.1.0, deu o erro do `workbox-build`; com 24.24.0, passou. Repetido com o plugin 1.72.3 + `wrangler.jsonc` (Node 24.1.0): passou, com saída em `dist/client`.
- **`vite dev`:** uma classe `Room extends Server` com `hibernate: true`, `setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"))` no `onStart`, e um cliente WebSocket em `/parties/room/sala1`:
  - `ts` antes de qualquer ping → `ts:null`
  - `ping` → `pong` (sem passar pelo `onMessage`)
  - `ts` → horário do ping
  - SQL (`CREATE`/`INSERT`/`SELECT`) → `sql:1`
  - `setAlarm(+1 s)` → `onAlarm` disparou com `this.name === "sala1"` e mandou a mensagem pela conexão.
- O que não foi testado: hibernação de verdade (só observável em produção), deploy real com `cf deploy`, `vite dev` com o service worker ligado, instalação do 8bitcn num app Vite.

## Perguntas em aberto para o ticket 04

1. Vite plugin 2.x (`cloudflare.config.ts` + `cf deploy`) ou 1.x (`wrangler.jsonc` + `wrangler deploy`)?
2. 8bitcn na UI SDK (beta), 8bitcn com `radix/` (depreciado) ou shadcn/ui com Radix e estilo próprio?
3. Incluir o Biome na stack (lint e formatação)?
