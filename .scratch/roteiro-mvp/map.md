# Mapa: roteiro de implementação do MVP do Pixel Pot

Label: wayfinder:map
Criado em: 23/12/2026

## Destination

Um **roteiro de implementação pronto para executar**: a lista ordenada de etapas até o MVP do Pixel Pot no ar. Cada etapa de implementação é uma branch e uma PR, com escopo, regras cobertas, critério de pronto e dependências; as etapas sem código entram marcadas como "sem PR". O mapa termina quando não sobra nada a decidir antes de abrir a primeira branch.

## Notes

- **Domínio:** a fonte da verdade é [a especificação do projeto](../../docs/especificacao-projeto.md). As regras da seção 6 prevalecem; o vocabulário está no glossário da seção 3 (vai para `GLOSSARY.md` numa etapa do roteiro). Use os IDs das regras (por exemplo, `APO-07`) nos tickets.
- **Rastreador:** Markdown local, seguindo a seção "Wayfinding operations" de `~/.claude/skills/setup-matt-pocock-skills/issue-tracker-local.md`. Cada ticket é um arquivo em `issues/`, com as linhas `Type:`, `Status:` (`open`, `claimed` ou `resolved`) e `Blocked by:`.
- **Skills:** nos tickets de grilling, chamar `grilling` e `domain-modeling`; nos de pesquisa, `research`, num subagente.
- **Planejar, não executar:** o mapa produz decisões e o roteiro, não código. A execução das etapas fica fora dele.
- **Preferências:** tudo em português do Brasil. Uma PR por etapa de implementação, com a main sempre funcionando (testes passando e deploy possível), cabendo numa sessão de agente e, quando possível, vertical. Etapas sem código entram no roteiro como "sem PR"; código descartável (protótipos) fica numa branch `prototype/...` que nunca é mesclada. Branches no formato `<tipo>/<descricao-curta>`; branches, commits e PRs em inglês. Commits sem linha `Co-Authored-By`.
- **Versionamento:** cada sessão que resolve um ticket faz um commit de documentação na main, sem PR.

## Decisions so far

<!-- uma linha por ticket resolvido: [título](link): resumo de uma linha -->

- [Formato do roteiro](issues/01-formato-do-roteiro.md): o roteiro fica em `docs/roteiro-mvp.md`, com etapas `E-xx` (tipos PR, Protótipo e Sem PR) agrupadas por marco, um modelo fixo de campos e Status atualizado pela PR da própria etapa.

- [Versões e compatibilidade da stack](issues/03-versoes-e-compatibilidade-da-stack.md): a stack se mantém, mas o Node passa a 26, o pool de testes virou `@cloudflare/vitest-plugin`, o 8bitcn depreciou a base Radix e o plugin de Vite 2.x troca o deploy para `cf deploy`.

- [Fluxo de branch, PR e merge](issues/02-fluxo-de-branch-pr-e-merge.md): o agente implementa e commita, o dono faz push, PR e merge (modo de merge livre, ruleset com CI `check` obrigatório e bypass do admin); deploy a cada push na `main`; branches, commits e PRs em inglês; o commit `start E-xx` na `main` reserva a etapa e é o único push do agente.

- [Debate da pesquisa da stack](issues/04-debate-da-pesquisa-da-stack.md): Node 26, plugin de Vite 2.x com `cloudflare.config.ts` e `cf deploy`, 8bitcn `radix/` com shadcn/ui onde faltar, Vitest 5 com `@cloudflare/vitest-plugin`; cuidados do PartyServer em ARQ-08 e ARQ-09 e riscos em T-09 da especificação.

- [Marcos do MVP e ordem macro](issues/05-marcos-do-mvp-e-ordem-macro.md): o MVP é a especificação inteira, em seis marcos (Esqueleto no ar, Mesa jogável sem aprimoramentos, Mesa robusta, Aprimoramentos do catálogo, Personalizados, Acabamento), com PRs que podem ser por camada dentro de cada marco, visual em paralelo no Marco 1, partidas de teste que bloqueiam o marco seguinte e migrações do ARQ-12 só depois do MVP.

- [Estratégia de testes por etapa](issues/06-estrategia-de-testes-por-etapa.md): exemplos com o ID da regra e propriedades (fast-check, a partir do Marco 2, gerador estendido a cada PR) no `engine` com 90% de cobertura, Durable Object testado no runtime real a cada PR do servidor, cliente sem testes de componente e um teste Playwright por marco (Chromium, no CI, a partir do lobby do Marco 1).

