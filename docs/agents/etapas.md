# Etapas do roteiro

Como um agente executa uma etapa do [roteiro do MVP](../roteiro-mvp.md). As regras ficam no roteiro; este arquivo só aponta para elas, na ordem em que você precisa delas. Não é preciso ler os tickets do mapa em `.scratch/`: as decisões deles já estão no roteiro e na especificação.

## 1. Escolher a etapa

- Termos (etapa, marco, partida de teste): [seção 1 do roteiro](../roteiro-mvp.md#1-termos).
- A próxima etapa é uma com Status "pendente" cujas etapas do campo **Depende de** estão todas "concluídas": [seção 2.1](../roteiro-mvp.md#21-ids-e-ordem). Várias podem correr em paralelo, menos nos Marcos 2 a 6, que seguem um fluxo único, com regras próprias de entrega e de parada: seções [2.7](../roteiro-mvp.md#27-execução-autônoma-do-marco-2), [2.8](../roteiro-mvp.md#28-execução-autônoma-do-marco-3), [2.9](../roteiro-mvp.md#29-execução-autônoma-do-marco-4), [2.10](../roteiro-mvp.md#210-execução-autônoma-do-marco-5), [2.11](../roteiro-mvp.md#211-ajustes-depois-do-marco-5) e [2.12](../roteiro-mvp.md#212-execução-autônoma-do-marco-6).
- Confira o tipo (PR, Protótipo ou Sem PR) e o que cada um entrega: [seção 2.2](../roteiro-mvp.md#22-tipos). Uma etapa Sem PR com Responsável "dono" não é do agente.
- Leia os campos da etapa (Regras, Escopo, Fora, Pronto quando): [seção 2.3](../roteiro-mvp.md#23-modelo-de-etapa). As regras citadas pelos IDs estão na [especificação](../especificacao-projeto.md).

## 2. Começar

- Faça na `main` o commit `docs(roteiro): start E-xx`, que muda o Status para "em andamento", e faça o push dele: [seção 2.4](../roteiro-mvp.md#24-status).
- Crie a branch com o nome do campo **Branch**, a partir de `origin/main` atualizada: [seção 2.5](../roteiro-mvp.md#25-fluxo-de-uma-etapa-pr), passo 1.

## 3. Implementar

- Faça só o Escopo, sem passar do que está no Fora.
- Os testes que a etapa precisa trazer seguem a [seção 3 do roteiro](../roteiro-mvp.md#3-estratégia-de-testes).
- Commits em conventional commits, em inglês ([seção 2.5](../roteiro-mvp.md#25-fluxo-de-uma-etapa-pr), passo 2), com o formato da skill `commit` do dono.

## 4. Conferir

- `pnpm check` passa ([`CLAUDE.md`](../../CLAUDE.md#comandos)).
- Todo item do "Pronto quando" da etapa e os itens comuns da [seção 2.6](../roteiro-mvp.md#26-itens-comuns-do-pronto-quando) que se aplicam estão conferidos.
- Rode o `/code-review` e corrija os problemas reais.
- A própria PR muda o Status da etapa para "concluída", com o link dela: [seção 2.4](../roteiro-mvp.md#24-status).

## 5. Entregar

Siga a [seção 2.5](../roteiro-mvp.md#25-fluxo-de-uma-etapa-pr), passos 2 a 4. A mensagem final traz:

- o nome da branch;
- o resultado do `pnpm check` e do `/code-review`;
- o título da PR, com o ID da etapa (o do campo **Branch** do roteiro, quando houver), e o corpo no modelo [`.github/pull_request_template.md`](../../.github/pull_request_template.md), prontos para copiar.

O push da branch, a PR e o merge são do dono, a menos que ele peça outra coisa. Nos Marcos 2 a 6, o agente faz os três, com o CI verde, e registra o que falta o dono conferir: seções [2.7](../roteiro-mvp.md#27-execução-autônoma-do-marco-2), [2.8](../roteiro-mvp.md#28-execução-autônoma-do-marco-3), [2.9](../roteiro-mvp.md#29-execução-autônoma-do-marco-4), [2.10](../roteiro-mvp.md#210-execução-autônoma-do-marco-5), [2.11](../roteiro-mvp.md#211-ajustes-depois-do-marco-5) e [2.12](../roteiro-mvp.md#212-execução-autônoma-do-marco-6).
