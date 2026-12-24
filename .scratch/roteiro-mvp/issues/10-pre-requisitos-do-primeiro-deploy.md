# Pré-requisitos do primeiro deploy

Type: grilling
Status: resolved
Blocked by: 07

## Question

[Conteúdo da primeira PR](07-conteudo-da-primeira-pr.md) dividiu os pré-requisitos em duas etapas Sem PR do dono: **Ferramentas locais** (Node 26 e pnpm; bloqueia a primeira PR) e **Cloudflare e GitHub** (conta, token da API nos segredos, `cf deploy` manual, variável `DEPLOY_ENABLED`, só squash, ruleset da `main`; em paralelo à primeira PR, com o ruleset só depois do primeiro `check`). Qual é o checklist verificável de cada uma, em que ordem os passos acontecem, e como o `cf deploy` recebe o token no CI? O plano B, se o `cf deploy` falhar, é o plugin 1.x com `wrangler.jsonc` e `wrangler deploy`. Inclui decidir se o `gh` entra nas ferramentas locais.

## Answer

Resolvido no grilling de 23/12/2026. Todas as recomendações foram aceitas, com um ajuste: as branches nunca são apagadas.

Fatos do CLI `cf`, levantados por um subagente em fontes primárias ([CI](https://developers.cloudflare.com/cf/ci/), [primeiros passos](https://developers.cloudflare.com/cf/get-started/), [variáveis de ambiente](https://developers.cloudflare.com/cf/environment-variables/), o repositório `cloudflare/cf` e o `subdomain.ts` do `workers-sdk/packages/deploy-helpers`):
- **No CI:** o `cf` autentica pelo `CLOUDFLARE_API_TOKEN`. O `CLOUDFLARE_ACCOUNT_ID` é opcional: se o token alcança uma única conta, o `cf` a escolhe sozinho.
- **Na máquina:** o login é o `cf auth login`, por OAuth, com credenciais próprias que não se misturam às do Wrangler.
- **Build:** o `cf deploy` faz o build sozinho, a menos que receba `--prebuilt`.
- **Subdomínio:** numa conta sem subdomínio `workers.dev`, o CI falha logo, com um link para o painel, em vez de travar.
- **GitHub Action:** não existe uma oficial do `cf`.
- **Permissões:** o mínimo para o `cf` não está documentado; a documentação de Workers indica o modelo "Edit Cloudflare Workers".

1. **Etapa Sem PR "Ferramentas locais"** (dono; bloqueia a primeira PR):
   - `nvm install 26` e `nvm alias default 26`.
   - `npm install -g pnpm`, porque o Node 25 em diante não traz o Corepack. O pnpm passa a seguir sozinho o `packageManager` do repositório.
   - Instalar o `gh` e rodar `gh auth login`.
   - **Pronto quando**, num terminal novo: `node -v` começa com `v26`, `pnpm -v` responde e `gh auth status` mostra a conta.
   - O `gh` serve para o dono abrir a PR com o título e o corpo entregues pelo agente (`gh pr create --title … --body-file …`), para conferir a etapa seguinte por comando e para o agente ler o CI (`gh run view`). A interface web continua valendo.
2. **Etapa Sem PR "Cloudflare e GitHub"** (dono), em três fases. Cada item traz o caminho da tela ou o comando e uma forma de conferir. O dono marca o Status com um commit de documentação na `main`.
   - **A (a qualquer momento, em paralelo à primeira PR):**
     - conta pessoal da Cloudflare no plano Free;
     - subdomínio `enzomurayama.workers.dev` registrado no painel, porque sem ele o deploy do CI falha;
     - token e segredo (item 4);
     - configurações de merge (item 3).
   - **B (com a branch do esqueleto pronta, antes do merge):**
     1. O dono abre a PR e espera o primeiro `check`.
     2. Cria o ruleset (item 3).
     3. Roda `cf auth login` e `pnpm exec cf deploy` na branch.
     4. Confere `https://pixel-pot.enzomurayama.workers.dev/api/saude`.
     5. Liga a variável `DEPLOY_ENABLED` (`gh variable set DEPLOY_ENABLED --body true`).
   - **C:** mescla a PR. O job `deploy` publica, e isso confere o último item do "Pronto quando" da primeira PR.
   - A URL `pixel-pot.enzomurayama.workers.dev` fica registrada no README e no cabeçalho do roteiro.
3. **Repositório:**
   - **Merge:** só squash, com "Default commit message: Pull request title" (só o título; o corpo do modelo de PR não vai para o histórico). Merge commit, rebase e auto-merge ficam desligados. ⚠ Em 23/12/2026 o dono tirou a exigência do squash: o modo de merge é livre e só o auto-merge fica desligado. Vale o texto do roteiro.
   - **Branches:** nunca são apagadas, nem automaticamente nem à mão. "Automatically delete head branches" fica **desligado**. ⚠ Isso substitui o "com a branch apagada depois do merge" do item 2 de [Fluxo de branch, PR e merge](02-fluxo-de-branch-pr-e-merge.md).
   - **Ruleset da `main`:**
     - alvo na branch padrão;
     - bloqueia force push e exclusão;
     - exige PR com 0 aprovações e o status `check`, sem exigir branch atualizada;
     - bypass "Always" para o papel Repository admin, o que cobre os commits de documentação e o push do `start E-xx` que o agente faz com as credenciais do dono.
   - **Conferência:** `gh api repos/enzomurayama/pixel-pot` (campos de merge) e `gh api repos/enzomurayama/pixel-pot/rulesets`.
4. **Token e segredo:**
   - **Token:** pelo modelo "Edit Cloudflare Workers", limitado à conta, sem filtro de IP e sem expiração. As permissões não são cortadas, porque o mínimo é desconhecido e um token granular pode não ler o subdomínio.
   - **No GitHub:** só o segredo de repositório `CLOUDFLARE_API_TOKEN`, sem `CLOUDFLARE_ACCOUNT_ID` e sem GitHub Environment.
   - **Na máquina:** o deploy manual usa o OAuth do `cf auth login`, e o token nunca vai para um `.env`.
   - **Conferência:** `gh secret list`.
5. **Job `deploy`:**
   - **Comando:** `pnpm exec cf deploy`, que refaz o build. Sem `cf build` + `--prebuilt` e sem `--dry-run`.
   - **Ambiente:** `CF_SEND_TELEMETRY=false`, com o `CLOUDFLARE_API_TOKEN` só no `env` desse passo.
   - **`--force`:** nunca entra no CI; um conflito com versões remotas deve parar o deploy.
   - Isso detalha o item 10 de [Conteúdo da primeira PR](07-conteudo-da-primeira-pr.md).
6. **Plano B** (plugin 1.x com `wrangler.jsonc` e `wrangler deploy`):
   - **Gatilho:** só quando o `cf deploy` falha na fase B ou C por defeito do CLI, e não da configuração. Conta como defeito do CLI quando o erro se repete na versão mais recente do `cf` e há uma issue aberta em `cloudflare/cf`, ou quando não há saída em uma sessão.
   - **Onde se faz a troca:** antes do merge, na própria branch do esqueleto; depois, numa PR `fix/deploy-plugin-v1`.
   - **Registro:** T-09 e a seção 10 da especificação.
   - Enquanto isso, o `DEPLOY_ENABLED` fica desligado.

Nenhum termo novo do domínio; sem ADR (tudo é configuração reversível).