- [Conteúdo da primeira PR (esqueleto do monorepo)](issues/07-conteudo-da-primeira-pr.md): esqueleto que roda sem Durable Object (`engine` só com `VERSAO_PROTOCOLO`, Worker com `/api/saude`, página com o `tema.css` provisório), TS estrito com `noUncheckedIndexedAccess`, `check` com Biome, `tsc`, Vitest e build, job `deploy` atrás de `DEPLOY_ENABLED`; depende só das ferramentas locais (Node 26 e pnpm).

- [Divisão do engine em PRs](issues/08-divisao-do-engine-em-prs.md): 13 etapas do `engine` em fila (núcleo e lobby no Marco 1, com SALA-01 a 03 trazidas do Marco 2; seis no Marco 2; votação e presença no Marco 3; catálogo, compras, resolução e efeitos da liquidação no Marco 4; personalizados no Marco 5), com `contexto` injetado pelo servidor, erros como códigos e `VERSAO_ESQUEMA` subindo a cada mudança do `Estado`.

- [Divisão do servidor e da interface em etapas](issues/09-divisao-do-servidor-e-da-interface-em-etapas.md): servidor como cano genérico (só alarme, presença e reatribuição voltam a ele), sala criada por `POST /api/salas`, token (SALA-08) no Marco 1 com a tabela `sessoes`, 8bitcn instalado logo após o esqueleto, interface intercalada com a fila do `engine` (5 etapas no Marco 2, 3 no 3, 3 mais a E-N do histórico no 4, 1 no 5) e o termo Visitante no glossário.

- [Pré-requisitos do primeiro deploy](issues/10-pre-requisitos-do-primeiro-deploy.md): "Ferramentas locais" (Node 26 pelo nvm, pnpm pelo npm, `gh` autenticado) e "Cloudflare e GitHub" em três fases (conta e subdomínio `workers.dev`, token "Edit Cloudflare Workers" como segredo `CLOUDFLARE_API_TOKEN`; `cf deploy` manual por OAuth e ruleset antes do merge do esqueleto; o merge publica), modo de merge livre (o squash deixou de ser obrigatório), branches nunca apagadas, plano B só por defeito do CLI.

- [Etapas do Acabamento](issues/11-etapas-do-acabamento.md): sete etapas no Marco 6 (revisão das skills Sem PR, protótipo dos sons, ícones, animações, efeitos, sons e PWA por último), arte gerada pelo agente com `codixel` e `pixelfx`, 13 sons com regra de quem ouve, botão de som, Wake Lock na página da sala, convite para instalar só na tela inicial, conferência à mão em Android e iPhone e sem partida de teste 3.

- [Conteúdo da etapa de documentação](issues/12-conteudo-da-etapa-de-documentacao.md): PR `docs/glossary-and-agent-docs` depois do esqueleto e antes da E-A, que move o glossário para `GLOSSARY.md` no formato da `domain-modeling` e cria um `CLAUDE.md` curto e `docs/agents/` (`issue-tracker.md`, `domain.md`, `etapas.md`); o vocabulário já mudou na especificação (o papel Mesa virou Líder eliminado; entraram Fase, Jogador e Espectador).

- [Montar o roteiro](issues/13-montar-o-roteiro.md): `docs/roteiro-mvp.md` escrito com 45 etapas (E-01 a E-45) nos seis marcos e as notas aplicadas à especificação; o Figma deu lugar à Proposta de design (E-05, guia visual feito pelo agente e aprovado pelo dono), o protótipo visual parte do esqueleto, a E-13 aplica o tema final e a PWA (E-45) é de fato a última etapa.

## Not yet specified

<!-- nada: o mapa está completo; o roteiro está em docs/roteiro-mvp.md -->

## Out of scope

- **Executar as etapas do roteiro:** o destino é o roteiro, não a implementação.
- **O que a especificação deixa para depois do MVP:** potes paralelos (APO-07), limite de criação de salas por IP (seção 10.1) e domínio próprio (D-8). Fora pela decisão de [Marcos do MVP e ordem macro](issues/05-marcos-do-mvp-e-ordem-macro.md).
- **O que a seção 8 da especificação já exclui:** dinheiro real, lojas de app, validar o jogo de cartas, desfazer, contas e login, jogos em dupla.
- **Vibração em "sua vez" (VIS-02):** adiada pelo dono para depois do MVP, em [Etapas do Acabamento](issues/11-etapas-do-acabamento.md).
