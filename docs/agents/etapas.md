# Etapas do roteiro

Como um agente executa uma etapa do [roteiro do MVP](../roteiro-mvp.md). As regras ficam no roteiro; este arquivo só aponta para elas, na ordem em que você precisa delas.

## 1. Escolher a etapa

- Termos (etapa, marco, partida de teste): [seção 1 do roteiro](../roteiro-mvp.md#1-termos).
- A próxima etapa é uma com Status "pendente" cujas etapas do campo **Depende de** estão todas "concluídas": [seção 2.1 do roteiro](../roteiro-mvp.md#21-ids-e-ordem). Em 28/12/2026 não há nenhuma pendente: um trabalho novo começa por uma etapa nova, com o próximo ID livre, no [modelo da seção 2.3 do roteiro](../roteiro-mvp.md#23-modelo-de-etapa).
- Confira o tipo (PR, Protótipo ou Sem PR) e o que cada um entrega: [seção 2.2 do roteiro](../roteiro-mvp.md#22-tipos). Uma etapa Sem PR com Responsável "dono" não é do agente.
- Leia os campos da etapa (Regras, Escopo, Fora, Pronto quando). As regras citadas pelos IDs estão na [especificação](../especificacao-projeto.md).
- Saiba quem entrega: o normal é o dono fazer o push, a PR e o merge ([seção 2.5 do roteiro](../roteiro-mvp.md#25-fluxo-de-uma-etapa-pr)). Só quando o dono decide pela execução autônoma vale a [seção 2.7 do roteiro](../roteiro-mvp.md#27-execução-autônoma-entrega-conferência-do-dono-e-parada).

## 2. Começar

- Faça na `main` o commit `docs(roteiro): start E-xx`, que muda o Status para "em andamento", e faça o push dele: [seção 2.4 do roteiro](../roteiro-mvp.md#24-status).
- Crie a branch com o nome do campo **Branch**, a partir de `origin/main` atualizada.

## 3. Implementar

- Faça só o Escopo, sem passar do que está no Fora.
- Os testes que a etapa precisa trazer seguem a [seção 3 do roteiro](../roteiro-mvp.md#3-estratégia-de-testes).
- Commits em conventional commits, em inglês, com o formato da skill `commit` do dono.
- Se algo não está decidido nos documentos, não invente: pergunte ou, na execução autônoma, siga a regra de parada da seção 2.7 do roteiro.

## 4. Conferir

- `pnpm check` passa ([`CLAUDE.md`](../../CLAUDE.md#comandos)).
- Todo item do "Pronto quando" da etapa e os itens comuns da [seção 2.6 do roteiro](../roteiro-mvp.md#26-itens-comuns-do-pronto-quando) que se aplicam estão conferidos.
- Rode o `/code-review` e corrija os problemas reais.
- A própria PR muda o Status da etapa para "concluída", com o link dela.

## 5. Entregar

A mensagem final traz:

- o nome da branch;
- o resultado do `pnpm check` e do `/code-review`;
- o título da PR, com o ID da etapa, e o corpo no modelo [`.github/pull_request_template.md`](../../.github/pull_request_template.md), prontos para copiar.

O push da branch, a PR e o merge são do dono, a menos que ele peça outra coisa. Na execução autônoma, o agente faz os três, com o CI verde, e registra no Status o que falta o dono conferir: [seção 2.7 do roteiro](../roteiro-mvp.md#27-execução-autônoma-entrega-conferência-do-dono-e-parada).
