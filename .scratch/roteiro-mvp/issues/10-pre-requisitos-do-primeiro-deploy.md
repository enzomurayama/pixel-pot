# Pré-requisitos do primeiro deploy

Type: grilling
Status: open
Blocked by: 07

## Question

[Conteúdo da primeira PR](07-conteudo-da-primeira-pr.md) dividiu os pré-requisitos em duas etapas Sem PR do dono: **Ferramentas locais** (Node 26 e pnpm; bloqueia a primeira PR) e **Cloudflare e GitHub** (conta, token da API nos segredos, `cf deploy` manual, variável `DEPLOY_ENABLED`, só squash, ruleset da `main`; em paralelo à primeira PR, com o ruleset só depois do primeiro `check`). Qual é o checklist verificável de cada uma, em que ordem os passos acontecem, e como o `cf deploy` recebe o token no CI? O plano B, se o `cf deploy` falhar, é o plugin 1.x com `wrangler.jsonc` e `wrangler deploy`. Inclui decidir se o `gh` entra nas ferramentas locais.
