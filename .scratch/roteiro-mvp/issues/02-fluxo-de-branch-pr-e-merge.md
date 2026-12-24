# Fluxo de branch, PR e merge

Type: grilling
Status: resolved
Blocked by: —

## Question

Como cada etapa vira branch e PR: nome das branches, squash ou merge, quem revisa e quem mescla, CI obrigatório antes do merge, proteção da main e se o deploy acontece a cada merge na main (a seção 10 diz que o CI faz o `wrangler deploy` quando os testes passam).

## Answer

Resolvido no grilling de 23/12/2026.

1. **Quem faz o quê:** o agente cria a branch, implementa, faz os commits, roda o `check` e o `/code-review` localmente e entrega. O dono faz o push, abre a PR e mescla, a menos que peça outra coisa explicitamente. **Única exceção:** o agente faz sozinho o push do commit de início da etapa na `main` (item 9), para não travar o fluxo.
2. **Merge:** só squash, configurado no repositório (merge commit e rebase desligados), com a branch apagada depois do merge. O título da PR vira o commit na `main`: conventional commits com o ID da etapa, por exemplo `feat(engine): bets and round cap (E-07)`. ⚠ Em 23/12/2026 o dono tirou a exigência do squash: o modo de merge é livre (squash, merge commit ou rebase). Vale o texto do roteiro.
3. **Proteção da main:** um ruleset que bloqueia force push e exclusão e exige PR com o `check` passando. O dono (admin) fica na lista de bypass, para os commits de documentação diretos na `main` (tickets do mapa, Status de etapas). A branch não precisa estar atualizada com a `main` antes do merge.
4. **CI:** um workflow no GitHub Actions com um job `check` (Biome, `tsc`, Vitest) em toda PR e em todo push na `main`. É o status obrigatório do ruleset. O que cada etapa testa fica com "Estratégia de testes por etapa".
5. **Deploy:** um job `deploy` roda depois do `check`, só em push na `main` e só se o `check` passar. Sem deploy nem pré-visualização nas PRs (a Cloudflare não gera URL de pré-visualização para Workers com Durable Object). O comando (`wrangler deploy` ou `cf deploy`) fica com "Debate da pesquisa da stack". O job fica desligado até existirem conta e token (névoa "Pré-requisitos do primeiro deploy").
6. **Idioma:** branches, commits, título e corpo das PRs e o modelo de PR ficam em inglês. Os documentos (especificação, roteiro, tickets) continuam em português do Brasil. Isso atualiza o exemplo de [Formato do roteiro](01-formato-do-roteiro.md): `feat/engine-apostas` passa a ser algo como `feat/engine-betting`.
7. **Corpo da PR:** um modelo `.github/pull_request_template.md`, criado na primeira PR, com o ID e o título da etapa (com link para o roteiro), as regras cobertas, o "Pronto quando" da etapa como checklist e uma seção "How to verify on the deploy". A PR também muda o Status da etapa para "concluída" no roteiro.
8. **Entrega:** ao terminar uma etapa, a mensagem final do agente traz o nome da branch, o resultado do `check` e do `/code-review`, e o título e o corpo da PR prontos para copiar.
9. **Início e paralelismo:** ao começar uma etapa, o agente faz na `main` o commit `docs(roteiro): start E-07`, que muda o Status para "em andamento", faz o push dele e cria a branch a partir de `origin/main` atualizada. Esse commit é a reserva da etapa, para outra sessão não pegar a mesma. Várias etapas podem correr em paralelo quando as dependências (`Depende de`) estiverem todas concluídas.

Nenhum termo novo do domínio; sem ADR (tudo é fácil de reverter).
