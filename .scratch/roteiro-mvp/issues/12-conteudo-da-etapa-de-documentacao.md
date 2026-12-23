# Conteúdo da etapa de documentação

Type: grilling
Status: resolved
Blocked by: —

## Question

A etapa de documentação do Marco 1 ([Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md), item 7) é uma PR pequena, mesclada antes de qualquer PR do `engine`: move o glossário da seção 3 da especificação para `GLOSSARY.md` (deixando um link na seção 3) e cria `docs/agents/`. O que entra exatamente nela? Inclui: o formato do `GLOSSARY.md` (o da skill `domain-modeling`) e se o termo Visitante e os demais vão como estão; quais arquivos ficam em `docs/agents/` e o que cada um diz aos agentes que executam as etapas (onde está o roteiro, fluxo de branch e PR de [Fluxo de branch, PR e merge](02-fluxo-de-branch-pr-e-merge.md), estratégia de testes, regras com ID); se há um `CLAUDE.md` ou `AGENTS.md` na raiz apontando para eles; a branch, as dependências (corre em paralelo à primeira PR de código) e o "Pronto quando".

## Answer

Resolvido no grilling de 23/12/2026. Todas as recomendações foram aceitas, com um ajuste: o `CLAUDE.md` não fala de commits, porque o dono usa uma skill própria (`commit`).

1. **`GLOSSARY.md`:** na raiz, um só contexto, no formato da skill `domain-modeling` traduzido: `# Pixel Pot`, uma frase sobre o contexto e `## Linguagem`, com cada termo como `**Termo**:`, uma ou duas frases e, quando houver, a linha `_Evite_: ...`. Os termos ficam agrupados em subtítulos (Sala e pessoas, Partida e rodada, Apostas, Aprimoramentos), e os IDs de regra continuam nas definições. A seção 3 da especificação vira só um link, e as citações do glossário na seção 0 (item 5), na APR-13 e em P-15 passam a apontar para o `GLOSSARY.md`.
2. **Vocabulário, já aplicado na especificação neste ticket** (seções 3, 4, 7 e 9, APR-09, LID-01 e a linha da ELI; a seção 15 ficou como registro histórico):
   - Visitante e Assento sem detalhes de implementação (nada de `ENTRAR` nem de token);
   - **Fase** é cada uma das seis partes da rodada (ante, compras, apostas, revelação, rodada real, liquidação), com _Evite_: etapa, que é termo do roteiro;
   - novos **Jogador** (quem tem um assento na sala; o líder também é jogador) e **Espectador** (eliminado que não é o líder, ELI-05);
   - **pilha** continua como sinônimo aceito de Saldo, e "fichas" vai para _Evite_;
   - o papel "Mesa" virou **Líder eliminado** (mudança de regra [Decidido] aprovada pelo dono), e **Mesa** passou a ser a mesa virtual da sala: assentos na ordem da mesa, saldos, pote e vez de quem joga.

   A etapa de documentação só move e converte o glossário, sem decidir vocabulário.
3. **`CLAUDE.md` na raiz** (sem `AGENTS.md`), em português, com umas 50 linhas e só regras e links:
   - o projeto em duas frases, com links para a especificação, o roteiro e o `GLOSSARY.md`;
   - a ordem de precedência: regras da seção 6, depois o resto da especificação, depois o roteiro e por último o código; código que contraria uma regra é bug; mudar uma regra [Decidido] exige o aval do dono; o que não está coberto vira pergunta;
   - os comandos: Node 26 (`.nvmrc`), `pnpm install`, `pnpm dev`, `pnpm check`;
   - os idiomas: documentos e nomes de teste em português; no código, os termos do glossário; branches, commits e PRs em inglês;
   - o bloco `## Agent skills` da `setup-matt-pocock-skills` (Issue tracker, Domain docs) e mais um item "Etapas do roteiro", que aponta para `docs/agents/etapas.md`.

   Nada sobre o formato dos commits nem sobre `Co-Authored-By`, que ficam com a skill `commit` do dono.
4. **`docs/agents/`:**
   - `issue-tracker.md`: Markdown local em `.scratch/`, tirado do modelo da skill, com "Wayfinding operations". Os bugs das partidas de teste viram etapas do roteiro, não issues do GitHub.
   - `domain.md`: tirado do modelo da skill.
   - `etapas.md`: o fluxo de executar uma etapa, sempre com links, sem copiar o texto. Vai do commit `start E-xx` e da branch a partir de `origin/main` até `pnpm check`, `/code-review`, o Status na própria PR e a mensagem de entrega com o título da PR com o ID da etapa ([Fluxo de branch, PR e merge](02-fluxo-de-branch-pr-e-merge.md)). Os testes ficam num link para o cabeçalho do roteiro.

   Sem `triage-labels.md`, porque a `triage` não está instalada.
5. **Cabeçalho da especificação:** o Estado passa a ser "Em implementação: ver `docs/roteiro-mvp.md`", e a seção 0 deixa de dizer "enquanto não houver código": a especificação continua sendo a fonte da verdade das regras, com a mesma precedência do `CLAUDE.md`.
6. **A etapa no roteiro:**
   - **Tipo:** PR; **Branch:** `docs/glossary-and-agent-docs`; **PR:** `docs: glossary and agent docs (E-xx)`; **Regras:** —.
   - **Depende de:** a primeira PR (esqueleto do monorepo), e não corre mais em paralelo a ela como permitia [Marcos do MVP e ordem macro](05-marcos-do-mvp-e-ordem-macro.md). Sem o `ci.yml` na `main`, o `check` obrigatório não rodaria, e o `CLAUDE.md` cita comandos que só existem depois do esqueleto. A etapa vem antes da E-A, que continua esperando por ela.
   - **Escopo:** itens 1 e 3 a 5, mais um link para o `GLOSSARY.md` no `README.md`.
   - **Fora:** `docs/adr/` (criado com o primeiro ADR); `triage-labels.md`; mudanças de vocabulário (já feitas neste ticket); o resumo da estratégia de testes (cabeçalho do roteiro, em [Montar o roteiro](13-montar-o-roteiro.md)); o formato dos commits (skill `commit` do dono).
   - **Pronto quando:**
     - o `GLOSSARY.md` está na raiz, no formato do item 1, com todos os termos da seção 3; a seção 3 é só um link, e a seção 0, a APR-13 e P-15 apontam para ele;
     - o `CLAUDE.md` existe com o conteúdo do item 3;
     - `docs/agents/issue-tracker.md`, `domain.md` e `etapas.md` existem com o conteúdo do item 4;
     - o Estado e a seção 0 da especificação estão atualizados (item 5);
     - `pnpm check` passa;
     - conferência à mão: uma sessão nova do Claude Code, perguntada "como começo a próxima etapa do roteiro?", descreve o fluxo de `etapas.md` sem abrir os tickets do mapa;
     - o Status da etapa está "concluída" no roteiro.

Vocabulário: Fase, Jogador, Espectador e Líder eliminado entraram no glossário (seção 3), e Mesa mudou de sentido. Sem ADR: renomear um papel antes de haver código é fácil de reverter.
